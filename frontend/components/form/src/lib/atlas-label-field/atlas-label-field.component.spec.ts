import { ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { beforeEach, describe, expect, it } from 'vitest';
import { translateServiceProvider } from '../../testing.mocks';
import { AtlasLabelFieldComponent } from './atlas-label-field.component';
import { FieldExample } from '../atlas-text-field/field-example';

describe('AtlasLabelFieldComponent', () => {
  let component: AtlasLabelFieldComponent;
  let fixture: ComponentFixture<AtlasLabelFieldComponent>;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [translateServiceProvider],
    });

    fixture = TestBed.createComponent(AtlasLabelFieldComponent);
    fixture.componentRef.setInput('fieldLabel', 'test label');
    fixture.componentRef.setInput('fieldExamples', []);
    component = fixture.componentInstance;
  });

  it('should render a label with no examples or optional info', () => {
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent.trim()).toBe('test label');
    expect(fixture.debugElement.query(By.css('.font-regular-sm'))).toBeNull();
    expect(fixture.debugElement.query(By.css('atlas-info-icon'))).toBeNull();
  });

  it('should update the info icon when its title and link change', () => {
    fixture.componentRef.setInput('infoIconTitle', 'Info');
    fixture.detectChanges();
    expect(fixture.debugElement.queryAll(By.css('atlas-info-icon'))).toHaveLength(1);
    expect(fixture.debugElement.query(By.css('[atlasInfoLink]'))).toBeNull();

    fixture.componentRef.setInput('infoIconLink', 'https://example.com');
    fixture.detectChanges();
    expect(fixture.debugElement.queryAll(By.css('atlas-info-icon'))).toHaveLength(1);
    expect(fixture.debugElement.query(By.css('[atlasInfoLink]'))).not.toBeNull();

    fixture.componentRef.setInput('infoIconTitle', undefined);
    fixture.detectChanges();
    expect(fixture.debugElement.query(By.css('atlas-info-icon'))).toBeNull();
  });

  it('should translate without arg', () => {
    const fieldExample: FieldExample = {
      label: 'label',
      translate: true,
      numberOfChars: 2,
    };
    expect(component.translate(fieldExample)).toEqual('label');
  });

  it('should translate with arg', () => {
    const fieldExample: FieldExample = {
      label: 'hallo',
      translate: true,
      numberOfChars: 2,
      arg: { key: 'key', value: 'value' },
    };
    expect(component.translate(fieldExample)).toEqual('hallo');
  });

  it('should return only label', () => {
    const fieldExample: FieldExample = {
      label: '',
    };
    expect(component.translate(fieldExample)).toEqual('');
  });

  it('should translate without arg', () => {
    const fieldExample: FieldExample = {
      label: 'hallo',
      translate: true,
      numberOfChars: 2,
    };
    fixture.componentRef.setInput('fieldExamples', [fieldExample]);
    fixture.detectChanges();
    const element = fixture.debugElement.query(By.css('.font-regular-sm'));
    expect(element.nativeElement.textContent).toEqual('hallo');
  });
});
