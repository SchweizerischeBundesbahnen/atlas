import { Component, contentChild, input, output, TemplateRef, viewChild } from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import { MatSelect, MatSelectChange } from '@angular/material/select';
import { MatOptgroup, MatOption } from '@angular/material/core';
import { TranslatePipe } from '@ngx-translate/core';
import { Field } from '@angular/forms/signals';
import { AtlasLabelFieldComponent } from '../atlas-label-field/atlas-label-field.component';
import { AtlasFieldErrorComponent } from '../atlas-field-error/atlas-field-error.component';

/* eslint-disable  @typescript-eslint/no-explicit-any */
export interface SelectOptionGroup {
  groupValueExtractorProperty: string;
  options: any[];
  valueExtractor: (arg0: any) => any;
}

type SelectFieldType<TYPE> = TYPE | TYPE[] | null;

/* The difference from this atlas-select component to the other from
the core folder is that this one is using signals instead of reactive forms. */
@Component({
  selector: 'atlas-select',
  templateUrl: './atlas-select.component.html',
  styleUrl: './atlas-select.component.scss',
  imports: [
    NgTemplateOutlet,
    MatSelect,
    MatOption,
    MatOptgroup,
    AtlasLabelFieldComponent,
    AtlasFieldErrorComponent,
    TranslatePipe,
  ],
  providers: [TranslatePipe],
})
/**
 * TYPE is the option type, VALUE the value stored in the field (derived from an option via valueExtractor).
 */
export class AtlasSelectComponent<TYPE, VALUE = TYPE> {
  readonly label = input<string>();
  readonly infoIconTitle = input<string>();
  readonly required = input(false);

  readonly placeHolderLabel = input('FORM.DROPDOWN_PLACEHOLDER');
  readonly optionTranslateLabelPrefix = input<string>();
  readonly multiple = input(false);
  readonly dataCy = input<string>();
  readonly isOptional = input(false);

  readonly options = input<TYPE[]>([]);
  readonly optionsGroup = input<SelectOptionGroup>({
    options: [],
    valueExtractor: (option) => option,
    groupValueExtractorProperty: '',
  });
  readonly valueExtractor = input<(option: TYPE) => VALUE>((option) => option as unknown as VALUE);
  readonly displayExtractor = input<(option: TYPE) => any>((option) => option);

  readonly isSelectAllEnabled = input(false);
  readonly selectAll = input('TTH.ALL_COUNTRIES');

  readonly field = input.required<Field<SelectFieldType<VALUE>>>();

  readonly matOptionPrefix = contentChild<TemplateRef<any>>('matOptionPrefix');
  readonly matOptionGroupPrefix = contentChild<TemplateRef<any>>('matOptionGroupPrefix');

  private readonly allSelected = viewChild<MatOption>('allSelected');

  readonly selectChanged = output<{ value: VALUE[] }>();

  private isAllSelected = false;

  protected getAsObject(option: TYPE): object {
    return { option: option };
  }

  protected onMatSelectionChange(event: MatSelectChange): void {
    this.updateField(event.value);
    this.selectChanged.emit({ value: this.toArray(event.value) });
  }

  protected toggleAllSelection(): void {
    const allSelected = this.allSelected();
    if (allSelected?.selected) {
      const values = this.options().map(this.valueExtractor());
      this.updateField(values);
      this.selectChanged.emit({ value: values });
      allSelected.select();
      this.isAllSelected = true;
    } else {
      this.updateField([]);
      this.selectChanged.emit({ value: [] });
      this.isAllSelected = false;
    }
  }

  protected deselectAllCheckboxUnlessAllSelected(): void {
    if (!this.isAllSelected) {
      return;
    }
    const allSelected = this.allSelected();
    if (allSelected?.selected) {
      allSelected.deselect();
    }
    const value = this.field()().value();
    if (Array.isArray(value) && value.length === this.options().length) {
      allSelected?.select();
    }
  }

  private updateField(value: SelectFieldType<VALUE>): void {
    const fieldState = this.field()();
    fieldState.value.set(value);
    fieldState.markAsDirty();
    fieldState.markAsTouched();
  }

  private toArray(value: SelectFieldType<VALUE>): VALUE[] {
    if (Array.isArray(value)) {
      return value;
    }
    return value == null ? [] : [value];
  }
}
