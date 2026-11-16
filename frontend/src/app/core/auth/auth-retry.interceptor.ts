import { HttpErrorResponse, HttpHandlerFn, HttpInterceptorFn, HttpRequest } from '@angular/common/http';
import { inject } from '@angular/core';
import { authInterceptor, OidcSecurityService } from 'angular-auth-oidc-client';
import { catchError, of, switchMap, take, throwError } from 'rxjs';
import { NotificationService } from '../notification/notification.service';
import { isAtlasApiUnauthorized, isRefreshableUnauthorized } from './auth-error.util';
import { SessionRecoveryService } from './session-recovery.service';
import { TokenRefreshService } from './token-refresh.service';

export const SESSION_RENEWED_RETRY = 'ERROR.SESSION_RENEWED_RETRY';

/**
 * `authInterceptor()` must run first so that the retry interceptor sees the token the request was
 * actually sent with. The retried request bypasses `authInterceptor()` and carries its token explicitly.
 */
export function atlasAuthInterceptors(): HttpInterceptorFn[] {
  return [authInterceptor(), authRetryInterceptor];
}

/**
 * Owns every 401 from the Atlas API, including the user feedback for it; `ServerErrorInterceptor`
 * skips these responses.
 */
export const authRetryInterceptor: HttpInterceptorFn = (request, next) => {
  const oidcSecurityService = inject(OidcSecurityService);
  const tokenRefreshService = inject(TokenRefreshService);
  const sessionRecoveryService = inject(SessionRecoveryService);
  const notificationService = inject(NotificationService);

  return next(request).pipe(
    catchError((error: unknown) => {
      if (!isAtlasApiUnauthorized(request.url, error)) {
        return throwError(() => error);
      }
      if (!isRefreshableUnauthorized(error)) {
        notificationService.error(error);
        return throwError(() => error);
      }

      const sentToken = getBearerToken(request.headers.get('Authorization'));
      return oidcSecurityService.getAccessToken().pipe(
        take(1),
        switchMap((storedToken) =>
          storedToken && storedToken !== sentToken
            ? of(storedToken)
            : tokenRefreshService.refresh().pipe(
                catchError(() => {
                  sessionRecoveryService.recover();
                  return throwError(() => error);
                })
              )
        ),
        switchMap((freshToken) => {
          if (!isIdempotent(request.method)) {
            notificationService.error(error, SESSION_RENEWED_RETRY);
            return throwError(() => error);
          }
          return retryWithToken(request, freshToken, next, notificationService);
        })
      );
    })
  );
};

function retryWithToken(
  request: HttpRequest<unknown>,
  token: string,
  next: HttpHandlerFn,
  notificationService: NotificationService
) {
  return next(request.clone({ setHeaders: { Authorization: `Bearer ${token}` } })).pipe(
    catchError((error: unknown) => {
      if (error instanceof HttpErrorResponse && error.status === 401) {
        notificationService.error(error);
      }
      return throwError(() => error);
    })
  );
}

function getBearerToken(authorization: string | null): string {
  return authorization?.replace(/^Bearer\s+/i, '') ?? '';
}

function isIdempotent(method: string): boolean {
  return ['GET', 'HEAD', 'OPTIONS'].includes(method.toUpperCase());
}
