import { ComponentFixture, TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vitest';
import { By } from '@angular/platform-browser';
import { SearchSelectComponent } from './search-select.component';
import { NgSelectComponent } from '@ng-select/ng-select';
import { FormControl, FormGroup } from '@angular/forms';
import { translateServiceProvider } from '../../../app.testing.mocks';
import { inputBinding, provideZonelessChangeDetection } from '@angular/core';
import { of } from 'rxjs';

describe('SearchSelectComponent', () => {
  let component: SearchSelectComponent<unknown>;
  let fixture: ComponentFixture<SearchSelectComponent<unknown>>;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideZonelessChangeDetection(), translateServiceProvider],
    });

    const formGroupInputName: keyof SearchSelectComponent<unknown> = 'formGroup';
    const controlNameInputName: keyof SearchSelectComponent<unknown> = 'controlName';
    const itemsInputName: keyof SearchSelectComponent<unknown> = 'items$';
    fixture = TestBed.createComponent(SearchSelectComponent, {
      bindings: [
        inputBinding(
          formGroupInputName,
          () =>
            new FormGroup({
              testControl: new FormControl(null),
            })
        ),
        inputBinding(controlNameInputName, () => 'testControl'),
        inputBinding(itemsInputName, () => of(['Bern', 'Basel'])),
      ],
    });
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('isDropdownOpen should return false', () => {
    expect(component.isDropdownOpen()).toBe(false);
  });

  it('isDropdownOpen should return true', () => {
    const ngSelect: NgSelectComponent = fixture.debugElement.query(By.directive(NgSelectComponent)).componentInstance;
    ngSelect.open();
    expect(component.isDropdownOpen()).toBe(true);
  });

  it('should pass the asynchronously loaded items to ng-select', async () => {
    await fixture.whenStable();
    const ngSelect: NgSelectComponent = fixture.debugElement.query(By.directive(NgSelectComponent)).componentInstance;
    expect(ngSelect.itemsList.items.map((item) => item.value)).toEqual(['Bern', 'Basel']);
  });
});
