import {
  EnvironmentProviders,
  provideBrowserGlobalErrorListeners,
  provideCheckNoChangesConfig,
  provideZonelessChangeDetection,
} from '@angular/core';

/**
 * Used by the "zoneless" build configuration instead of change-detection.ts. The exhaustive check
 * periodically re-checks every view (dev mode only) and throws NG0100 for bindings that changed
 * without notifying Angular, i.e. state that would only have been rendered thanks to zone.js.
 */
export const changeDetectionProviders: EnvironmentProviders[] = [
  provideZonelessChangeDetection(),
  provideCheckNoChangesConfig({ exhaustive: true, interval: 1000 }),
  // zone.js forwards errors of timers and promises to the ErrorHandler; without it the global listeners do
  provideBrowserGlobalErrorListeners(),
];
