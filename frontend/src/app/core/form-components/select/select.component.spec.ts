import { ComponentFixture, TestBed } from '@angular/core/testing';
import { OverlayContainer } from '@angular/cdk/overlay';
import { By } from '@angular/platform-browser';
import { FormControl, FormControlDirective, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatSelect } from '@angular/material/select';
import { Component, inputBinding, provideZonelessChangeDetection, signal } from '@angular/core';
import { afterEach, beforeEach, describe, expect, expectTypeOf, it, vi } from 'vitest';
import { SelectComponent, SelectOptionGroup } from './select.component';
import { translateServiceProvider } from '../../../app.testing.mocks';
import { identity } from 'rxjs';

@Component({
  selector: 'atlas-select-test-host',
  imports: [ReactiveFormsModule, SelectComponent],
  template: `
    <form [formGroup]="form">
      <atlas-select [control]="form.controls.selection" [options]="options" [valueExtractor]="identity" />
    </form>
  `,
})
class SelectTestHostComponent {
  protected readonly identity = identity;

  readonly form = new FormGroup({
    selection: new FormControl<string | null>(null, Validators.required),
  });
  readonly options = ['selectedValueOne', 'selectedValueTwo'];
}

describe('SelectComponent', () => {
  type GroupedOption = { value: number };

  let component: SelectComponent<unknown>;
  let fixture: ComponentFixture<SelectComponent<unknown>>;

  let overlayContainer: OverlayContainer;
  let overlayContainerElement: HTMLElement;

  let formGroupInput: ReturnType<typeof signal<FormGroup>>;
  let controlNameInput: ReturnType<typeof signal<string | null>>;
  let controlInput: ReturnType<typeof signal<FormControl | undefined>>;
  let optionsInput: ReturnType<typeof signal<string[]>>;
  let optionsGroupInput: ReturnType<typeof signal<SelectOptionGroup<GroupedOption, number, 'items'> | undefined>>;
  let multipleInput: ReturnType<typeof signal<boolean>>;
  let valueInput: ReturnType<typeof signal<unknown>>;
  let disabledInput: ReturnType<typeof signal<boolean>>;
  let isSelectAllEnabledInput: ReturnType<typeof signal<boolean>>;
  let valueExtractorInput: ReturnType<typeof signal<(option: string) => string>>;
  let displayExtractorInput: ReturnType<typeof signal<(option: string) => string>>;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideZonelessChangeDetection(), translateServiceProvider],
    });

    const controlInputName: keyof SelectComponent<unknown> = 'control';
    const optionsInputName: keyof SelectComponent<unknown> = 'options';
    const multipleInputName: keyof SelectComponent<unknown> = 'multiple';

    formGroupInput = signal(
      new FormGroup({
        testControl: new FormControl(null),
      })
    );
    controlNameInput = signal<string | null>('testControl');
    controlInput = signal(new FormControl(null));
    optionsInput = signal(['selectedValueOne', 'selectedValueTwo']);
    optionsGroupInput = signal(undefined);
    multipleInput = signal(false);
    valueInput = signal(undefined);
    disabledInput = signal(false);
    isSelectAllEnabledInput = signal(false);
    valueExtractorInput = signal((option: string) => option);
    displayExtractorInput = signal((option: string) => option);

    fixture = TestBed.createComponent(SelectComponent, {
      bindings: [
        inputBinding('formGroup', formGroupInput),
        inputBinding('controlName', controlNameInput),
        inputBinding(controlInputName, controlInput),
        inputBinding(optionsInputName, optionsInput),
        inputBinding('optionsGroup', optionsGroupInput),
        inputBinding(multipleInputName, multipleInput),
        inputBinding('value', valueInput),
        inputBinding('disabled', disabledInput),
        inputBinding('isSelectAllEnabled', isSelectAllEnabledInput),
        inputBinding('valueExtractor', valueExtractorInput),
        inputBinding('displayExtractor', displayExtractorInput),
      ],
    });
    component = fixture.componentInstance;
    overlayContainer = TestBed.inject(OverlayContainer);
    overlayContainerElement = overlayContainer.getContainerElement();
  });

  afterEach(() => overlayContainer.ngOnDestroy());

  const clickElement = (element: HTMLElement) => element.click();

  const openSelect = () => {
    const selectTrigger = fixture.debugElement.query(By.css('.mat-mdc-select-trigger')).nativeElement as HTMLElement;
    clickElement(selectTrigger);
  };

  const getRenderedOptions = () => Array.from(overlayContainerElement.querySelectorAll('mat-option')) as HTMLElement[];

  it('should create', () => {
    fixture.detectChanges();
    expect(component).toBeTruthy();
  });

  const getSelect = () => fixture.debugElement.query(By.directive(MatSelect)).componentInstance as MatSelect;

  it('should type the value and control inputs using the extracted value', () => {
    expectTypeOf<SelectComponent<GroupedOption, number>['value']>().returns.toEqualTypeOf<
      number | number[] | null | undefined
    >();
    expectTypeOf<SelectComponent<GroupedOption, number>['control']>().returns.toEqualTypeOf<
      FormControl<number | number[] | null | undefined> | undefined
    >();
  });

  it('should render and select the typed value extracted from a grouped option', () => {
    const optionsGroup: SelectOptionGroup<GroupedOption, number, 'items'> = {
      options: [{ items: [{ value: 42 }] }],
      groupValueExtractorProperty: 'items',
      valueExtractor: (option) => option.value,
    };
    expectTypeOf(optionsGroup.options[0].items).toEqualTypeOf<GroupedOption[]>();
    optionsInput.set([]);
    optionsGroupInput.set(optionsGroup);
    fixture.detectChanges();
    const emitSpy = vi.spyOn(component.selectChanged, 'emit');

    openSelect();
    const renderedOptions = getRenderedOptions();
    expect(renderedOptions[0].textContent?.trim()).toBe('42');
    clickElement(renderedOptions[0]);
    fixture.detectChanges();

    expect(getSelect().value).toBe(42);
    expect(controlInput()!.value).toBe(42);
    expect(emitSpy).toHaveBeenCalledExactlyOnceWith({ value: [42] });

    optionsGroupInput.set(undefined);
    fixture.detectChanges();
    expect(getSelect().options.length).toBe(0);
  });

  describe.each(['form control', 'standalone'])('%s', (mode) => {
    beforeEach(() => {
      if (mode === 'standalone') {
        controlInput.set(undefined);
        controlNameInput.set(null);
      }
    });

    it('should emit correct object on selectionChange when multiple=true', () => {
      multipleInput.set(true);
      fixture.detectChanges();

      const emitSpy = vi.spyOn(component.selectChanged, 'emit').mockImplementation(() => {});

      openSelect();
      let renderedOptions = getRenderedOptions();
      clickElement(renderedOptions[0]);

      emitSpy.mockClear();

      renderedOptions = getRenderedOptions();
      clickElement(renderedOptions[1]);
      fixture.detectChanges();

      expect(emitSpy).toHaveBeenCalledExactlyOnceWith({ value: ['selectedValueOne', 'selectedValueTwo'] });
      expect(getSelect().value).toEqual(['selectedValueOne', 'selectedValueTwo']);
    });

    it('should emit correct object on selectionChange when multiple=false', () => {
      fixture.detectChanges();
      const emitSpy = vi.spyOn(component.selectChanged, 'emit').mockImplementation(() => {});

      openSelect();
      const renderedOptions = getRenderedOptions();
      clickElement(renderedOptions[0]);
      fixture.detectChanges();

      expect(emitSpy).toHaveBeenCalledExactlyOnceWith({ value: ['selectedValueOne'] });
      expect(getSelect().value).toBe('selectedValueOne');
    });

    it('should apply and update the value input, including a falsy initial value', () => {
      optionsInput.set(['', 'selectedValueOne']);
      valueInput.set('');
      fixture.detectChanges();

      expect(getSelect().value).toBe('');
      expect(getSelect().triggerValue).toBe('');
      if (controlInput()) {
        expect(controlInput()!.value).toBe('');
      }

      valueInput.set('selectedValueOne');
      fixture.detectChanges();

      expect(getSelect().value).toBe('selectedValueOne');
      expect(getSelect().triggerValue).toBe('selectedValueOne');

      valueInput.set(null);
      fixture.detectChanges();

      expect(getSelect().value).toBeNull();
      expect(getSelect().empty).toBe(true);
    });

    it('should derive the select-all checkbox state from individually selected options', () => {
      multipleInput.set(true);
      isSelectAllEnabledInput.set(true);
      fixture.detectChanges();
      const emitSpy = vi.spyOn(component.selectChanged, 'emit');

      openSelect();
      const renderedOptions = getRenderedOptions();
      clickElement(renderedOptions[1]);
      fixture.detectChanges();
      expect(renderedOptions[0].getAttribute('aria-selected')).toBe('false');

      clickElement(renderedOptions[2]);
      fixture.detectChanges();
      expect(renderedOptions[0].getAttribute('aria-selected')).toBe('true');
      expect(getSelect().value).toEqual(['selectedValueOne', 'selectedValueTwo']);
      expect(emitSpy).toHaveBeenCalledTimes(2);
      expect(emitSpy).toHaveBeenLastCalledWith({ value: ['selectedValueOne', 'selectedValueTwo'] });

      clickElement(renderedOptions[1]);
      fixture.detectChanges();
      expect(renderedOptions[0].getAttribute('aria-selected')).toBe('false');
      expect(getSelect().value).toEqual(['selectedValueTwo']);
    });

    it.each([
      ['Enter', 13],
      [' ', 32],
    ])('should update the select-all checkbox when selecting options with %s', (key, keyCode) => {
      multipleInput.set(true);
      isSelectAllEnabledInput.set(true);
      fixture.detectChanges();
      const emitSpy = vi.spyOn(component.selectChanged, 'emit');

      openSelect();
      fixture.detectChanges();
      const renderedOptions = getRenderedOptions();
      const pressKey = (key: string, keyCode: number) => {
        getSelect().panel.nativeElement.dispatchEvent(new KeyboardEvent('keydown', { key, keyCode, bubbles: true }));
        fixture.detectChanges();
      };

      pressKey('Home', 36);
      pressKey('ArrowDown', 40);
      pressKey(key, keyCode);
      expect(renderedOptions[0].getAttribute('aria-selected')).toBe('false');

      pressKey('ArrowDown', 40);
      pressKey(key, keyCode);
      expect(renderedOptions[0].getAttribute('aria-selected')).toBe('true');
      expect(getSelect().value).toEqual(['selectedValueOne', 'selectedValueTwo']);
      expect(emitSpy).toHaveBeenCalledTimes(2);
      expect(emitSpy).toHaveBeenLastCalledWith({ value: ['selectedValueOne', 'selectedValueTwo'] });

      pressKey(key, keyCode);
      expect(renderedOptions[0].getAttribute('aria-selected')).toBe('false');
      expect(getSelect().value).toEqual(['selectedValueOne']);
    });

    it('should use the extractor inputs for options and select-all', () => {
      multipleInput.set(true);
      isSelectAllEnabledInput.set(true);
      valueExtractorInput.set((option: string) => option.toUpperCase());
      displayExtractorInput.set((option: string) => `Option: ${option}`);
      fixture.detectChanges();
      const emitSpy = vi.spyOn(component.selectChanged, 'emit');

      openSelect();
      const renderedOptions = getRenderedOptions();
      expect(renderedOptions[1].textContent).toContain('Option: selectedValueOne');
      clickElement(renderedOptions[0]);
      fixture.detectChanges();

      expect(getSelect().value).toEqual(['SELECTEDVALUEONE', 'SELECTEDVALUETWO']);
      expect(emitSpy).toHaveBeenLastCalledWith({ value: ['SELECTEDVALUEONE', 'SELECTEDVALUETWO'] });

      clickElement(renderedOptions[1]);
      fixture.detectChanges();
      expect(getSelect().value).toEqual(['SELECTEDVALUETWO']);
      expect(renderedOptions[0].getAttribute('aria-selected')).toBe('false');

      clickElement(renderedOptions[1]);
      fixture.detectChanges();
      expect(renderedOptions[0].getAttribute('aria-selected')).toBe('true');

      clickElement(renderedOptions[0]);
      fixture.detectChanges();

      expect(getSelect().value).toEqual([]);
      expect(emitSpy).toHaveBeenLastCalledWith({ value: [] });
    });
  });

  it('should disable and re-enable the same standalone control', () => {
    controlInput.set(undefined);
    controlNameInput.set(null);
    disabledInput.set(true);
    fixture.detectChanges();

    const controlDirective = fixture.debugElement
      .query(By.directive(FormControlDirective))
      .injector.get(FormControlDirective);
    const control = controlDirective.control;
    expect(getSelect().disabled).toBe(true);
    openSelect();
    expect(getSelect().panelOpen).toBe(false);

    disabledInput.set(false);
    fixture.detectChanges();

    expect(getSelect().disabled).toBe(false);
    expect(controlDirective.control).toBe(control);
    openSelect();
    expect(getSelect().panelOpen).toBe(true);
  });

  it('should preserve reactive form value, disabled and validation state', () => {
    const control = new FormControl<string | null>(null, Validators.required);
    controlInput.set(control);
    fixture.detectChanges();

    control.markAsTouched();
    fixture.detectChanges();
    const selectElement = fixture.debugElement.query(By.directive(MatSelect)).nativeElement as HTMLElement;
    expect(selectElement.classList.contains('ng-invalid')).toBe(true);
    expect(selectElement.classList.contains('ng-touched')).toBe(true);

    openSelect();
    clickElement(getRenderedOptions()[0]);
    fixture.detectChanges();
    expect(control.value).toBe('selectedValueOne');
    expect(control.dirty).toBe(true);
    expect(control.valid).toBe(true);

    control.setValue('selectedValueTwo');
    fixture.detectChanges();
    expect(getSelect().value).toBe('selectedValueTwo');

    control.disable();
    fixture.detectChanges();
    expect(getSelect().disabled).toBe(true);

    control.enable();
    fixture.detectChanges();
    expect(getSelect().disabled).toBe(false);

    control.reset();
    fixture.detectChanges();
    expect(getSelect().empty).toBe(true);
    expect(control.pristine).toBe(true);
    expect(control.untouched).toBe(true);
  });

  it('should bind to a replacement control without updating the previous control', () => {
    fixture.detectChanges();
    const previousControl = controlInput()!;
    const control = new FormControl('selectedValueTwo');
    controlInput.set(control);
    fixture.detectChanges();

    expect(getSelect().value).toBe('selectedValueTwo');
    openSelect();
    clickElement(getRenderedOptions()[0]);

    expect(control.value).toBe('selectedValueOne');
    expect(previousControl.value).toBeUndefined();
  });

  it('should preserve the disabled state of a supplied control', () => {
    fixture.detectChanges();
    const control = new FormControl({ value: 'selectedValueTwo', disabled: true });
    controlInput.set(control);
    fixture.detectChanges();

    expect(getSelect().value).toBe('selectedValueTwo');
    expect(getSelect().disabled).toBe(true);

    control.enable();
    fixture.detectChanges();
    openSelect();
    clickElement(getRenderedOptions()[0]);

    expect(control.value).toBe('selectedValueOne');
    expect(control.dirty).toBe(true);
  });

  it('should bind a parent form control without conflicting with ReactiveFormsModule', () => {
    const hostFixture = TestBed.createComponent(SelectTestHostComponent);
    hostFixture.detectChanges();
    const form = hostFixture.componentInstance.form;
    const select = hostFixture.debugElement.query(By.directive(MatSelect)).componentInstance as MatSelect;

    expect(form.invalid).toBe(true);
    select.open();
    clickElement(getRenderedOptions()[0]);
    hostFixture.detectChanges();

    expect(form.value).toEqual({ selection: 'selectedValueOne' });
    expect(form.dirty).toBe(true);
    expect(form.valid).toBe(true);

    form.disable();
    hostFixture.detectChanges();
    expect(select.disabled).toBe(true);
  });

  const isSelectDisabled = () =>
    fixture.debugElement.query(By.css('mat-select')).nativeElement.classList.contains('mat-mdc-select-disabled');

  it('should render the disabled state of the given reactive control', async () => {
    controlInput.set(undefined);
    controlNameInput.set('testControl');
    await fixture.whenStable();
    expect(isSelectDisabled()).toBe(false);

    formGroupInput().controls['testControl'].disable();
    await fixture.whenStable();
    expect(isSelectDisabled()).toBe(true);

    formGroupInput().controls['testControl'].enable();
    await fixture.whenStable();
    expect(isSelectDisabled()).toBe(false);
  });

  describe('without formGroup', () => {
    let disabledInput: ReturnType<typeof signal<boolean>>;
    let valueInput: ReturnType<typeof signal<string | undefined>>;

    beforeEach(() => {
      const optionsInputName: keyof SelectComponent<unknown> = 'options';
      const disabledInputName: keyof SelectComponent<unknown> = 'disabled';
      const valueInputName: keyof SelectComponent<unknown> = 'value';
      disabledInput = signal(false);
      valueInput = signal<string | undefined>(undefined);
      fixture = TestBed.createComponent(SelectComponent, {
        bindings: [
          inputBinding(optionsInputName, optionsInput),
          inputBinding(disabledInputName, disabledInput),
          inputBinding(valueInputName, valueInput),
          inputBinding('valueExtractor', valueExtractorInput),
        ],
      });
      component = fixture.componentInstance;
    });

    it('should toggle the disabled state through the disabled input', async () => {
      await fixture.whenStable();
      expect(isSelectDisabled()).toBe(false);

      disabledInput.set(true);
      await fixture.whenStable();
      expect(isSelectDisabled()).toBe(true);

      disabledInput.set(false);
      await fixture.whenStable();
      expect(isSelectDisabled()).toBe(false);
    });

    it('should render the value input', async () => {
      valueInput.set('selectedValueTwo');
      await fixture.whenStable();

      expect(component.getFormControlName()?.value).toBe('selectedValueTwo');
      expect(fixture.nativeElement.querySelector('.mat-mdc-select-value').textContent).toContain('selectedValueTwo');
    });
  });
});
