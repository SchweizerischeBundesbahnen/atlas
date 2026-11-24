import {
  HttpClient,
  HttpErrorResponse,
  HttpEvent,
  HttpHandlerFn,
  HttpHeaders,
  HttpRequest,
  HttpResponse,
  provideHttpClient,
  withInterceptors,
} from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { LoginResponse, OidcSecurityService, provideAuth } from 'angular-auth-oidc-client';
import { Observable, Subject, firstValueFrom, forkJoin, of, throwError } from 'rxjs';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { environment } from '../../../environments/environment';
import { NotificationService } from '../notification/notification.service';
import { SessionRecoveryService } from './session-recovery.service';
import { TokenRefreshService } from './token-refresh.service';
import { atlasAuthInterceptors, authRetryInterceptor, SESSION_RENEWED_RETRY } from './auth-retry.interceptor';

const atlasUrl = `${environment.atlasApiUrl}/line-directory/v2/lines`;

describe('authRetryInterceptor', () => {
  let oidcSecurityService: Pick<OidcSecurityService, 'forceRefreshSession' | 'getAccessToken'>;
  let refreshResult: Subject<LoginResponse>;
  let recover: ReturnType<typeof vi.fn>;
  let notificationService: Pick<NotificationService, 'error'>;

  beforeEach(() => {
    refreshResult = new Subject<LoginResponse>();
    recover = vi.fn();
    notificationService = { error: vi.fn() };
    oidcSecurityService = {
      forceRefreshSession: vi.fn(() => refreshResult.asObservable()),
      getAccessToken: vi.fn(() => of('stale-token')),
    };

    TestBed.configureTestingModule({
      providers: [
        { provide: OidcSecurityService, useValue: oidcSecurityService },
        { provide: SessionRecoveryService, useValue: { recover } },
        { provide: NotificationService, useValue: notificationService },
        TokenRefreshService,
      ],
    });
  });

  function intercept(request: HttpRequest<unknown>, next: HttpHandlerFn): Observable<HttpEvent<unknown>> {
    return TestBed.runInInjectionContext(() => authRetryInterceptor(request, next));
  }

  function sentWith(token: string, method = 'GET'): HttpRequest<unknown> {
    return new HttpRequest<unknown>(method, atlasUrl, method === 'GET' ? null : {}).clone({
      setHeaders: { Authorization: `Bearer ${token}` },
    });
  }

  function completeRefresh(result: Partial<LoginResponse>) {
    refreshResult.next(result as LoginResponse);
    refreshResult.complete();
  }

  it('should refresh once and retry parallel idempotent requests with the fresh token', async () => {
    const retryTokens: string[] = [];
    const next: HttpHandlerFn = (request) => {
      if (request.headers.get('Authorization') === 'Bearer fresh-token') {
        retryTokens.push(request.headers.get('Authorization')!);
        return of(new HttpResponse({ status: 200 }));
      }
      return throwError(() => invalidTokenError());
    };

    const results = firstValueFrom(forkJoin([1, 2, 3].map(() => intercept(sentWith('stale-token'), next))));
    completeRefresh({ isAuthenticated: true, accessToken: 'fresh-token' });

    await expect(results).resolves.toHaveLength(3);
    expect(oidcSecurityService.forceRefreshSession).toHaveBeenCalledExactlyOnceWith();
    expect(retryTokens).toHaveLength(3);
  });

  it('should not refresh a 401 from a non-Atlas URL', async () => {
    const error = new HttpErrorResponse({ status: 401, url: 'https://other.example.test/data' });

    await expect(
      firstValueFrom(intercept(new HttpRequest('GET', error.url!), () => throwError(() => error)))
    ).rejects.toBe(error);
    expect(oidcSecurityService.forceRefreshSession).not.toHaveBeenCalled();
    expect(notificationService.error).not.toHaveBeenCalled();
  });

  it('should refresh an Atlas 401 whose challenge header is not readable', async () => {
    // Given: the browser hides WWW-Authenticate when CORS does not expose it
    const next: HttpHandlerFn = (request) =>
      request.headers.get('Authorization') === 'Bearer fresh-token'
        ? of(new HttpResponse({ status: 200 }))
        : throwError(() => new HttpErrorResponse({ status: 401, url: atlasUrl }));

    // When
    const result = firstValueFrom(intercept(sentWith('stale-token'), next));
    completeRefresh({ isAuthenticated: true, accessToken: 'fresh-token' });

    // Then
    await expect(result).resolves.toBeDefined();
    expect(oidcSecurityService.forceRefreshSession).toHaveBeenCalledExactlyOnceWith();
  });

  it('should show the error without refreshing for an Atlas 401 with another bearer error', async () => {
    const error = bearerError('insufficient_scope');

    await expect(firstValueFrom(intercept(sentWith('stale-token'), () => throwError(() => error)))).rejects.toBe(error);
    expect(oidcSecurityService.forceRefreshSession).not.toHaveBeenCalled();
    expect(notificationService.error).toHaveBeenCalledExactlyOnceWith(error);
  });

  it('should not handle a non-401 response', async () => {
    const error = new HttpErrorResponse({ status: 500, url: atlasUrl });

    await expect(firstValueFrom(intercept(sentWith('stale-token'), () => throwError(() => error)))).rejects.toBe(error);
    expect(oidcSecurityService.forceRefreshSession).not.toHaveBeenCalled();
    expect(notificationService.error).not.toHaveBeenCalled();
  });

  it('should refresh but not replay a POST and ask the user to retry', async () => {
    const error = invalidTokenError();
    const next = vi.fn(() => throwError(() => error));

    const result = firstValueFrom(intercept(sentWith('stale-token', 'POST'), next));
    completeRefresh({ isAuthenticated: true, accessToken: 'fresh-token' });

    await expect(result).rejects.toBe(error);
    expect(oidcSecurityService.forceRefreshSession).toHaveBeenCalledExactlyOnceWith();
    expect(next).toHaveBeenCalledTimes(1);
    expect(notificationService.error).toHaveBeenCalledExactlyOnceWith(error, SESSION_RENEWED_RETRY);
  });

  it('should retry with a token already refreshed by another request', async () => {
    vi.mocked(oidcSecurityService.getAccessToken).mockReturnValue(of('fresh-token'));
    const next: HttpHandlerFn = (request) =>
      request.headers.get('Authorization') === 'Bearer fresh-token'
        ? of(new HttpResponse({ status: 200 }))
        : throwError(() => invalidTokenError());

    await expect(firstValueFrom(intercept(sentWith('stale-token'), next))).resolves.toBeDefined();
    expect(oidcSecurityService.forceRefreshSession).not.toHaveBeenCalled();
  });

  it('should not replay a POST when another request already refreshed its token', async () => {
    vi.mocked(oidcSecurityService.getAccessToken).mockReturnValue(of('fresh-token'));
    const error = invalidTokenError();
    const next = vi.fn(() => throwError(() => error));
    const request = sentWith('stale-token', 'POST');

    await expect(firstValueFrom(intercept(request, next))).rejects.toBe(error);
    expect(oidcSecurityService.forceRefreshSession).not.toHaveBeenCalled();
    expect(next).toHaveBeenCalledExactlyOnceWith(request);
    expect(notificationService.error).toHaveBeenCalledExactlyOnceWith(error, SESSION_RENEWED_RETRY);
  });

  it('should start session recovery without a snackbar when the refresh fails', async () => {
    const error = invalidTokenError();

    const result = firstValueFrom(intercept(sentWith('stale-token'), () => throwError(() => error)));
    completeRefresh({ isAuthenticated: false, accessToken: '' });

    await expect(result).rejects.toBe(error);
    expect(recover).toHaveBeenCalledExactlyOnceWith();
    expect(notificationService.error).not.toHaveBeenCalled();
  });

  it('should show the error instead of redirecting when the retry is rejected again', async () => {
    const retryError = invalidTokenError();
    const next = vi.fn(() => throwError(() => retryError));

    const result = firstValueFrom(intercept(sentWith('stale-token'), next));
    completeRefresh({ isAuthenticated: true, accessToken: 'fresh-token' });

    await expect(result).rejects.toBe(retryError);
    expect(oidcSecurityService.forceRefreshSession).toHaveBeenCalledExactlyOnceWith();
    expect(next).toHaveBeenCalledTimes(2);
    expect(recover).not.toHaveBeenCalled();
    expect(notificationService.error).toHaveBeenCalledExactlyOnceWith(retryError);
  });
});

describe('atlasAuthInterceptors', () => {
  let httpTesting: HttpTestingController;
  let refresh: ReturnType<typeof vi.fn>;

  beforeEach(async () => {
    storeSession('stale-token');
    refresh = vi.fn(() => of('fresh-token'));
    TestBed.configureTestingModule({
      providers: [
        provideAuth(environment.authConfig),
        provideHttpClient(withInterceptors(atlasAuthInterceptors())),
        provideHttpClientTesting(),
        { provide: TokenRefreshService, useValue: { refresh } },
        { provide: SessionRecoveryService, useValue: { recover: vi.fn() } },
        { provide: NotificationService, useValue: { error: vi.fn() } },
      ],
    });
    await firstValueFrom(TestBed.inject(OidcSecurityService).getConfiguration());
    httpTesting = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpTesting.verify();
    sessionStorage.clear();
  });

  it('should refresh the token the request was actually sent with and retry with the fresh one', async () => {
    // Given
    const result = firstValueFrom(TestBed.inject(HttpClient).get(atlasUrl));
    const first = httpTesting.expectOne(atlasUrl);
    expect(first.request.headers.get('Authorization')).toBe('Bearer stale-token');

    // When
    first.flush(null, { status: 401, statusText: 'Unauthorized' });

    // Then
    const retry = httpTesting.expectOne(atlasUrl);
    expect(retry.request.headers.get('Authorization')).toBe('Bearer fresh-token');
    retry.flush({ ok: true });
    await expect(result).resolves.toEqual({ ok: true });
    expect(refresh).toHaveBeenCalledExactlyOnceWith();
  });
});

function storeSession(accessToken: string) {
  const expiresAt = Date.now() + 600_000;
  sessionStorage.setItem(
    'app',
    JSON.stringify({
      authzData: accessToken,
      authnResult: { id_token: accessToken, access_token: accessToken },
      access_token_expires_at: expiresAt,
    })
  );
}

function invalidTokenError(): HttpErrorResponse {
  return bearerError('invalid_token', 'The access token expired');
}

function bearerError(error: string, description?: string): HttpErrorResponse {
  const params = [`realm="atlas"`, `error="${error}"`];
  if (description) {
    params.push(`error_description="${description}"`);
  }
  return new HttpErrorResponse({
    status: 401,
    url: atlasUrl,
    headers: new HttpHeaders({ 'WWW-Authenticate': `Bearer ${params.join(', ')}` }),
  });
}
