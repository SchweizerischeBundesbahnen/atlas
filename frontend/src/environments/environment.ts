// This file can be replaced during build by using the `fileReplacements` array.
// `ng build` replaces `environment.ts` with `environment.prod.ts`.
// The list of file replacements can be found in `angular.json`.

import { Environment } from './environment.model';
import packageJson from '../../package.json';
import { atlasReleaseNotes, authority } from './environment.common';
import { LogLevel, OpenIdConfiguration, PassedInitialConfig } from 'angular-auth-oidc-client';
import 'angular-server-side-configuration/process';

const app: OpenIdConfiguration = {
  configId: 'app',
  authority,
  redirectUrl: location.origin,
  clientId: '18746f30-7978-48b5-b19b-0f871fb12e67',
  // The `openid` scope is required by the library.
  // The `profile` scope is needed by the user menu in the header.
  // `offline_access` is needed to get a refresh token.
  scope: 'openid profile email offline_access api://87e6e634-6ba1-4e7a-869d-3348b4c3eafc/.default',
  silentRenew: true,
  useRefreshToken: true,
  renewTimeBeforeTokenExpiresInSeconds: 90,
  useRefreshTokenLock: true,
  autoUserInfo: false,
  maxIdTokenIatOffsetAllowedInSeconds: 600,
  ignoreNonceAfterRefresh: true, // see https://github.com/damienbod/angular-auth-oidc-client/issues/1947
  // An array of secure urls to which the token should be appended
  // if a request is made to one of these urls.
  // Docs: https://angular-auth-oidc-client.com/docs/documentation/interceptors
  secureRoutes: ['http://localhost:8888'],
  postLogoutRedirectUri: 'http://localhost:4200',
  logLevel: LogLevel.Error,
};

const authConfig: PassedInitialConfig = {
  // If using multiple configurations, add them after the app configuration.
  config: [app],
};

export const environment: Environment = {
  production: false,
  label: 'dev',
  appVersion: packageJson.version,
  atlasApiUrl: 'http://localhost:8888',
  atlasUnauthApiUrl: 'http://localhost:6969',
  authConfig,
  atlasReleaseNotes,
  journeyMapsApiKey: process.env.JOURNEY_MAPS_API_KEY!,
  arcgisMapToken: process.env.ARCGIS_MAP_TOKEN!,
};
