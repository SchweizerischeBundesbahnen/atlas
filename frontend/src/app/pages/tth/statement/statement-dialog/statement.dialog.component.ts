import { Component, inject } from '@angular/core';
import { MAT_DIALOG_DATA, MatDialogActions, MatDialogRef } from '@angular/material/dialog';
import { FieldTree } from '@angular/forms/signals';
import { AtlasCommentComponent } from '@atlas/form';
import { TimetableHearingStatementV2 } from '../../../../api';
import { NotificationService } from '../../../../core/notification/notification.service';
import { StatementDetailFormModel } from '../statement-detail/statement-detail-form';
import { TimetableHearingStatementInternalService } from '../../../../api/service/tth/timetable-hearing-statement-internal.service';
import { AtlasButtonComponent } from '../../../../core/components/button/atlas-button.component';
import { TranslatePipe } from '@ngx-translate/core';

export interface StatementDialogData {
  statementForm: FieldTree<StatementDetailFormModel>;
  toApiModel: () => TimetableHearingStatementV2;
}

@Component({
  selector: 'atlas-dialog',
  templateUrl: './statement.dialog.component.html',
  imports: [AtlasCommentComponent, MatDialogActions, AtlasButtonComponent, TranslatePipe],
  providers: [TranslatePipe],
})
export class StatementDialogComponent {
  protected readonly data: StatementDialogData = inject(MAT_DIALOG_DATA);
  private readonly dialogRef = inject(MatDialogRef<StatementDialogComponent, boolean>);
  private readonly timetableHearingStatementsService = inject(TimetableHearingStatementInternalService);
  private readonly notificationService = inject(NotificationService);

  changeCantonAndAddComment() {
    this.data.statementForm().markAsTouched();
    if (this.data.statementForm().valid()) {
      const hearingStatement = this.data.toApiModel();
      this.updateStatement(hearingStatement.id!, hearingStatement);
      this.dialogRef.close(true);
    }
  }

  private updateStatement(id: number, statement: TimetableHearingStatementV2) {
    // Not bound to the dialog lifetime: the dialog closes before the request completes
    this.timetableHearingStatementsService.updateHearingStatement(id, statement).subscribe(() => {
      this.notificationService.success('TTH.STATEMENT.NOTIFICATION.EDIT_SUCCESS');
    });
  }

  goBackToStatementDetailEditMode() {
    this.dialogRef.close(false);
  }
}
