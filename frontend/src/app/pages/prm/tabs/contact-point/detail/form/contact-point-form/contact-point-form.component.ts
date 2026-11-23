import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { ControlContainer, FormGroup, NgForm, ReactiveFormsModule } from '@angular/forms';
import { ContactPointFormGroup } from '../contact-point-form-group';
import { ContactPointType, StandardAttributeType } from '../../../../../../../api';
import { SelectComponent } from '../../../../../../../core/form-components/select/select.component';
import { TextFieldComponent } from '../../../../../../../core/form-components/text-field/text-field.component';
import { DateRangeComponent } from '../../../../../../../core/form-components/date-range/date-range.component';
import { CommentComponent } from '../../../../../../../core/form-components/comment/comment.component';
import { TranslatePipe } from '@ngx-translate/core';
import { identity } from 'rxjs';

@Component({
  selector: 'atlas-contact-point-form',
  templateUrl: './contact-point-form.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  viewProviders: [{ provide: ControlContainer, useExisting: NgForm }],
  imports: [
    SelectComponent,
    ReactiveFormsModule,
    TextFieldComponent,
    DateRangeComponent,
    CommentComponent,
    TranslatePipe,
  ],
})
export class ContactPointFormComponent {
  protected readonly identity = identity;

  readonly form = input.required<FormGroup<ContactPointFormGroup>>();
  readonly isNew = input(false);

  standardAttributeType = Object.values(StandardAttributeType);
  types = Object.values(ContactPointType);
}
