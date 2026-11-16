import { inject, Injectable } from '@angular/core';
import { LoginResponse, OidcSecurityService } from 'angular-auth-oidc-client';
import { Observable, finalize, map, shareReplay } from 'rxjs';

@Injectable({ providedIn: 'root' })
export class TokenRefreshService {
  private readonly oidcSecurityService = inject(OidcSecurityService);
  private inFlight?: Observable<string>;

  refresh(): Observable<string> {
    this.inFlight ??= this.oidcSecurityService.forceRefreshSession().pipe(
      map((result: LoginResponse) => {
        if (!result.isAuthenticated || !result.accessToken) {
          throw new Error('Token refresh did not return an authenticated session');
        }
        return result.accessToken;
      }),
      finalize(() => (this.inFlight = undefined)),
      shareReplay({ bufferSize: 1, refCount: false })
    );
    return this.inFlight;
  }
}
