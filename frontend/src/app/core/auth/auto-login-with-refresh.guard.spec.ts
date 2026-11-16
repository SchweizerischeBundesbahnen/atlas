import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { ActivatedRouteSnapshot, provideRouter, RouterStateSnapshot } from '@angular/router';
import { provideAuth } from 'angular-auth-oidc-client';
import { Observable, defer, firstValueFrom, of, throwError } from 'rxjs';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { environment } from '../../../environments/environment';
import { autoLoginWithRefreshGuard } from './auto-login-with-refresh.guard';
import { TokenRefreshService } from './token-refresh.service';

describe('autoLoginWithRefreshGuard', () => {
  let refresh: ReturnType<typeof vi.fn<() => Observable<string>>>;

  beforeEach(() => {
    refresh = vi.fn(() =>
      defer(() => {
        storeSession(Date.now() + 600_000);
        return of('fresh-token');
      })
    );
    TestBed.configureTestingModule({
      providers: [
        provideAuth(environment.authConfig),
        provideRouter([]),
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: TokenRefreshService, useValue: { refresh } },
      ],
    });
  });

  afterEach(() => {
    sessionStorage.clear();
  });

  function activate(): Promise<boolean> {
    const result = TestBed.runInInjectionContext(() =>
      autoLoginWithRefreshGuard({ data: {} } as ActivatedRouteSnapshot, {} as RouterStateSnapshot)
    );
    return firstValueFrom(result as Observable<boolean>);
  }

  it('should refresh a token within the renewal offset instead of starting a login', async () => {
    // Given
    storeSession(Date.now() + 60_000);

    // When
    const canActivate = await activate();

    // Then
    expect(canActivate).toBe(true);
    expect(refresh).toHaveBeenCalledExactlyOnceWith();
  });

  it('should not refresh a token outside the renewal offset', async () => {
    storeSession(Date.now() + 600_000);

    const canActivate = await activate();

    expect(canActivate).toBe(true);
    expect(refresh).not.toHaveBeenCalled();
  });

  it('should fall back to login when the refresh fails', async () => {
    storeSession(Date.now() + 60_000);
    refresh.mockReturnValue(throwError(() => new Error('refresh failed')));

    const canActivate = await activate();

    expect(canActivate).toBe(false);
  });
});

function storeSession(expiresAt: number) {
  const token = tokenWithExpiry(expiresAt);
  sessionStorage.setItem(
    'app',
    JSON.stringify({
      authzData: token,
      authnResult: { id_token: token, access_token: token },
      access_token_expires_at: expiresAt,
    })
  );
}

function tokenWithExpiry(expiresAt: number): string {
  const payload = btoa(JSON.stringify({ exp: Math.floor(expiresAt / 1000) }))
    .replace(/=/g, '')
    .replace(/\+/g, '-')
    .replace(/\//g, '_');
  return `header.${payload}.signature`;
}
