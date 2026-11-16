import { jwtDecode } from 'jwt-decode';
import { environment } from '../../../environments/environment';

export function isWithinRenewalWindow(accessToken: string): boolean {
  const expiresAt = jwtDecode<{ exp?: number }>(accessToken).exp;
  return typeof expiresAt !== 'number' || expiresAt <= Date.now() / 1000 + renewalOffsetSeconds();
}

function renewalOffsetSeconds(): number {
  const config = environment.authConfig.config;
  const oidcConfig = Array.isArray(config) ? config[0] : config;
  return oidcConfig?.renewTimeBeforeTokenExpiresInSeconds ?? 0;
}
