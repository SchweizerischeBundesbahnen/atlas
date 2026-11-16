import { Component, computed, input, linkedSignal } from '@angular/core';
import { FieldTree } from '@angular/forms/signals';
import { AtlasButtonComponent } from '../../../../core/components/button/atlas-button.component';
import { AtlasCommentComponent, AtlasLabelFieldComponent } from '@atlas/form';
import { TranslatePipe } from '@ngx-translate/core';
import { StatementDetailFormModel } from '../statement-detail/statement-detail-form';
import { AtlasSpacerComponent } from '../../../../core/components/spacer/atlas-spacer.component';
import { TimetableHearingStatementV2 } from '../../../../api';

@Component({
  selector: 'atlas-statement-text',
  imports: [AtlasButtonComponent, AtlasLabelFieldComponent, AtlasCommentComponent, TranslatePipe, AtlasSpacerComponent],
  templateUrl: './statement-text.component.html',
  providers: [TranslatePipe],
})
export class StatementTextComponent {
  readonly statementForm = input.required<FieldTree<StatementDetailFormModel>>();
  readonly statement = input<TimetableHearingStatementV2>();
  readonly isNew = input.required<boolean>();

  // Derived from the loaded statement on purpose: typing into the anonymous text must not toggle the display
  readonly hasAnonymousText = computed(() => !!this.statement()?.anonymousStatement);
  readonly showOriginalText = linkedSignal(() => !this.hasAnonymousText());

  toggleOriginalText() {
    this.showOriginalText.update((shown) => !shown);
  }
}
