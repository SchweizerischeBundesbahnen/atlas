import { beforeEach, describe, expect, it, vi } from 'vitest';
import { TestBed } from '@angular/core/testing';
import { LoginResponse, OidcSecurityService } from 'angular-auth-oidc-client';
import { Subject } from 'rxjs';
import { TokenRefreshService } from './token-refresh.service';

describe('TokenRefreshService', () => {
  let tokenRefreshService: TokenRefreshService;
  let refreshResult: Subject<LoginResponse>;
  let oidcSecurityService: Pick<OidcSecurityService, 'forceRefreshSession'>;

  beforeEach(() => {
    refreshResult = new Subject<LoginResponse>();
    oidcSecurityService = {
      forceRefreshSession: vi.fn(() => refreshResult.asObservable()),
    };

    TestBed.configureTestingModule({
      providers: [{ provide: OidcSecurityService, useValue: oidcSecurityService }, TokenRefreshService],
    });

    tokenRefreshService = TestBed.inject(TokenRefreshService);
  });

  it('should share one refresh between concurrent callers', () => {
    const firstResult: string[] = [];
    const secondResult: string[] = [];

    tokenRefreshService.refresh().subscribe((token) => firstResult.push(token));
    tokenRefreshService.refresh().subscribe((token) => secondResult.push(token));

    expect(oidcSecurityService.forceRefreshSession).toHaveBeenCalledExactlyOnceWith();

    refreshResult.next({ isAuthenticated: true, accessToken: 'fresh-token' } as LoginResponse);
    refreshResult.complete();

    expect(firstResult).toEqual(['fresh-token']);
    expect(secondResult).toEqual(['fresh-token']);
  });

  it('should fail when the refresh result is unauthenticated', () => {
    const errors: unknown[] = [];

    tokenRefreshService.refresh().subscribe({ error: (error: unknown) => errors.push(error) });
    refreshResult.next({ isAuthenticated: false, accessToken: '' } as LoginResponse);

    expect(errors).toHaveLength(1);
    expect(errors[0]).toBeInstanceOf(Error);
  });
});
