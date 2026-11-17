import { provideZonelessChangeDetection } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vitest';
import { mock, mockClear } from 'vitest-mock-extended';
import { SwissCanton, TimetableHearingStatementV2 } from '../../../../../../api';
import { NotificationService } from '../../../../../../core/notification/notification.service';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { StatementDataProtectionCheckDialogComponent } from './statement-data-protection-check.dialog.component';
import { TimetableHearingStatementInternalService } from '../../../../../../api/service/tth/timetable-hearing-statement-internal.service';
import { translateServiceProvider } from '../../../../../../app.testing.mocks';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { of } from 'rxjs';

const statementWithoutDocuments: TimetableHearingStatementV2 = {
  id: 1,
  swissCanton: SwissCanton.Bern,
  statement: 'Canton change statement.',
  publicComment: 'This is justification.',
  cantonTransferComment: 'This is canton change comment.',
  statementSender: {
    emails: new Set('atlas@sbb.ch'),
  },
};

const statementWithTwoDocuments: TimetableHearingStatementV2 = {
  ...statementWithoutDocuments,
  documents: [
    { id: 1, fileName: 'file1.pdf', fileSize: 10 },
    { id: 2, fileName: 'file2.pdf', fileSize: 10 },
  ],
};

const notificationService = mock<NotificationService>();
const dialogRef = mock<MatDialogRef<StatementDataProtectionCheckDialogComponent, boolean>>();
const timetableHearingStatementsService = mock<TimetableHearingStatementInternalService>();
timetableHearingStatementsService.checkDataProtection.mockReturnValue(of(undefined));

describe('StatementDataProtectionCheckDialogComponent', () => {
  let component: StatementDataProtectionCheckDialogComponent;
  let fixture: ComponentFixture<StatementDataProtectionCheckDialogComponent>;

  function setupTestBed(statement: TimetableHearingStatementV2) {
    mockClear(dialogRef);
    mockClear(timetableHearingStatementsService);

    TestBed.configureTestingModule({
      providers: [
        provideZonelessChangeDetection(),
        { provide: MAT_DIALOG_DATA, useValue: statement },
        { provide: NotificationService, useValue: notificationService },
        { provide: MatDialogRef, useValue: dialogRef },
        {
          provide: TimetableHearingStatementInternalService,
          useValue: timetableHearingStatementsService,
        },
        translateServiceProvider,
        provideHttpClient(),
        provideHttpClientTesting(),
      ],
    });

    fixture = TestBed.createComponent(StatementDataProtectionCheckDialogComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  }

  describe('without documents', () => {
    beforeEach(() => {
      setupTestBed(statementWithoutDocuments);
    });

    it('should perform data protection check without documents', () => {
      //given
      expect(component.hasDocuments).toBe(false);

      // when
      component.statementForm.hasStatementPersonalInformation().value.set(false);
      component.completeTextDataProtection();

      // then
      expect(timetableHearingStatementsService.checkDataProtection).toHaveBeenCalledTimes(1);
      expect(notificationService.success).toHaveBeenCalledTimes(1);
      expect(dialogRef.close).toHaveBeenCalledExactlyOnceWith(true);
    });

    it('should force anonymizing of text if it has personal information', () => {
      // when
      component.statementForm.hasStatementPersonalInformation().value.set(true);
      component.completeTextDataProtection();

      // then
      expect(hasNoAnonymizationError()).toBe(true);
      expect(timetableHearingStatementsService.checkDataProtection).not.toHaveBeenCalled();

      // when
      component.statementForm.hasStatementPersonalInformation().value.set(true);
      component.statementForm.anonymousStatement().value.set('anonymized text');
      component.completeTextDataProtection();

      // then
      expect(hasNoAnonymizationError()).toBe(false);
      expect(timetableHearingStatementsService.checkDataProtection).toHaveBeenCalledTimes(1);
    });

    it('should cancel', () => {
      // when
      component.closeDialog();

      // then
      expect(dialogRef.close).toHaveBeenCalledExactlyOnceWith(false);
    });

    it('should reset text on radio group set to false', () => {
      // when
      expect(component.statementForm.anonymousStatement().value()).toBe('Canton change statement.');
      component.statementForm.hasStatementPersonalInformation().value.set(true);

      component.statementForm.anonymousStatement().value.set('Anonymized thingi');
      component.statementForm.hasStatementPersonalInformation().value.set(false);
      component.statementPersonalInformationChanged(false);

      // then
      expect(component.statementForm.anonymousStatement().value()).toBe('Canton change statement.');
    });

    it('should show the missing anonymization when switching back to yes without editing the text', async () => {
      // when
      selectPersonalInformation('yes');
      await fixture.whenStable();
      selectPersonalInformation('no');
      await fixture.whenStable();
      expect(renderedErrors()).not.toContain('NO_ANONYMIZATION_DETECTED');

      selectPersonalInformation('yes');
      await fixture.whenStable();

      // then
      expect(renderedErrors()).toContain('NO_ANONYMIZATION_DETECTED');
    });
  });

  describe('with documents', () => {
    beforeEach(() => {
      setupTestBed(statementWithTwoDocuments);
    });

    it('should complete text and document protection', () => {
      //given
      expect(component.hasDocuments).toBe(true);

      // step 1
      expect(component.stepper().selectedIndex).toBe(0);

      component.completeTextDataProtection();
      expect(component.stepper().selectedIndex).toBe(0);

      component.statementForm.hasStatementPersonalInformation().value.set(false);
      fixture.detectChanges();
      component.completeTextDataProtection();

      expect(timetableHearingStatementsService.checkDataProtection).toHaveBeenCalledTimes(0);

      // step 2
      expect(component.stepper().selectedIndex).toBe(1);

      component.documentsForm.documents[0].hasDocumentPersonalInformation().value.set(false);
      component.documentsForm.documents[1].hasDocumentPersonalInformation().value.set(true);

      component.completeFileDataProtection();

      expect(timetableHearingStatementsService.checkDataProtection).toHaveBeenCalledExactlyOnceWith({
        id: 1,
        statementAnonymous: true,
        anonymousStatement: undefined,
        documents: [
          { id: 1, fileName: '', fileSize: 0, anonymous: true },
          { id: 2, fileName: '', fileSize: 0, anonymous: false },
        ],
      });
    });

    it('should cancel', () => {
      // when
      component.closeDialog();

      // then
      expect(dialogRef.close).toHaveBeenCalledExactlyOnceWith(false);
    });
  });

  function selectPersonalInformation(answer: 'yes' | 'no') {
    const radioButton = fixture.nativeElement.querySelector(`[data-cy=statement-personal-information-${answer}] input`);
    (radioButton as HTMLInputElement).click();
  }

  function renderedErrors(): string {
    return fixture.nativeElement.querySelector('atlas-comment atlas-field-error')?.textContent ?? '';
  }

  function hasNoAnonymizationError() {
    return component.statementForm
      .anonymousStatement()
      .errors()
      .some((error) => error.kind === 'NO_ANONYMIZATION_DETECTED');
  }
});
