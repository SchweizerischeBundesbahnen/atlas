import { Component, computed, inject, signal, viewChild } from '@angular/core';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { TranslatePipe, TranslateService } from '@ngx-translate/core';
import { applyEach, form, FormField, readonly, validate } from '@angular/forms/signals';
import { AtlasCommentComponent, AtlasFieldErrorComponent } from '@atlas/form';
import { DialogCloseComponent } from '../../../../../../core/components/dialog/close/dialog-close.component';
import { DialogContentComponent } from '../../../../../../core/components/dialog/content/dialog-content.component';
import { MatStep, MatStepper, MatStepperIcon } from '@angular/material/stepper';
import { TimetableHearingStatementV2 } from '../../../../../../api';
import { MatRadioButton, MatRadioGroup } from '@angular/material/radio';
import { AtlasButtonComponent } from '../../../../../../core/components/button/atlas-button.component';
import { NgTemplateOutlet } from '@angular/common';
import { FileComponent } from '../../../../../../core/components/file-upload/file/file.component';
import { FileDownloadService } from '../../../../../../core/components/file-upload/file/file-download.service';
import { TimetableHearingStatementInternalService } from '../../../../../../api/service/tth/timetable-hearing-statement-internal.service';
import { NotificationService } from '../../../../../../core/notification/notification.service';
import { FormValidators } from '../../../../../../core/validation/form-validators.service';
import { TimetableHearingStatementDataProtection } from '../../../../../../api/model/timetableHearingStatementDataProtection';

export interface StatementDataProtectionModel {
  anonymousStatement: string;
  hasStatementPersonalInformation: boolean | null;
}

export interface DocumentsDataProtectionModel {
  documents: {
    id: number | undefined;
    hasDocumentPersonalInformation: boolean | null;
  }[];
}

const STATEMENT_MAX_LENGTH = 5000;

@Component({
  selector: 'atlas-statement-data-protection-check-dialog',
  templateUrl: './statement-data-protection-check.dialog.component.html',
  styleUrls: ['statement-data-protection-check.dialog.component.scss'],
  imports: [
    AtlasCommentComponent,
    AtlasFieldErrorComponent,
    FormField,
    TranslatePipe,
    DialogCloseComponent,
    DialogContentComponent,
    MatStep,
    MatStepper,
    MatStepperIcon,
    MatRadioButton,
    MatRadioGroup,
    AtlasButtonComponent,
    FileComponent,
    NgTemplateOutlet,
  ],
})
export class StatementDataProtectionCheckDialogComponent {
  readonly statement = inject<TimetableHearingStatementV2>(MAT_DIALOG_DATA);

  private readonly dialogRef = inject(MatDialogRef<StatementDataProtectionCheckDialogComponent, boolean>);
  private readonly timetableHearingStatementsService = inject(TimetableHearingStatementInternalService);
  private readonly notificationService = inject(NotificationService);
  private readonly formValidators = inject(FormValidators);
  private readonly translateService = inject(TranslateService);

  readonly stepper = viewChild.required<MatStepper>('stepper');

  readonly hasDocuments = (this.statement.documents?.length ?? 0) > 0;

  private readonly initialAnonymousStatement = this.statement.anonymousStatement || this.statement.statement;

  readonly statementModel = signal<StatementDataProtectionModel>({
    anonymousStatement: this.initialAnonymousStatement,
    hasStatementPersonalInformation:
      this.statement.statementAnonymous !== null ? !this.statement.statementAnonymous : null,
  });
  readonly statementForm = form(this.statementModel, (schemaPath) => {
    this.formValidators.requiredBoolean(schemaPath.hasStatementPersonalInformation);
    this.formValidators.maxLength(schemaPath.anonymousStatement, STATEMENT_MAX_LENGTH);
    readonly(schemaPath.anonymousStatement, ({ valueOf }) => !valueOf(schemaPath.hasStatementPersonalInformation));
    validate(schemaPath.anonymousStatement, ({ value, valueOf }) =>
      valueOf(schemaPath.hasStatementPersonalInformation) && value() === this.statement.statement
        ? {
            kind: 'NO_ANONYMIZATION_DETECTED',
            message: this.translateService.instant('VALIDATION.NO_ANONYMIZATION_DETECTED'),
          }
        : null
    );
  });
  readonly statementValid = computed(() => this.statementForm().valid());

  readonly documentsModel = signal<DocumentsDataProtectionModel>({
    documents:
      this.statement.documents?.map((document) => ({
        id: document.id,
        hasDocumentPersonalInformation: document.anonymous !== null ? !document.anonymous : null,
      })) ?? [],
  });
  readonly documentsForm = form(this.documentsModel, (schemaPath) => {
    applyEach(schemaPath.documents, (document) => {
      this.formValidators.requiredBoolean(document.hasDocumentPersonalInformation);
    });
  });

  completeTextDataProtection() {
    this.statementForm().markAsTouched();
    if (this.statementForm().invalid()) {
      return;
    }
    if (this.hasDocuments) {
      this.stepper().next();
    } else {
      this.completeDataProtection();
    }
  }

  completeFileDataProtection() {
    this.documentsForm().markAsTouched();
    if (this.documentsForm().invalid()) {
      return;
    }
    this.completeDataProtection();
  }

  private completeDataProtection() {
    this.timetableHearingStatementsService.checkDataProtection(this.toModel()).subscribe(() => {
      this.notificationService.success('TTH.STATEMENT.DATA_PROTECTION_CHECK_SUCCESS');
      this.dialogRef.close(true);
    });
  }

  private toModel(): TimetableHearingStatementDataProtection {
    const { anonymousStatement, hasStatementPersonalInformation } = this.statementModel();
    return {
      id: this.statement.id!,
      statementAnonymous: !hasStatementPersonalInformation,
      anonymousStatement: hasStatementPersonalInformation ? anonymousStatement : undefined,
      documents: this.documentsModel().documents.map((document) => ({
        id: document.id!,
        fileName: '',
        fileSize: 0,
        anonymous: !document.hasDocumentPersonalInformation,
      })),
    };
  }

  closeDialog() {
    this.dialogRef.close(false);
  }

  downloadFile(fileName: string) {
    this.timetableHearingStatementsService
      .getStatementDocument(this.statement.id!, fileName)
      .subscribe((response) => FileDownloadService.downloadFile(fileName, response));
  }

  statementPersonalInformationChanged(newValue: boolean) {
    if (!newValue) {
      this.statementForm.anonymousStatement().value.set(this.initialAnonymousStatement);
    } else {
      // Errors only show on touched fields; answering "yes" must reveal an unchanged (not anonymized) text right away
      this.statementForm.anonymousStatement().markAsTouched();
    }
  }
}
