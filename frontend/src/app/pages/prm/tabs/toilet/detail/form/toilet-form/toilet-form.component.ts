import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { FormGroup, ReactiveFormsModule } from '@angular/forms';
import { StandardAttributeType } from '../../../../../../../api';
import { ToiletFormGroup } from '../toilet-form-group';
import { TextFieldComponent } from '../../../../../../../core/form-components/text-field/text-field.component';
import { SelectComponent } from '../../../../../../../core/form-components/select/select.component';
import { TranslatePipe } from '@ngx-translate/core';
import { CommentComponent } from '../../../../../../../core/form-components/comment/comment.component';
import { DateRangeComponent } from '../../../../../../../core/form-components/date-range/date-range.component';
import { identity } from 'rxjs';

@Component({
  selector: 'atlas-toilet-form',
  templateUrl: './toilet-form.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [
    TextFieldComponent,
    ReactiveFormsModule,
    SelectComponent,
    TranslatePipe,
    CommentComponent,
    DateRangeComponent,
  ],
  providers: [TranslatePipe],
})
export class ToiletFormComponent {
  protected readonly identity = identity;

  readonly form = input.required<FormGroup<ToiletFormGroup>>();

  standardAttributeTypes = Object.values(StandardAttributeType);
}
