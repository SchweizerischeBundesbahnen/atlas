import { computed, inject, Injectable, signal } from '@angular/core';
import { MatSnackBar, MatSnackBarConfig, MatSnackBarRef } from '@angular/material/snack-bar';
import { TranslateService } from '@ngx-translate/core';
import { NotificationParamMessage } from './notification-param-message';
import { catchError, Subscription } from 'rxjs';
import { first } from 'rxjs/operators';
import { ErrorNotificationComponent } from './error/error-notification.component';
import { DisplayInfo } from '../../api';
import { NavigationStart, Router } from '@angular/router';
import { HttpErrorResponse } from '@angular/common/http';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';

const VERSIONING_NO_CHANGES_HTTP_STATUS = 520;

@Injectable({
  providedIn: 'root',
})
export class NotificationService {
  private readonly _displayCode = signal('');
  readonly displayCode = this._displayCode.asReadonly();
  readonly showOnlyCode = computed(() => this.displayCode().length === 0);
  SNACK_BAR_CONFIG: MatSnackBarConfig = {
    horizontalPosition: 'right',
    verticalPosition: 'top',
  };
  private readonly _correlationId = signal<string | null | undefined>(undefined);
  readonly correlationId = this._correlationId.asReadonly();
  private readonly router = inject(Router);
  private readonly snackBar = inject(MatSnackBar);
  private readonly translateService = inject(TranslateService);
  private routerEventSubscription?: Subscription;
  private readonly routerEventPipe = this.router.events.pipe(
    first(
      (event) =>
        event instanceof NavigationStart && !this.router.getCurrentNavigation()?.extras.state?.notDismissSnackBar
    ),
    catchError((err) => {
      throw err;
    }),
    takeUntilDestroyed()
  );

  success(msg: string, param?: NotificationParamMessage) {
    this.notify(msg, 'success', param);
  }

  error(error: HttpErrorResponse | Error, code?: string) {
    this._displayCode.set('');
    if (error instanceof HttpErrorResponse) {
      this._correlationId.set(error.headers.get('Correlation-Id'));
    }
    this.SNACK_BAR_CONFIG['duration'] = undefined;
    this.SNACK_BAR_CONFIG['panelClass'] = ['error', 'notification'];
    if (error instanceof HttpErrorResponse) {
      this.configureHttpErrorNotification(code, error);
    } else {
      this.configureErrorNotification(code, error);
    }
    const errorSnackBar = this.snackBar.openFromComponent(ErrorNotificationComponent, this.SNACK_BAR_CONFIG);
    this.dismissOnNavigation(errorSnackBar);
  }

  private configureErrorNotification(code: string | undefined, error: Error) {
    if (code) {
      this.configureErrorCodeNotification(code);
    } else {
      this.configureGenericClientErrorNotification(error);
    }
  }

  info(msg: string, param?: NotificationParamMessage) {
    this.notify(msg, 'info', param);
  }

  notify(msg: string, type: string, param?: NotificationParamMessage) {
    this.translateService
      .get(msg, param)
      .pipe(
        catchError((err) => {
          console.log(err);
          throw err;
        })
      )
      .subscribe((value) => {
        this.SNACK_BAR_CONFIG['duration'] = 5000;
        this.SNACK_BAR_CONFIG['panelClass'] = [type, 'notification'];
        this.snackBar.open(value, '', this.SNACK_BAR_CONFIG);
      });
  }

  arrayParametersToObject(displayInfo: DisplayInfo) {
    return Object.fromEntries(displayInfo.parameters.map((e) => [e.key, e.value]));
  }

  private dismissOnNavigation(errorSnackBar: MatSnackBarRef<ErrorNotificationComponent>) {
    this.routerEventSubscription?.unsubscribe();
    this.routerEventSubscription = this.routerEventPipe.subscribe(() => errorSnackBar.dismiss());
  }

  private configureHttpErrorNotification(code: string | undefined, errorResponse: HttpErrorResponse) {
    if (code) {
      this.configureErrorCodeNotification(code);
    } else if (errorResponse.error?.details) {
      if (errorResponse.status === VERSIONING_NO_CHANGES_HTTP_STATUS) {
        this.configureWarningNotification(errorResponse);
      } else {
        this.configureMultilineErrorNotification(errorResponse);
      }
    } else {
      this.configureGenericErrorNotification();
    }
  }

  private configureGenericErrorNotification() {
    this._displayCode.set('ERROR.GENERIC');
  }

  private configureGenericClientErrorNotification(error: Error) {
    console.error('Client error: ' + error);
    this._displayCode.set('ERROR.CLIENT.GENERIC');
  }

  private configureErrorCodeNotification(code: string) {
    this._displayCode.set(code);
  }

  private configureMultilineErrorNotification(errorResponse: HttpErrorResponse) {
    this.SNACK_BAR_CONFIG['data'] = errorResponse.error;
  }

  private configureWarningNotification(errorResponse: HttpErrorResponse) {
    this.SNACK_BAR_CONFIG['panelClass'] = ['warning', 'notification'];
    this._displayCode.set(errorResponse.error.details[0].displayInfo.code);
  }
}
