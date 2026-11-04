import { ComponentFixture, TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it, vi, type Mocked } from 'vitest';
import { provideZonelessChangeDetection } from '@angular/core';
import { By } from '@angular/platform-browser';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { of, Subject, throwError } from 'rxjs';

import { DialogManageTthComponent } from './dialog-manage-tth.component';
import { TimetableHearingYear } from '../../../api';
import { NotificationService } from '../../../core/notification/notification.service';
import { translateServiceProvider } from '../../../app.testing.mocks';
import { AppTestingModule } from '../../../app.testing.module';
import { TimetableHearingYearInternalService } from '../../../api/service/tth/timetable-hearing-year-internal.service';

describe('DialogManageTthComponent', () => {
  let component: DialogManageTthComponent;
  let fixture: ComponentFixture<DialogManageTthComponent>;

  let tthYearLidiServiceSpy: Mocked<
    Pick<
      TimetableHearingYearInternalService,
      'getHearingYear' | 'updateTimetableHearingSettings' | 'closeTimetableHearingYear'
    >
  >;
  let notificationServiceSpy: Mocked<Pick<NotificationService, 'success' | 'error'>>;
  let matDialogRefSpy: Mocked<Pick<MatDialogRef<DialogManageTthComponent, boolean>, 'close'>>;

  const matDialogDataMock = 2020;
  const tthYear: Partial<TimetableHearingYear> = {
    statementEditable: true,
    statementCreatableInternal: false,
    statementCreatableExternal: true,
  };

  const configureTestBed = (): void => {
    TestBed.configureTestingModule({
      providers: [
        provideZonelessChangeDetection(),
        translateServiceProvider,
        {
          provide: MAT_DIALOG_DATA,
          useValue: matDialogDataMock,
        },
        {
          provide: TimetableHearingYearInternalService,
          useValue: tthYearLidiServiceSpy,
        },
        {
          provide: NotificationService,
          useValue: notificationServiceSpy,
        },
        {
          provide: MatDialogRef,
          useValue: matDialogRefSpy,
        },
      ],
      imports: [AppTestingModule, DialogManageTthComponent],
    });
  };

  beforeEach(() => {
    tthYearLidiServiceSpy = {
      getHearingYear: vi.fn().mockReturnValue(of(tthYear)),
      updateTimetableHearingSettings: vi.fn(),
      closeTimetableHearingYear: vi.fn(),
    };
    notificationServiceSpy = {
      success: vi.fn(),
      error: vi.fn(),
    };
    matDialogRefSpy = {
      close: vi.fn(),
    };
  });

  const createComponent = (): void => {
    configureTestBed();
    fixture = TestBed.createComponent(DialogManageTthComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  };

  describe('with an immediately resolving hearing year', () => {
    beforeEach(() => createComponent());

    it('should create and initialize', () => {
      expect(component).toBeTruthy();
      expect(component.currentView()).toBe('manage');
      expect(tthYearLidiServiceSpy.getHearingYear).toHaveBeenCalledWith(2020);
    });

    it('should adopt the loaded slider values', () => {
      expect(component.statementCreatableExternalSliderValue()).toBe(true);
      expect(component.statementCreatableInternalSliderValue()).toBe(false);
      expect(component.statementEditableSliderValue()).toBe(true);
    });

    it('should handleSaveAndCloseClick', () => {
      tthYearLidiServiceSpy.updateTimetableHearingSettings.mockReturnValue(of(undefined));

      component.handleSaveAndCloseClick();
      expect(component.actionButtonsDisabled()).toBe(true);
      expect(tthYearLidiServiceSpy.updateTimetableHearingSettings).toHaveBeenCalledWith(2020, {
        statementEditable: true,
        statementCreatableInternal: false,
        statementCreatableExternal: true,
      } as TimetableHearingYear);
      expect(matDialogRefSpy.close).toHaveBeenCalledWith(true);
      expect(notificationServiceSpy.success).toHaveBeenCalledWith(
        'TTH.MANAGE_TIMETABLE_HEARING.SUCCESSFUL_SAVE_NOTIFICATION'
      );
    });

    it('should handleCloseViewTthCloseClick', () => {
      tthYearLidiServiceSpy.closeTimetableHearingYear.mockReturnValue(
        of({
          timetableYear: 2020,
          hearingFrom: new Date(),
          hearingTo: new Date(),
        })
      );

      component.handleCloseViewTthCloseClick();

      expect(component.actionButtonsDisabled()).toBe(true);
      expect(tthYearLidiServiceSpy.closeTimetableHearingYear).toHaveBeenCalledWith(2020);
      expect(matDialogRefSpy.close).toHaveBeenCalledWith(true);
      expect(notificationServiceSpy.success).toHaveBeenCalledWith(
        'TTH.CLOSE_TIMETABLE_HEARING.SUCCESSFUL_CLOSE_NOTIFICATION'
      );
    });

    it('should render the close-timetable-hearing view after the manage view close click', async () => {
      expect(fixture.debugElement.query(By.css('[buttonDataCy=closeTthYearButton]'))).toBeTruthy();

      component.handleManageViewTthCloseClick();
      await fixture.whenStable();

      expect(component.currentView()).toBe('closeTimetableHearing');
      expect(fixture.debugElement.query(By.css('[buttonDataCy=closeTthTimetableHearingButton]'))).toBeTruthy();
      expect(fixture.debugElement.query(By.css('[buttonDataCy=closeTthYearButton]'))).toBeNull();
    });

    it('should render the manage view again after cancelling the close view', async () => {
      component.handleManageViewTthCloseClick();
      await fixture.whenStable();

      component.handleCloseViewCancelClick();
      await fixture.whenStable();

      expect(component.currentView()).toBe('manage');
      expect(fixture.debugElement.query(By.css('[buttonDataCy=closeTthYearButton]'))).toBeTruthy();
    });

    it('should close the dialog without a result on manage view cancel', () => {
      component.handleManageViewCancelClick();

      expect(matDialogRefSpy.close).toHaveBeenCalledWith();
    });
  });

  describe('with an asynchronously resolving hearing year', () => {
    let hearingYear$: Subject<TimetableHearingYear>;

    beforeEach(() => {
      hearingYear$ = new Subject<TimetableHearingYear>();
      tthYearLidiServiceSpy.getHearingYear.mockReturnValue(hearingYear$);
      createComponent();
    });

    it('should render the loading view until the hearing year arrives', () => {
      expect(component.currentView()).toBe('loading');
      expect(fixture.debugElement.query(By.css('[buttonDataCy=closeTthYearButton]'))).toBeNull();
    });

    it('should refresh the view when the hearing year arrives asynchronously', async () => {
      hearingYear$.next({
        timetableYear: 2020,
        hearingFrom: new Date(),
        hearingTo: new Date(),
        statementEditable: true,
        statementCreatableInternal: true,
        statementCreatableExternal: false,
      });

      await fixture.whenStable();

      expect(component.currentView()).toBe('manage');
      expect(component.statementCreatableExternalSliderValue()).toBe(false);
      expect(component.statementCreatableInternalSliderValue()).toBe(true);
      expect(fixture.debugElement.query(By.css('[buttonDataCy=closeTthYearButton]'))).toBeTruthy();
    });
  });

  describe('error handling', () => {
    it('should notify and close the dialog when loading the hearing year fails', () => {
      const loadError = new Error('load failed');
      tthYearLidiServiceSpy.getHearingYear.mockReturnValue(throwError(() => loadError));

      createComponent();

      expect(matDialogRefSpy.close).toHaveBeenCalledWith(true);
      expect(notificationServiceSpy.error).toHaveBeenCalledWith(loadError);
    });

    it('should notify and close the dialog when saving fails', () => {
      createComponent();
      const saveError = new Error('save failed');
      tthYearLidiServiceSpy.updateTimetableHearingSettings.mockReturnValue(throwError(() => saveError));

      component.handleSaveAndCloseClick();

      expect(matDialogRefSpy.close).toHaveBeenCalledWith();
      expect(notificationServiceSpy.error).toHaveBeenCalledWith(saveError);
    });

    it('should notify and close the dialog when closing the hearing year fails', () => {
      createComponent();
      const closeError = new Error('close failed');
      tthYearLidiServiceSpy.closeTimetableHearingYear.mockReturnValue(throwError(() => closeError));

      component.handleCloseViewTthCloseClick();

      expect(matDialogRefSpy.close).toHaveBeenCalledWith();
      expect(notificationServiceSpy.error).toHaveBeenCalledWith(closeError);
    });

    it('should throw when saving without a loaded hearing year', () => {
      const hearingYear$ = new Subject<TimetableHearingYear>();
      tthYearLidiServiceSpy.getHearingYear.mockReturnValue(hearingYear$);
      createComponent();

      expect(() => component.handleSaveAndCloseClick()).toThrowError('TimetableHearingYear should be defined here');
    });
  });
});
