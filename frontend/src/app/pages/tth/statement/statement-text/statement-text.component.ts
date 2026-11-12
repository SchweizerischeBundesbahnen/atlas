import { Component, computed, input, linkedSignal } from '@angular/core';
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
export class StatementTextComponent {
  readonly form = input.required<FormGroup<StatementDetailFormGroup>>();
  readonly isNew = input.required<boolean>();

  // Snapshot per form instance on purpose: the parent passes a fresh FormGroup on every (re)load,
  // and typing into the anonymous text must not toggle the display.
  readonly hasAnonymousText = computed(() => !!this.form().controls.anonymousStatement.value);
  readonly showOriginalText = linkedSignal(() => !this.hasAnonymousText());

  toggleOriginalText() {
    this.showOriginalText.update((shown) => !shown);
  }
}
