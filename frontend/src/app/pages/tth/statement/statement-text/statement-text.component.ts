import { Component, input, OnInit, signal } from '@angular/core';
import { AtlasButtonComponent } from '../../../../core/components/button/atlas-button.component';
import { AtlasLabelFieldComponent } from '@atlas/form';
import { CommentComponent } from '../../../../core/form-components/comment/comment.component';
import { FormGroup, ReactiveFormsModule } from '@angular/forms';
import { TranslatePipe } from '@ngx-translate/core';
import { StatementDetailFormGroup } from '../statement-detail/statement-detail-form-group';
import { AtlasSpacerComponent } from '../../../../core/components/spacer/atlas-spacer.component';

@Component({
  selector: 'atlas-statement-text',
  imports: [
    AtlasButtonComponent,
    AtlasLabelFieldComponent,
    CommentComponent,
    ReactiveFormsModule,
    TranslatePipe,
    AtlasSpacerComponent,
  ],
  templateUrl: './statement-text.component.html',
  providers: [TranslatePipe],
})
export class StatementTextComponent implements OnInit {
  readonly form = input.required<FormGroup<StatementDetailFormGroup>>();
  readonly isNew = input.required<boolean>();

  readonly showOriginalText = signal(false);
  readonly hasAnonymousText = signal(false);

  ngOnInit(): void {
    this.initForm(this.form());
  }

  resetForm(formGroup: FormGroup<StatementDetailFormGroup>) {
    this.initForm(formGroup);
  }

  initForm(formGroup: FormGroup<StatementDetailFormGroup>) {
    this.hasAnonymousText.set(!!formGroup.controls.anonymousStatement.value);
    this.showOriginalText.set(!formGroup.controls.anonymousStatement.value);
  }

  toggleOriginalText() {
    this.showOriginalText.update((shown) => !shown);
  }
}
