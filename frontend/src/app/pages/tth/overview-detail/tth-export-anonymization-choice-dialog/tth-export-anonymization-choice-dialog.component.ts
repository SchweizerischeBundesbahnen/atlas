import { Component, inject, signal } from '@angular/core';
import { DialogCloseComponent } from '../../../../core/components/dialog/close/dialog-close.component';
import { MatDialogRef } from '@angular/material/dialog';
import { TranslatePipe } from '@ngx-translate/core';
import { MatRadioButton, MatRadioGroup } from '@angular/material/radio';
import { DialogContentComponent } from '../../../../core/components/dialog/content/dialog-content.component';
import { DialogFooterComponent } from '../../../../core/components/dialog/footer/dialog-footer.component';
import { form, FormField } from '@angular/forms/signals';

@Component({
  selector: 'atlas-tth-export-anonymization-choice-dialog',
  templateUrl: './tth-export-anonymization-choice-dialog.component.html',
  imports: [
    DialogCloseComponent,
    TranslatePipe,
    MatRadioButton,
    MatRadioGroup,
    DialogContentComponent,
    DialogFooterComponent,
    FormField,
  ],
})
export class TthExportAnonymizationChoiceDialogComponent {
  private readonly dialogRef = inject(MatDialogRef<TthExportAnonymizationChoiceDialogComponent>);

  readonly isAnonymizedExport = signal(true);
  readonly exportForm = form(this.isAnonymizedExport);

  close(): void {
    this.dialogRef.close(null);
  }

  confirm(): void {
    this.dialogRef.close({ isAnonymized: this.isAnonymizedExport() });
  }
}
