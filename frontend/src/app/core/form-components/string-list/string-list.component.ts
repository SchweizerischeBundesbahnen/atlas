import { ChangeDetectionStrategy, Component, input, OnChanges, SimpleChanges } from '@angular/core';
import { AbstractControl, FormControl, FormGroup, ReactiveFormsModule, ValidatorFn } from '@angular/forms';
import { FieldExample } from '@atlas/form';
import { concat, Observable, of } from 'rxjs';
import { map } from 'rxjs/operators';
import { TextFieldComponent } from '../text-field/text-field.component';
import { AtlasFieldErrorComponent } from '../atlas-field-error/atlas-field-error.component';
import { AsyncPipe, NgClass } from '@angular/common';
import { MatChip, MatChipRemove, MatChipSet } from '@angular/material/chips';
import { TranslatePipe } from '@ngx-translate/core';

@Component({
  selector: 'atlas-text-list',
  templateUrl: './string-list.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [
    TextFieldComponent,
    ReactiveFormsModule,
    AtlasFieldErrorComponent,
    NgClass,
    MatChipSet,
    MatChip,
    MatChipRemove,
    AsyncPipe,
    TranslatePipe,
  ],
})
export class StringListComponent implements OnChanges {
  readonly formGroup = input<FormGroup>();
  readonly formGroupEnabled = input<boolean>();
  readonly controlName = input<string>();
  readonly maxItems = input(10);

  readonly itemValidator = input<ValidatorFn[]>([]);

  /**
   * Prefers the reactive formGroupEnabled input. FormGroup.enabled is a plain property mutated in
   * place, so it cannot trigger change detection in OnPush callers; it only serves as a fallback
   * for callers that do not bind formGroupEnabled. Deliberately not a computed: the computed would
   * cache the non-reactive fallback and never notice a later enable()/disable().
   */
  protected enabled(): boolean {
    return this.formGroupEnabled() ?? this.formGroup()?.enabled ?? false;
  }
  readonly fieldLabel = input.required<string>();
  readonly infoIconTitle = input<string>();
  readonly infoIconLink = input<string>();
  readonly required = input.required<boolean>();
  readonly fieldExamples = input<FieldExample[]>([]);
  readonly placeHolderText = input.required<string>();

  showPlaceHolder$: Observable<boolean> = of(false);
  readonly inputCtrlName = 'input';
  private readonly _inputCtrl = new FormControl('');
  readonly strListFormGroup = new FormGroup({
    [this.inputCtrlName]: this._inputCtrl,
  });

  ngOnChanges(changes: SimpleChanges) {
    if (changes.itemValidator) {
      this._inputCtrl.setValidators(this.itemValidator());
    }
    if (changes.controlName?.firstChange && this.formGroup()) {
      this._checkInitialValue();
      if (this.formGroup()!.enabled) this._handleFormStateChange();
    } else if (changes.formGroup && this.controlName()) {
      this._checkInitialValue();
      if (changes.formGroup.currentValue.enabled) this._handleFormStateChange();
    } else if (changes.formGroupEnabled && this.controlName() && this.formGroup()) {
      if (changes.formGroupEnabled.currentValue) this._handleFormStateChange();
    }
  }

  get strListCtrl(): AbstractControl {
    const controlName = this.controlName();
    if (!controlName) throw new Error('string list control is not defined');
    const ctrl = this.formGroup()?.get(controlName);
    if (!ctrl) throw new Error('string list control is not defined');
    return ctrl;
  }

  addItem() {
    const inputValue = this._inputCtrl.value;
    if (!inputValue || this._inputCtrl.invalid) return;
    if (!this.strListCtrl.value.includes(inputValue)) {
      this.strListCtrl.setValue([...this.strListCtrl.value, inputValue]);
      this.formGroup()!.markAsDirty();
    }
    this._inputCtrl.setValue('');
  }

  removeItem(index: number) {
    const strings: string[] = this.strListCtrl.value;
    strings.splice(index, 1);
    this.strListCtrl.setValue(strings);
    this.strListCtrl.markAsDirty();
  }

  private _checkInitialValue() {
    if (!this.strListCtrl.value) throw new Error('initial value should be present for list');
  }

  private _handleFormStateChange() {
    if (this.strListCtrl.value.length === this.maxItems()) {
      this._inputCtrl.disable();
    } else {
      this._inputCtrl.enable();
    }
    this.showPlaceHolder$ = this._getShowPlaceHolderObservable();
  }

  private _getShowPlaceHolderObservable() {
    return concat(
      of(this.strListCtrl.value.length === this.maxItems()),
      this.strListCtrl.valueChanges.pipe(
        map((val) => {
          if (val.length === this.maxItems()) {
            this._inputCtrl?.disable();
            return true;
          } else {
            this._inputCtrl?.enable();
            return false;
          }
        })
      )
    );
  }
}
