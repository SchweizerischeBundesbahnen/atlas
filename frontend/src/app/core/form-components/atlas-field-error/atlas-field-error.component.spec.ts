import { ComponentFixture, TestBed } from '@angular/core/testing';
import { describe, expect, it, beforeEach } from 'vitest';
import { AtlasFieldErrorComponent } from './atlas-field-error.component';
import { FormControl, Validators } from '@angular/forms';
import { provideZonelessChangeDetection } from '@angular/core';
import { translateServiceProvider } from '../../../app.testing.mocks';

describe('AtlasFieldErrorComponent', () => {
  let component: AtlasFieldErrorComponent;
  let fixture: ComponentFixture<AtlasFieldErrorComponent>;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideZonelessChangeDetection(), translateServiceProvider],
    });

    fixture = TestBed.createComponent(AtlasFieldErrorComponent);
    component = fixture.componentInstance;
    fixture.componentRef.setInput('control', new FormControl());
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should render errors once the control is touched outside of a template event', async () => {
    const control = new FormControl('', Validators.required);
    fixture.componentRef.setInput('control', control);
    await fixture.whenStable();
    expect(fixture.nativeElement.textContent).not.toContain('VALIDATION.REQUIRED');

    control.markAsTouched();
    await fixture.whenStable();
    expect(fixture.nativeElement.textContent).toContain('VALIDATION.REQUIRED');

    control.setValue('valid');
    await fixture.whenStable();
    expect(fixture.nativeElement.textContent).not.toContain('VALIDATION.REQUIRED');
  });
});
