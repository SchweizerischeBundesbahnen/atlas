import { Component, input, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { provideNativeDateAdapter } from '@angular/material/core';
import { disabled, Field, form, readonly } from '@angular/forms/signals';
import { beforeEach, describe, expect, it } from 'vitest';
import { FieldExample } from '../atlas-text-field/field-example';
import { AtlasFieldErrorComponent } from '../atlas-field-error/atlas-field-error.component';
import { AtlasLabelFieldComponent } from '../atlas-label-field/atlas-label-field.component';
import { AtlasDateIconComponent } from '../atlas-date-icon/atlas-date-icon.component';
import { AtlasDateComponent } from './atlas-date.component';

@Component({
  selector: 'atlas-label-field',
  template: '',
})
class MockAtlasLabelFieldComponent {
  readonly fieldExamples = input<FieldExample[]>([]);
  readonly required = input(false);
  readonly fieldLabel = input('');
  readonly infoIconTitle = input<string>();
}

@Component({
  selector: 'atlas-field-error',
  template: '',
})
class MockAtlasFieldErrorComponent {
  readonly field = input.required<Field<Date | null>>();
}

const createField = (initialValue: Date | null, isReadonly = false): Field<Date | null> =>
  TestBed.runInInjectionContext(() => {
    const model = signal<{ value: Date | null }>({ value: initialValue });
    const testForm = form(model, (schemaPath) => readonly(schemaPath.value, () => isReadonly));
    return testForm.value;
  });

describe('AtlasDateComponent', () => {
  let fixture: ComponentFixture<AtlasDateComponent<Date>>;

  const getLabelField = () =>
    fixture.debugElement.query(By.directive(MockAtlasLabelFieldComponent))
      .componentInstance as MockAtlasLabelFieldComponent;
  const getInput = () => fixture.debugElement.query(By.css('input')).nativeElement as HTMLInputElement;

  function createComponent(field: Field<Date | null>) {
    fixture = TestBed.createComponent(AtlasDateComponent<Date>);
    fixture.componentRef.setInput('field', field);
    fixture.componentRef.setInput('fieldName', 'deadline');
    fixture.componentRef.setInput('label', 'DEADLINE');
    fixture.detectChanges();
  }

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [AtlasDateComponent],
      providers: [provideNativeDateAdapter()],
    }).overrideComponent(AtlasDateComponent, {
      remove: {
        imports: [AtlasLabelFieldComponent, AtlasFieldErrorComponent],
      },
      add: {
        imports: [MockAtlasLabelFieldComponent, MockAtlasFieldErrorComponent],
      },
    });
  });

  it('should render the input with data-cy and label', () => {
    createComponent(createField(null));

    expect(getInput().getAttribute('data-cy')).toBe('deadline');
    expect(getLabelField().fieldLabel()).toBe('DEADLINE');
    expect(getLabelField().fieldExamples().at(-1)?.label).toBe('21.01.2021');
  });

  it('should write a typed date into the field', () => {
    const field = createField(null);
    createComponent(field);

    const input = getInput();
    input.value = '1/21/2021';
    input.dispatchEvent(new Event('input'));

    expect(field().value()).toEqual(new Date(2021, 0, 21));
  });

  it('should hide the examples when the field is readonly', () => {
    createComponent(createField(new Date(2021, 0, 21), true));

    expect(getLabelField().fieldExamples()).toEqual([]);
    expect(getInput().readOnly).toBe(true);
  });

  it.each([
    [false, true],
    [true, false],
  ])('should set date icon enabled when disabled is %s', (isDisabled, iconEnabled) => {
    const field = TestBed.runInInjectionContext(() => {
      const model = signal<{ value: Date | null }>({ value: null });
      return form(model, (schemaPath) => disabled(schemaPath.value, () => isDisabled)).value;
    });
    createComponent(field);
    const dateIcon = fixture.debugElement.query(By.directive(AtlasDateIconComponent))
      .componentInstance as AtlasDateIconComponent;

    expect(dateIcon.enabled()).toBe(iconEnabled);
  });
});
