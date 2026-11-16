import { ErrorHandler, inject, Injectable, isDevMode } from '@angular/core';
import { NotificationService } from '../notification/notification.service';

@Injectable()
export class GlobalErrorHandler implements ErrorHandler {
  private readonly notificationService = inject(NotificationService);

  handleError(error: Error) {
    if (isDevMode()) {
      // Like Angular's default ErrorHandler, so framework errors (e.g. NG0100) are visible during development and e2e runs
      console.error(error);
    }
    this.notificationService.error(error);
  }
}
