import { Component, inject, input, output } from '@angular/core';
import { MAT_DIALOG_DATA, MatDialogActions, MatDialogClose, MatDialogRef } from '@angular/material/dialog';
import { Field } from '@angular/forms/signals';
import { StatusChangeData } from '../tth-change-status-dialog/model/status-change-data';
import { DialogService } from '../../../../core/components/dialog/dialog.service';
import { TranslatePipe } from '@ngx-translate/core';
import { AtlasCommentComponent } from '@atlas/form';

@Component({
  selector: 'atlas-base-change-dialog',
  templateUrl: './base-change-dialog.component.html',
  styleUrls: ['./base-change-dialog.component.scss'],
  imports: [MatDialogClose, AtlasCommentComponent, MatDialogActions, TranslatePipe],
  providers: [TranslatePipe],
})
export class BaseChangeDialogComponent {
  readonly commentField = input.required<Field<string>>();
  readonly fieldName = input.required<string>();
  readonly maxChars = input.required<string>();
  readonly dirty = input.required<boolean>();
  readonly changeEvent = output();

  readonly dialogRef = input.required<MatDialogRef<BaseChangeDialogComponent, boolean>>();
  public data: StatusChangeData = inject(MAT_DIALOG_DATA);
  private readonly dialogService = inject(DialogService);

  closeDialog() {
    if (this.dirty()) {
      this.dialogService.confirmLeave().subscribe((confirm) => {
        if (confirm) {
          this.dialogRef().close(false);
        }
      });
    } else {
      this.dialogRef().close(false);
    }
  }
}
