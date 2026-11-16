import { DestroyRef, inject, Injectable } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { EventTypes, OidcSecurityService, PublicEventsService } from 'angular-auth-oidc-client';
import {
  EMPTY,
  NEVER,
  Subject,
  catchError,
  exhaustMap,
  filter,
  fromEvent,
  merge,
  pairwise,
  switchMap,
  take,
} from 'rxjs';
import { NotificationService } from '../notification/notification.service';
import { AuthService } from './auth.service';
import { isWithinRenewalWindow } from './auth-token.util';
import { TokenRefreshService } from './token-refresh.service';

export const SESSION_RECOVERY_FAILED = 'ERROR.SESSION_RECOVERY_FAILED';
const LAST_RECOVERY_KEY = 'sessionRecoveryAt';
const RECOVERY_COOLDOWN_MS = 60_000;

@Injectable({ providedIn: 'root' })
export class SessionRecoveryService {
  private readonly destroyRef = inject(DestroyRef);
  private readonly oidcSecurityService = inject(OidcSecurityService);
  private readonly publicEventsService = inject(PublicEventsService);
  private readonly authService = inject(AuthService);
  private readonly tokenRefreshService = inject(TokenRefreshService);
  private readonly notificationService = inject(NotificationService);
  private readonly recoveryRequests = new Subject<void>();
  private started = false;

  constructor() {
    // Latches after the first request: one redirect (or one error) per page lifetime.
    this.recoveryRequests
      .pipe(
        filter(() => !this.authService.isLoggingOut()),
        exhaustMap(() => {
          this.redirectToLoginUnlessRecentlyTried();
          return NEVER;
        }),
        takeUntilDestroyed(this.destroyRef)
      )
      .subscribe();
  }

  start(): void {
    if (this.started) {
      return;
    }
    this.started = true;

    this.publicEventsService
      .registerForEvents()
      .pipe(
        filter((event) => event.type === EventTypes.SilentRenewFailed),
        takeUntilDestroyed(this.destroyRef)
      )
      .subscribe(() => this.recover());

    this.oidcSecurityService.isAuthenticated$
      .pipe(
        pairwise(),
        filter(([previous, current]) => previous.isAuthenticated && !current.isAuthenticated),
        takeUntilDestroyed(this.destroyRef)
      )
      .subscribe(() => this.recover());

    merge(
      fromEvent(document, 'visibilitychange').pipe(filter(() => document.visibilityState === 'visible')),
      fromEvent(window, 'online')
    )
      .pipe(
        exhaustMap(() => this.refreshIfNeeded()),
        takeUntilDestroyed(this.destroyRef)
      )
      .subscribe();
  }

  recover(): void {
    this.recoveryRequests.next();
  }

  private redirectToLoginUnlessRecentlyTried(): void {
    const lastRecoveryAt = Number(sessionStorage.getItem(LAST_RECOVERY_KEY));
    if (lastRecoveryAt && Date.now() - lastRecoveryAt < RECOVERY_COOLDOWN_MS) {
      // A fresh login did not restore the session; another redirect would loop.
      this.notificationService.error(new Error('Session recovery failed'), SESSION_RECOVERY_FAILED);
      return;
    }
    sessionStorage.setItem(LAST_RECOVERY_KEY, String(Date.now()));
    this.authService.login();
  }

  private refreshIfNeeded() {
    return this.oidcSecurityService.getAccessToken().pipe(
      take(1),
      filter((accessToken) => !!accessToken && isWithinRenewalWindow(accessToken)),
      switchMap(() => this.tokenRefreshService.refresh()),
      catchError(() => {
        this.recover();
        return EMPTY;
      })
    );
  }
}
