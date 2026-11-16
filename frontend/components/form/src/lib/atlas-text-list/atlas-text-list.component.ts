import { Component, computed, inject, Injector, input, signal, untracked } from '@angular/core';
import { NgClass } from '@angular/common';
import { MatChip, MatChipRemove, MatChipSet } from '@angular/material/chips';
import { TranslatePipe } from '@ngx-translate/core';
import { disabled, Field, form, SchemaFn } from '@angular/forms/signals';
import { FieldExample } from '../atlas-text-field/field-example';
import { AtlasTextFieldComponent } from '../atlas-text-field/atlas-text-field.component';
import { AtlasFieldErrorComponent } from '../atlas-field-error/atlas-field-error.component';

@Component({
  selector: 'atlas-text-list',
  imports: [AtlasTextFieldComponent, AtlasFieldErrorComponent, NgClass, MatChipSet, MatChip, MatChipRemove, TranslatePipe],
  templateUrl: './atlas-text-list.component.html',
})
export class AtlasTextListComponent {
  readonly field = input.required<Field<string[]>>();
  readonly fieldName = input('input');
  readonly itemSchema = input<SchemaFn<string>>();
  readonly maxItems = input(10);

  readonly fieldLabel = input.required<string>();
  readonly infoIconTitle = input<string>();
  readonly infoIconLink = input<string>();
  readonly required = input(false);
  readonly fieldExamples = input<FieldExample[]>([]);
  readonly placeHolderText = input('');

  private readonly injector = inject(Injector);
  private readonly itemValue = signal('');

  protected readonly items = computed(() => this.field()().value());
  protected readonly enabled = computed(() => !this.field()().disabled() && !this.field()().readonly());
  protected readonly limitReached = computed(() => this.items().length >= this.maxItems());

  // The item form is created once the item schema input is known; untracked so typing does not recreate it
  protected readonly itemField = computed(() => {
    const itemSchema = this.itemSchema();
    return untracked(() =>
      form(
        this.itemValue,
        (path) => {
          disabled(path, () => this.limitReached());
          itemSchema?.(path);
        },
        { injector: this.injector }
      )
    );
  });

  addItem() {
    const itemField = this.itemField()();
    const value = itemField.value();
    if (!value || itemField.invalid()) {
      itemField.markAsTouched();
      return;
    }
    if (!this.items().includes(value)) {
      this.field()().value.set([...this.items(), value]);
      this.field()().markAsDirty();
    }
    itemField.reset('');
  }

  removeItem(index: number) {
    this.field()().value.set(this.items().filter((_, i) => i !== index));
    this.field()().markAsDirty();
  }
}
