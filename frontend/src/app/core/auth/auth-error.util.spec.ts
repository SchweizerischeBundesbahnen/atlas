import { afterEach, describe, expect, it } from 'vitest';
import { environment } from '../../../environments/environment';
import { isAtlasApiUrl } from './auth-error.util';

describe('isAtlasApiUrl', () => {
  const configuredApiUrl = environment.atlasApiUrl;

  afterEach(() => {
    environment.atlasApiUrl = configuredApiUrl;
  });

  it('should match a path below an API url configured with trailing slashes', () => {
    // Given
    environment.atlasApiUrl = 'https://atlas.example//';

    // When
    const result = isAtlasApiUrl('https://atlas.example/line-directory/v2/lines');

    // Then
    expect(result).toBe(true);
  });

  it('should not match a host that only shares the API url as prefix', () => {
    // Given
    environment.atlasApiUrl = 'https://atlas.example/';

    // When
    const result = isAtlasApiUrl('https://atlas.example.evil/line-directory');

    // Then
    expect(result).toBe(false);
  });

  it('should check an API url containing a long run of slashes in linear time', () => {
    // Given
    const apiUrl = `https://atlas.example${'/'.repeat(100_000)}api`;
    environment.atlasApiUrl = apiUrl;
    const start = performance.now();

    // When
    const result = isAtlasApiUrl(`${apiUrl}/line-directory`);

    // Then
    expect(result).toBe(true);
    expect(performance.now() - start).toBeLessThan(200);
  });
});
