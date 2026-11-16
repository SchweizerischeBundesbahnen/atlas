import { Component, computed, inject, input } from '@angular/core';
import { FieldTree, SchemaFn } from '@angular/forms/signals';
import { AtlasTextFieldComponent, AtlasTextListComponent } from '@atlas/form';
import { TranslatePipe } from '@ngx-translate/core';
import { StatementDetailFormModel, STATEMENT_SENDER_MAX_LENGTH } from '../statement-detail/statement-detail-form';
import { AtlasClipboardComponent } from '../../../../core/form-components/atlas-clipboard/atlas-clipboard.component';
import { TimetableHearingStatementV2 } from '../../../../api';
import { AtlasSpacerComponent } from '../../../../core/components/spacer/atlas-spacer.component';
import { FormValidators } from '../../../../core/validation/form-validators.service';

@Component({
  selector: 'atlas-statement-personal-information',
  imports: [AtlasTextFieldComponent, TranslatePipe, AtlasClipboardComponent, AtlasTextListComponent, AtlasSpacerComponent],
  templateUrl: './statement-personal-information.component.html',
})
export class StatementPersonalInformationComponent {
  private readonly formValidators = inject(FormValidators);

  readonly statementForm = input.required<FieldTree<StatementDetailFormModel>>();
  readonly statement = input<TimetableHearingStatementV2>();

  readonly editMode = computed(() => !this.statementForm().statementSender.emails().disabled());
  readonly emailSchema: SchemaFn<string> = (path) => {
    this.formValidators.atlasEmailAddress(path);
    this.formValidators.maxLength(path, STATEMENT_SENDER_MAX_LENGTH);
  };

  readonly emails = computed(() => Array.from(this.statement()?.statementSender?.emails ?? []).join('\n'));
}
