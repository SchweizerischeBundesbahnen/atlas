import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { ControlContainer, FormGroup, NgForm, ReactiveFormsModule } from '@angular/forms';
import { CompleteReferencePointFormGroup } from '../reference-point-form-group';
import { ReferencePointAttributeType } from '../../../../../../../api';
import { TextFieldComponent } from '../../../../../../../core/form-components/text-field/text-field.component';
import { DateRangeComponent } from '../../../../../../../core/form-components/date-range/date-range.component';
import { SelectComponent } from '../../../../../../../core/form-components/select/select.component';
import { MatCheckbox } from '@angular/material/checkbox';
import { AtlasInfoIconComponent } from '@atlas/form';
import { AtlasFieldErrorComponent } from '../../../../../../../core/form-components/atlas-field-error/atlas-field-error.component';
import { CommentComponent } from '../../../../../../../core/form-components/comment/comment.component';
import { TranslatePipe } from '@ngx-translate/core';
import { identity } from 'rxjs';

@Component({
  selector: 'atlas-reference-point-complete-form',
  templateUrl: './reference-point-complete-form.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  viewProviders: [{ provide: ControlContainer, useExisting: NgForm }],
  imports: [
    TextFieldComponent,
    ReactiveFormsModule,
    DateRangeComponent,
    SelectComponent,
    MatCheckbox,
    AtlasInfoIconComponent,
    AtlasFieldErrorComponent,
    CommentComponent,
    TranslatePipe,
  ],
  providers: [TranslatePipe],
})
export class ReferencePointCompleteFormComponent {
  protected readonly identity = identity;

  readonly form = input.required<FormGroup<CompleteReferencePointFormGroup>>();
  readonly isNew = input(false);

  referencePointTypes = Object.values(ReferencePointAttributeType);
}
