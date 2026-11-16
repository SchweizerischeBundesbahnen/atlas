import {
  ChangeDetectionStrategy,
  Component,
  computed,
  ContentChild,
  effect,
  input,
  OnChanges,
  OnInit,
  output,
  SimpleChanges,
  TemplateRef,
  ViewChild,
} from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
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
  changeDetection: ChangeDetectionStrategy.Eager,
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

  readonly disabled = input(false);

  readonly multiple = input(false);

  readonly dataCy = input<string>();

  readonly control = input<FormControl<SelectValue<VALUE>>>();
  private readonly standaloneControl = new FormControl<SelectValue<VALUE>>(null);

  protected readonly formControl = computed(() => this.control() ?? this.standaloneControl);

  readonly options = input<TYPE[]>([]);
  readonly optionsGroup = input<SelectOptionGroup<TYPE, VALUE, GROUP_KEY>>();
  readonly value = input<SelectValue<VALUE>>();

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  @ContentChild('matOptionPrefix') matOptionPrefix!: TemplateRef<any>;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  @ContentChild('matOptionGroupPrefix') matOptionGroupPrefix!: TemplateRef<any>;

  readonly selectChanged = output<{ value: VALUE[] }>();

  @ViewChild('allSelected')
  private readonly allSelected!: MatOption;

  @ViewChild(MatSelect)
  private readonly select!: MatSelect;

  constructor() {
    effect(() => {
      const control = this.formControl();
      const disabled = this.disabled();
      if (control === this.standaloneControl && control.disabled !== disabled) {
        if (disabled) {
          control.disable();
        } else {
          control.enable();
        }
      }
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

  toggleAllSelection() {
    if (this.allSelected.selected) {
      const values = this.options().map((option) => this.valueExtractor()(option));
      this.formControl().setValue(values);
      this.selectChanged.emit({ value: values });
      this.allSelected.select(false);
    } else {
      this.formControl().setValue([]);
      this.selectChanged.emit({ value: [] });
    }
  }

  updateSelectAllCheckbox() {
    if (!this.allSelected) {
      return;
    }

    const options = this.select.options.filter((option) => option !== this.allSelected);
    if (options.every((option) => option.selected)) {
      this.allSelected.select(false);
    } else {
      this.allSelected.deselect(false);
    }
  }

  protected onMatSelectionChange(event: MatSelectChange) {
    this.selectChanged.emit({ value: Array.isArray(event.value) ? event.value : [event.value] });
  }
}
