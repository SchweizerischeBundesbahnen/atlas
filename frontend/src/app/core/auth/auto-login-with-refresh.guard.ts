import { EnvironmentInjector, inject, runInInjectionContext } from '@angular/core';
import { CanActivateFn } from '@angular/router';
import { autoLoginPartialRoutesGuard, OidcSecurityService } from 'angular-auth-oidc-client';
import { catchError, defer, of, switchMap, take } from 'rxjs';
import { isWithinRenewalWindow } from './auth-token.util';
import { TokenRefreshService } from './token-refresh.service';

/**
 * `autoLoginPartialRoutesGuard` starts a full login redirect as soon as the access token is within
 * `renewTimeBeforeTokenExpiresInSeconds`. Refresh first, so that only a lost session leads to a login.
 */
export const autoLoginWithRefreshGuard: CanActivateFn = (route, state) => {
  const injector = inject(EnvironmentInjector);
  const tokenRefreshService = inject(TokenRefreshService);

  return inject(OidcSecurityService)
    .getAccessToken()
    .pipe(
      take(1),
      switchMap((accessToken) =>
        accessToken && isWithinRenewalWindow(accessToken)
          ? tokenRefreshService.refresh().pipe(catchError(() => of('')))
          : of(accessToken)
      ),
      switchMap(() => defer(() => runInInjectionContext(injector, () => autoLoginPartialRoutesGuard(route, state))))
    );
};
