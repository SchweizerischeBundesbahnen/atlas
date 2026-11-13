import { Component, computed, input } from '@angular/core';
import { MatDatepicker, MatDatepickerInput } from '@angular/material/datepicker';
import { Field, FormField } from '@angular/forms/signals';
import { AtlasLabelFieldComponent } from '../atlas-label-field/atlas-label-field.component';
import { AtlasDateIconComponent } from '../atlas-date-icon/atlas-date-icon.component';
import { AtlasFieldErrorComponent } from '../atlas-field-error/atlas-field-error.component';
import { FieldExample } from '../atlas-text-field/field-example';
import { MAX_DATE, MIN_DATE } from '../date/date-limits';

/**
 * Single date input for signal forms. The date type D follows the application's DateAdapter (e.g. Moment).
 * Examples are hidden when the field is readonly.
 */
@Component({
  selector: 'atlas-date',
  templateUrl: './atlas-date.component.html',
  styleUrl: '../atlas-text-field/atlas-text-field.component.scss',
  imports: [
    AtlasLabelFieldComponent,
    AtlasDateIconComponent,
    AtlasFieldErrorComponent,
    MatDatepicker,
    MatDatepickerInput,
    FormField,
  ],
})
export class AtlasDateComponent<D> {
  readonly field = input.required<Field<D | null>>();
  readonly fieldName = input.required<string>();

  readonly label = input('COMMON.VALID_FROM');
  readonly labelExample = input('');
  readonly setDateExamples = input(false);
  readonly infoIconTitle = input('');
  readonly required = input(false);
  readonly minDate = input<D | Date>(MIN_DATE);
  readonly maxDate = input<D | Date>(MAX_DATE);

  readonly EXAMPLE_DATE = '21.01.2021';

  readonly fieldExamples = computed<FieldExample[]>(() =>
    this.field()().readonly()
      ? []
      : [
          { label: 'FORM.FOR_EXAMPLE', translate: true },
          { label: ' ', translate: false },
          { label: this.setDateExamples() ? this.labelExample() : this.EXAMPLE_DATE, translate: true },
        ]
  );
}
