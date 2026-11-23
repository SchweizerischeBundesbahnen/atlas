import {
  Component,
  computed,
  contentChild,
  effect,
  input,
  OnChanges,
  OnInit,
  output,
  SimpleChanges,
  TemplateRef,
  untracked,
  viewChild,
} from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { MatOptgroup, MatOption } from '@angular/material/core';
import { NgTemplateOutlet } from '@angular/common';
import { AtlasLabelFieldComponent } from '@atlas/form';
import { AtlasSpacerComponent } from '../../components/spacer/atlas-spacer.component';
import { MatSelect, MatSelectChange } from '@angular/material/select';
import { AtlasFieldErrorComponent } from '../atlas-field-error/atlas-field-error.component';
import { TranslatePipe } from '@ngx-translate/core';

export interface SelectOptionGroup<TYPE, VALUE = TYPE, GROUP_KEY extends string = string> {
  groupValueExtractorProperty: GROUP_KEY;
  options: Record<GROUP_KEY, TYPE[]>[];
  valueExtractor: (option: TYPE) => VALUE;
}

type SelectValue<VALUE> = VALUE | VALUE[] | null | undefined;

@Component({
  selector: 'atlas-select',
  templateUrl: './select.component.html',
  styleUrls: ['./select.component.scss'],
  imports: [
    ReactiveFormsModule,
    AtlasLabelFieldComponent,
    AtlasSpacerComponent,
    MatSelect,
    MatOption,
    NgTemplateOutlet,
    MatOptgroup,
    AtlasFieldErrorComponent,
    TranslatePipe,
  ],
  providers: [TranslatePipe],
})
export class SelectComponent<TYPE, VALUE = TYPE, GROUP_KEY extends string = string> implements OnInit, OnChanges {
  readonly label = input<string>();
  readonly infoIconTitle = input<string>();
  readonly placeHolderLabel = input('FORM.DROPDOWN_PLACEHOLDER');

  readonly optionTranslateLabelPrefix = input<string>();

  readonly valueExtractor = input.required<(option: TYPE) => VALUE>();
  readonly displayExtractor = input<(option: TYPE) => string>((option) => String(option ?? ''));

  readonly additionalLabelspace = input(30);
  readonly isSelectAllEnabled = input(false);
  readonly required = input(false);

  readonly selectAll = input('TTH.ALL_COUNTRIES');

  /** Applies only when the select uses its internal standalone control. */
  readonly disabled = input(false);

  readonly multiple = input(false);

  readonly dataCy = input<string>();

  readonly control = input<FormControl<SelectValue<VALUE>>>();
  private readonly standaloneControl = new FormControl<SelectValue<VALUE>>(null);

  readonly controlName = input<string | null>(null);
  readonly formGroup = input<FormGroup>();

  readonly options = input<TYPE[]>([]);
  readonly optionsGroup = input<SelectOptionGroup<TYPE, VALUE, GROUP_KEY>>();
  readonly value = input<SelectValue<VALUE>>();

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  readonly matOptionPrefix = contentChild<TemplateRef<any>>('matOptionPrefix');
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  readonly matOptionGroupPrefix = contentChild<TemplateRef<any>>('matOptionGroupPrefix');

  readonly selectChanged = output<{ value: VALUE[] }>();

  private readonly allSelected = viewChild<MatOption>('allSelected');

  private readonly select = viewChild(MatSelect);

  protected readonly formControl = computed(() => {
    const control = this.control();
    if (control) {
      return control;
    }

    const formGroup = this.formGroup();
    const controlName = this.controlName();
    if (formGroup && controlName) {
      const formControl = formGroup.get(controlName);
      if (!(formControl instanceof FormControl)) {
        throw new Error(`Select control '${controlName}' is not defined as a FormControl`);
      }
      return formControl;
    }

    return this.standaloneControl;
  });

  constructor() {
    effect(() => {
      const disabled = this.disabled();
      if (this.control() || (this.formGroup() && this.controlName())) {
        return;
      }
      const control = this.standaloneControl;
      untracked(() => (disabled ? control.disable() : control.enable()));
    });
  }

  ngOnInit(): void {
    const optionsGroup = this.optionsGroup();
    if (optionsGroup && optionsGroup.options.length > 0 && this.options().length > 0) {
      throw new Error('You cannot select both options!!!');
    }
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes.value) {
      this.formControl().setValue(this.value());
    }
  }

  getAsObject<OPTION>(option: OPTION): { option: OPTION } {
    return {
      option: option,
    };
  }

  getFormControlName(): FormControl<SelectValue<VALUE>> {
    return this.formControl();
  }

  toggleAllSelection(): void {
    const allSelected = this.allSelected();
    if (allSelected?.selected) {
      const values = this.options().map((option) => this.valueExtractor()(option));
      this.formControl().setValue(values);
      this.selectChanged.emit({ value: values });
      allSelected.select(false);
    } else {
      this.formControl().setValue([]);
      this.selectChanged.emit({ value: [] });
    }
  }

  updateSelectAllCheckbox(): void {
    const allSelected = this.allSelected();
    const select = this.select();
    if (!allSelected || !select) {
      return;
    }

    const options = select.options.filter((option) => option !== allSelected);
    if (options.every((option) => option.selected)) {
      allSelected.select(false);
    } else {
      allSelected.deselect(false);
    }
  }
  protected onMatSelectionChange(event: MatSelectChange) {
    this.selectChanged.emit({ value: Array.isArray(event.value) ? event.value : [event.value] });
  }
}
