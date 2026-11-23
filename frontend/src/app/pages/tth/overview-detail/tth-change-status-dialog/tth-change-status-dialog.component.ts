import { Component, inject, signal } from '@angular/core';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { form } from '@angular/forms/signals';
import { StatusChangeData } from './model/status-change-data';
import { NotificationService } from '../../../../core/notification/notification.service';
import { TimetableHearingStatementInternalService } from '../../../../api/service/tth/timetable-hearing-statement-internal.service';
import { BaseChangeDialogComponent } from '../base-change-dialog/base-change-dialog.component';
import { FormValidators } from '../../../../core/validation/form-validators.service';

export const INTERNAL_COMMENT_MAX_LENGTH = 5000;

@Component({
  selector: 'atlas-tth-change-status-dialog',
  templateUrl: './tth-change-status-dialog.component.html',
  imports: [BaseChangeDialogComponent],
})
export class TthChangeStatusDialogComponent {
  public readonly dialogRef = inject(MatDialogRef<TthChangeStatusDialogComponent, boolean>);
  private readonly data: StatusChangeData = inject(MAT_DIALOG_DATA);
  private readonly notificationService = inject(NotificationService);
  private readonly timetableHearingStatementsService = inject(TimetableHearingStatementInternalService);
  private readonly formValidators = inject(FormValidators);

  protected readonly maxChars = String(INTERNAL_COMMENT_MAX_LENGTH);
  readonly formModel = signal({ internalComment: this.data.internalComment ?? '' });
  readonly changeStatusForm = form(this.formModel, (schemaPath) => {
    this.formValidators.maxLength(schemaPath.internalComment, INTERNAL_COMMENT_MAX_LENGTH);
  });

  onClick(): void {
    this.changeStatusForm().markAsTouched();
    if (this.changeStatusForm().invalid()) {
      return;
    }
    this.timetableHearingStatementsService
      .updateHearingStatementStatus({
        ids: this.data.tths.map((value) => Number(value.id)),
        internalComment: this.formModel().internalComment || undefined,
        statementStatus: this.data.statementStatus,
      })
      .subscribe(() => {
        this.notificationService.success('TTH.NOTIFICATION.STATUS_CHANGE.SUCCESS');
        this.dialogRef.close(true);
      });
  }
}
