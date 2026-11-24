import { HttpErrorResponse, HttpHandler, HttpHeaders, HttpRequest } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { firstValueFrom, throwError } from 'rxjs';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { environment } from '../../../environments/environment';
import { ServerErrorInterceptor } from './server-error-interceptor';
import { NotificationService } from '../notification/notification.service';

describe('ServerErrorInterceptor', () => {
  let interceptor: ServerErrorInterceptor;
  let notificationService: Pick<NotificationService, 'error'>;

  beforeEach(() => {
    notificationService = { error: vi.fn() };
    TestBed.configureTestingModule({
      providers: [ServerErrorInterceptor, { provide: NotificationService, useValue: notificationService }],
    });

    interceptor = TestBed.inject(ServerErrorInterceptor);
  });

  it('should leave an Atlas API 401 with an invalid-token challenge to the auth retry interceptor', async () => {
    const request = new HttpRequest('GET', `${environment.atlasApiUrl}/line-directory/v2/lines`);
    const error = invalidTokenError(request.url);

    await expect(firstValueFrom(interceptor.intercept(request, handlerFor(error)))).rejects.toBe(error);
    expect(notificationService.error).not.toHaveBeenCalled();
  });

  it('should leave an Atlas API 401 without a readable challenge to the auth retry interceptor', async () => {
    const request = new HttpRequest('GET', `${environment.atlasApiUrl}/line-directory/v2/lines`);
    const error = new HttpErrorResponse({ status: 401, url: request.url });

    await expect(firstValueFrom(interceptor.intercept(request, handlerFor(error)))).rejects.toBe(error);
    expect(notificationService.error).not.toHaveBeenCalled();
  });

  it('should show a snackbar for a 401 outside the Atlas API', async () => {
    const request = new HttpRequest('GET', 'https://other.example.test/data');
    const error = new HttpErrorResponse({ status: 401, url: request.url });

    await expect(firstValueFrom(interceptor.intercept(request, handlerFor(error)))).rejects.toBe(error);
    expect(notificationService.error).toHaveBeenCalledExactlyOnceWith(error);
  });

  it('should show a snackbar for other HTTP errors', async () => {
    const request = new HttpRequest('GET', `${environment.atlasApiUrl}/line-directory/v2/lines`);
    const error = new HttpErrorResponse({ status: 500, url: request.url });

    await expect(firstValueFrom(interceptor.intercept(request, handlerFor(error)))).rejects.toBe(error);
    expect(notificationService.error).toHaveBeenCalledExactlyOnceWith(error);
  });

  it('should not show a snackbar for errors from the authority host', async () => {
    const config = environment.authConfig.config;
    const authority = Array.isArray(config) ? config[0]?.authority : config?.authority;
    const request = new HttpRequest<unknown>('POST', `${authority}/oauth2/v2.0/token`, null);
    const error = new HttpErrorResponse({ status: 400, url: request.url });

    await expect(firstValueFrom(interceptor.intercept(request, handlerFor(error)))).rejects.toBe(error);
    expect(notificationService.error).not.toHaveBeenCalled();
  });
});

function handlerFor(error: HttpErrorResponse): HttpHandler {
  return { handle: () => throwError(() => error) };
}

function invalidTokenError(url: string): HttpErrorResponse {
  return new HttpErrorResponse({
    status: 401,
    url,
    headers: new HttpHeaders({
      'WWW-Authenticate': 'Bearer realm="atlas", error="invalid_token", error_description="The access token expired"',
    }),
  });
}
