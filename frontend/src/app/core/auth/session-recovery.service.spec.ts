import { TestBed } from '@angular/core/testing';
import { AuthenticatedResult, EventTypes, OidcSecurityService, PublicEventsService } from 'angular-auth-oidc-client';
import { Subject, of } from 'rxjs';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { NotificationService } from '../notification/notification.service';
import { AuthService } from './auth.service';
import { SESSION_RECOVERY_FAILED, SessionRecoveryService } from './session-recovery.service';
import { TokenRefreshService } from './token-refresh.service';

describe('SessionRecoveryService', () => {
  let sessionRecoveryService: SessionRecoveryService;
  let events: Subject<{ type: EventTypes; value?: unknown }>;
  let authenticated: Subject<AuthenticatedResult>;
  let oidcSecurityService: Pick<OidcSecurityService, 'getAccessToken' | 'isAuthenticated$'>;
  let publicEventsService: Pick<PublicEventsService, 'registerForEvents'>;
  let authService: Pick<AuthService, 'login' | 'isLoggingOut'>;
  let notificationService: Pick<NotificationService, 'error'>;
  let tokenRefreshService: Pick<TokenRefreshService, 'refresh'>;

  beforeEach(() => {
    events = new Subject();
    authenticated = new Subject<AuthenticatedResult>();
    oidcSecurityService = {
      getAccessToken: vi.fn(() => of(accessTokenExpiringIn(600))),
      isAuthenticated$: authenticated.asObservable(),
    };
    publicEventsService = {
      registerForEvents: vi.fn(() => events.asObservable()),
    };
    authService = { login: vi.fn(), isLoggingOut: vi.fn(() => false) };
    notificationService = { error: vi.fn() };
    tokenRefreshService = { refresh: vi.fn(() => of('fresh-token')) };

    TestBed.configureTestingModule({
      providers: [
        { provide: OidcSecurityService, useValue: oidcSecurityService },
        { provide: PublicEventsService, useValue: publicEventsService },
        { provide: AuthService, useValue: authService },
        { provide: TokenRefreshService, useValue: tokenRefreshService },
        { provide: NotificationService, useValue: notificationService },
        SessionRecoveryService,
      ],
    });

    sessionRecoveryService = TestBed.inject(SessionRecoveryService);
  });

  afterEach(() => {
    sessionStorage.clear();
  });

  it('should redirect to login once for repeated silent renew failures', () => {
    sessionRecoveryService.start();

    events.next({ type: EventTypes.SilentRenewFailed });
    events.next({ type: EventTypes.SilentRenewFailed });
    authenticated.next({ isAuthenticated: false } as AuthenticatedResult);

    expect(authService.login).toHaveBeenCalledExactlyOnceWith();
  });

  it('should not start login when the session ends because the user logs out', () => {
    // Given
    vi.mocked(authService.isLoggingOut).mockReturnValue(true);
    sessionRecoveryService.start();
    authenticated.next({ isAuthenticated: true } as AuthenticatedResult);

    // When
    authenticated.next({ isAuthenticated: false } as AuthenticatedResult);

    // Then
    expect(authService.login).not.toHaveBeenCalled();
  });

  it('should show an error instead of redirecting again right after a recovery redirect', () => {
    // Given: a recovery redirect happened just before this page load
    sessionRecoveryService.recover();
    const reloadedService = TestBed.runInInjectionContext(() => new SessionRecoveryService());

    // When
    reloadedService.recover();

    // Then
    expect(authService.login).toHaveBeenCalledExactlyOnceWith();
    expect(notificationService.error).toHaveBeenCalledExactlyOnceWith(expect.any(Error), SESSION_RECOVERY_FAILED);
  });

  it('should refresh an expired access token when the document becomes visible', () => {
    Object.defineProperty(document, 'visibilityState', { configurable: true, value: 'visible' });
    vi.mocked(oidcSecurityService.getAccessToken).mockReturnValue(of(accessTokenExpiringIn(-1)));
    sessionRecoveryService.start();

    document.dispatchEvent(new Event('visibilitychange'));

    expect(tokenRefreshService.refresh).toHaveBeenCalledExactlyOnceWith();
  });

  it('should not refresh a valid access token when the document becomes visible', () => {
    Object.defineProperty(document, 'visibilityState', { configurable: true, value: 'visible' });
    sessionRecoveryService.start();

    document.dispatchEvent(new Event('visibilitychange'));

    expect(tokenRefreshService.refresh).not.toHaveBeenCalled();
  });

  it('should check token expiry when the browser comes online', () => {
    vi.mocked(oidcSecurityService.getAccessToken).mockReturnValue(of(accessTokenExpiringIn(-1)));
    sessionRecoveryService.start();

    window.dispatchEvent(new Event('online'));

    expect(tokenRefreshService.refresh).toHaveBeenCalledExactlyOnceWith();
  });
});

function accessTokenExpiringIn(seconds: number): string {
  const payload = btoa(JSON.stringify({ exp: Math.floor(Date.now() / 1000) + seconds }))
    .replace(/=/g, '')
    .replace(/\+/g, '-')
    .replace(/\//g, '_');
  return `header.${payload}.signature`;
}
