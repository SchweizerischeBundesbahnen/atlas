import {
  ApplicationConfig,
  enableProdMode,
  ErrorHandler,
  importProvidersFrom,
  inject,
  provideAppInitializer,
} from '@angular/core';
import { CoreModule } from './core/module/core.module';
import { DateModule } from './core/module/date.module';
import { provideTranslateService, TranslatePipe } from '@ngx-translate/core';
import {
  HTTP_INTERCEPTORS,
  provideHttpClient,
  withFetch,
  withInterceptors,
  withInterceptorsFromDi,
} from '@angular/common/http';
import { AppRouting } from './app-routing';
import { environment } from '../environments/environment';
import { provideServiceWorker } from '@angular/service-worker';
import { GlobalErrorHandler } from './core/configuration/global-error-handler';
import { ServerErrorInterceptor } from './core/configuration/server-error-interceptor';
import { provideTranslateHttpLoader } from '@ngx-translate/http-loader';
import { MatPaginatorIntl } from '@angular/material/paginator';
import { TranslatedPaginator } from './core/components/table/translated-paginator';
import { MAT_CHIPS_DEFAULT_OPTIONS } from '@angular/material/chips';
import { ENTER } from '@angular/cdk/keycodes';
import { provideAuth, withAppInitializerAuthCheck } from 'angular-auth-oidc-client';
import { ServiceWorkerService } from './service-worker.service';
import { provideSignalFormsConfig } from '@angular/forms/signals';
import { NG_STATUS_CLASSES } from '@angular/forms/signals/compat';
import { atlasAuthInterceptors } from './core/auth/auth-retry.interceptor';
import { SessionRecoveryService } from './core/auth/session-recovery.service';

if (environment.production) {
  enableProdMode();
}

export const appConfig: ApplicationConfig = {
  providers: [
    provideTranslateService({
      loader: provideTranslateHttpLoader({
        prefix: './assets/i18n/',
        suffix: '.json',
        enforceLoading: true,
        useHttpBackend: true,
      }),
    }),
    TranslatePipe,
    importProvidersFrom(CoreModule, DateModule.forRoot(), AppRouting),
    { provide: MatPaginatorIntl, useClass: TranslatedPaginator },
    {
      provide: MAT_CHIPS_DEFAULT_OPTIONS,
      useValue: {
        separatorKeyCodes: [ENTER],
      },
    },
    { provide: ErrorHandler, useClass: GlobalErrorHandler },
    {
      provide: HTTP_INTERCEPTORS,
      useClass: ServerErrorInterceptor,
      multi: true,
    },
    provideServiceWorker('ngsw-worker.js', {
      enabled: environment.production,
      // Register the ServiceWorker as soon as the application is stable
      // or after 30 seconds (whichever comes first).
      registrationStrategy: 'registerWhenStable:30000',
    }),
    provideHttpClient(withFetch(), withInterceptorsFromDi(), withInterceptors(atlasAuthInterceptors())),
    // Signal forms only add ng-touched/ng-invalid/... classes on request; the @atlas/form styles (e.g. the red border of
    // invalid fields) rely on them like the reactive form components did
    provideSignalFormsConfig({ classes: NG_STATUS_CLASSES }),
    provideAppInitializer(() => {
      inject(SessionRecoveryService).start();
    }),
    provideAuth(environment.authConfig, withAppInitializerAuthCheck()),
    provideAppInitializer(() => {
      inject(ServiceWorkerService);
    }),
  ],
};
