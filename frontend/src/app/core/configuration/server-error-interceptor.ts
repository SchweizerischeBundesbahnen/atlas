import { inject, Injectable } from '@angular/core';
import { HttpErrorResponse, HttpEvent, HttpHandler, HttpInterceptor, HttpRequest } from '@angular/common/http';
import { catchError, Observable, retry } from 'rxjs';
import { NotificationService } from '../notification/notification.service';
import { environment } from '../../../environments/environment';
import { isAtlasApiUnauthorized } from '../auth/auth-error.util';

@Injectable()
export class ServerErrorInterceptor implements HttpInterceptor {
  private readonly notificationService = inject(NotificationService);

  intercept(
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    request: HttpRequest<any>,
    next: HttpHandler
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
  ): Observable<HttpEvent<any>> {
    if (this.isAuthorityRequest(request.url)) {
      return next.handle(request);
    }

    return next.handle(request).pipe(
      retry(0),
      catchError((error: HttpErrorResponse) => {
        if (!isAtlasApiUnauthorized(request.url, error)) {
          this.notificationService.error(error);
        }
        throw error;
      })
    );
  }

  private isAuthorityRequest(url: string): boolean {
    const config = environment.authConfig.config;
    const authority = Array.isArray(config) ? config[0]?.authority : config?.authority;
    return !!authority && new URL(url, location.origin).origin === new URL(authority).origin;
  }
}
