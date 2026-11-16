import { provideZonelessChangeDetection } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { GlobalErrorHandler } from './global-error-handler';
import { NotificationService } from '../notification/notification.service';

describe('GlobalErrorHandler', () => {
  afterEach(() => vi.restoreAllMocks());

  it('should show the error and log it to the console in dev mode', () => {
    const notificationService = { error: vi.fn() };
    TestBed.configureTestingModule({
      providers: [
        provideZonelessChangeDetection(),
        GlobalErrorHandler,
        { provide: NotificationService, useValue: notificationService },
      ],
    });
    const consoleError = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const error = new Error('NG0100: ExpressionChangedAfterItHasBeenCheckedError');

    TestBed.inject(GlobalErrorHandler).handleError(error);

    expect(notificationService.error).toHaveBeenCalledWith(error);
    expect(consoleError).toHaveBeenCalledWith(error);
  });
});
