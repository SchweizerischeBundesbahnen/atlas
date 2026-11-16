import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { ActivatedRouteSnapshot, provideRouter, RouterStateSnapshot } from '@angular/router';
import { autoLoginPartialRoutesGuard, provideAuth } from 'angular-auth-oidc-client';
import { firstValueFrom } from 'rxjs';
import { afterEach, describe, expect, it } from 'vitest';
import { environment as developmentEnvironment } from './environment';
import { environment as productionEnvironment } from './environment.prod';

describe('OIDC token renewal configuration', () => {
  afterEach(() => {
    sessionStorage.clear();
  });

  it('should configure the development environment with the renewal offset and refresh lock', () => {
    const config = developmentEnvironment.authConfig.config;
    const oidcConfig = Array.isArray(config) ? config[0] : config;
    expect(oidcConfig).toMatchObject({
      renewTimeBeforeTokenExpiresInSeconds: 90,
      useRefreshTokenLock: true,
    });
  });

  it('should configure the production environment with the renewal offset and refresh lock', () => {
    const config = productionEnvironment.authConfig.config;
    const oidcConfig = Array.isArray(config) ? config[0] : config;
    expect(oidcConfig).toMatchObject({
      renewTimeBeforeTokenExpiresInSeconds: 90,
      useRefreshTokenLock: true,
    });
  });

  it('should make the partial-login route guard start login within the configured renewal offset', async () => {
    const expiresAt = Date.now() + 60_000;
    const accessToken = tokenWithExpiry(expiresAt);
    sessionStorage.setItem(
      'app',
      JSON.stringify({
        authzData: accessToken,
        authnResult: { id_token: accessToken, access_token: accessToken },
        access_token_expires_at: expiresAt,
      })
    );
    TestBed.configureTestingModule({
      providers: [
        provideAuth(developmentEnvironment.authConfig),
        provideRouter([]),
        provideHttpClient(),
        provideHttpClientTesting(),
      ],
    });
    const route = { data: {} } as ActivatedRouteSnapshot;
    const result = TestBed.runInInjectionContext(() => autoLoginPartialRoutesGuard(route, {} as RouterStateSnapshot));

    const canActivate = await firstValueFrom(result);

    expect(canActivate).toBe(false);
  });
});

function tokenWithExpiry(expiresAt: number): string {
  const exp = Math.floor(expiresAt / 1000);
  const payload = btoa(JSON.stringify({ exp })).replace(/=/g, '').replace(/\+/g, '-').replace(/\//g, '_');
  return `header.${payload}.signature`;
}
