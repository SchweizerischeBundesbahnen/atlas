import { signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { disabled, email, Field, form, SchemaFn } from '@angular/forms/signals';
import { beforeEach, describe, expect, it } from 'vitest';
import { translateServiceProvider } from '../../testing.mocks';
import { AtlasTextListComponent } from './atlas-text-list.component';

describe('AtlasTextListComponent', () => {
  let fixture: ComponentFixture<AtlasTextListComponent>;
  let listField: Field<string[]>;
  const isDisabled = signal(false);

  const createField = (initialValue: string[]): Field<string[]> =>
    TestBed.runInInjectionContext(() => {
      const model = signal({ emails: initialValue });
      return form(model, (path) => disabled(path.emails, () => isDisabled())).emails;
    });

  const getInput = (): HTMLInputElement | null => fixture.nativeElement.querySelector('input[data-cy=input]');
  const getAddButton = (): HTMLButtonElement => fixture.nativeElement.querySelector('button[aria-label="COMMON.ADD"]');
  const getChips = (): string[] =>
    Array.from<HTMLElement>(fixture.nativeElement.querySelectorAll('mat-chip')).map((chip) => chip.textContent!.trim());

  function typeAndEnter(value: string) {
    const input = getInput()!;
    input.value = value;
    input.dispatchEvent(new Event('input'));
    input.dispatchEvent(new KeyboardEvent('keyup', { key: 'Enter', bubbles: true }));
    fixture.detectChanges();
  }

  function createComponent(initialValue: string[], maxItems = 10) {
    listField = createField(initialValue);
    fixture = TestBed.createComponent(AtlasTextListComponent);
    fixture.componentRef.setInput('field', listField);
    fixture.componentRef.setInput('fieldLabel', 'E_MAIL');
    fixture.componentRef.setInput('maxItems', maxItems);
    const itemSchema: SchemaFn<string> = (path) => email(path);
    fixture.componentRef.setInput('itemSchema', itemSchema);
    fixture.detectChanges();
  }

  beforeEach(() => {
    isDisabled.set(false);
    TestBed.configureTestingModule({
      imports: [AtlasTextListComponent],
      providers: [translateServiceProvider],
    });
  });

  it('should add a valid item and mark the list dirty', () => {
    createComponent(['a@sbb.ch']);

    typeAndEnter('b@sbb.ch');

    expect(listField().value()).toEqual(['a@sbb.ch', 'b@sbb.ch']);
    expect(listField().dirty()).toBe(true);
    expect(getChips()).toEqual(['a@sbb.ch', 'b@sbb.ch']);
    expect(getInput()!.value).toBe('');
  });

  it('should not add an item failing the item schema', () => {
    createComponent([]);

    typeAndEnter('no-mail');

    expect(listField().value()).toEqual([]);
    expect(listField().dirty()).toBe(false);
  });

  it('should not add duplicates', () => {
    createComponent(['a@sbb.ch']);

    typeAndEnter('a@sbb.ch');

    expect(listField().value()).toEqual(['a@sbb.ch']);
  });

  it('should remove an item and mark the list dirty', () => {
    createComponent(['a@sbb.ch', 'b@sbb.ch']);

    fixture.componentInstance.removeItem(0);
    fixture.detectChanges();

    expect(listField().value()).toEqual(['b@sbb.ch']);
    expect(listField().dirty()).toBe(true);
    expect(getChips()).toEqual(['b@sbb.ch']);
  });

  it('should add the typed item via the add button', () => {
    createComponent([]);
    const input = getInput()!;
    input.value = 'b@sbb.ch';
    input.dispatchEvent(new Event('input'));

    getAddButton().click();
    fixture.detectChanges();

    expect(listField().value()).toEqual(['b@sbb.ch']);
  });

  it('should disable the input and the add button when the item limit is reached', () => {
    createComponent(['a@sbb.ch'], 2);

    typeAndEnter('b@sbb.ch');

    expect(getInput()!.disabled).toBe(true);
    expect(getAddButton().disabled).toBe(true);
  });

  it('should only show the label and chips when the list is disabled', () => {
    createComponent([]);

    isDisabled.set(true);
    fixture.detectChanges();

    expect(getInput()).toBeNull();
    expect(fixture.nativeElement.textContent).toContain('E_MAIL');
    expect(fixture.nativeElement.textContent).toContain('-');
  });
});
