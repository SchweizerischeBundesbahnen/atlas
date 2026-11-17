import { HttpErrorResponse } from '@angular/common/http';
import { environment } from '../../../environments/environment';

export function isAtlasApiUrl(url: string): boolean {
  const apiUrl = withoutTrailingSlashes(environment.atlasApiUrl);
  return url === apiUrl || url.startsWith(`${apiUrl}/`) || url.startsWith(`${apiUrl}?`);
}

function withoutTrailingSlashes(value: string): string {
  let end = value.length;
  while (end > 0 && value[end - 1] === '/') {
    end--;
  }
  return value.slice(0, end);
}

export function isAtlasApiUnauthorized(url: string, error: unknown): error is HttpErrorResponse {
  return error instanceof HttpErrorResponse && error.status === 401 && isAtlasApiUrl(url);
}

/**
 * A 401 may be fixed by a token refresh unless a readable challenge names another cause
 * (e.g. `insufficient_scope`, `insufficient_claims`). The challenge is unreadable when the gateway's
 * CORS config does not expose `WWW-Authenticate`; such 401s are treated as refreshable.
 */
export function isRefreshableUnauthorized(error: HttpErrorResponse): boolean {
  if (error.status !== 401) {
    return false;
  }
  const challenge = error.headers.get('WWW-Authenticate');
  if (!challenge) {
    return true;
  }
  if (!/^\s*Bearer\b/i.test(challenge)) {
    return false;
  }
  const errorCode = /(?:^|,)\s*error\s*=\s*"?([^",\s]+)"?/i.exec(challenge.replace(/^\s*Bearer\b/i, ''))?.[1];
  return !errorCode || errorCode.toLowerCase() === 'invalid_token';
}
