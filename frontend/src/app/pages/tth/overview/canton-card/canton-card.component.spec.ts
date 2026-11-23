import { ComponentFixture, TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vitest';
import { inputBinding, provideZonelessChangeDetection, signal } from '@angular/core';
import { By } from '@angular/platform-browser';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';

import { CantonCardComponent } from './canton-card.component';
import { Canton } from '../../../../core/cantons/Canton';
import { translateServiceProvider } from '../../../../app.testing.mocks';

const cantonAG: Canton = { short: 'AG', path: 'ag' };
const cantonBE: Canton = { short: 'BE', path: 'be' };

describe('CantonCardComponent', () => {
  let component: CantonCardComponent;
  let fixture: ComponentFixture<CantonCardComponent>;
  let cantonInput: ReturnType<typeof signal<Canton>>;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideZonelessChangeDetection(),
        translateServiceProvider,
        provideHttpClient(),
        provideHttpClientTesting(),
      ],
    });

    const cantonInputName: keyof CantonCardComponent = 'canton';
    cantonInput = signal(cantonAG);
    fixture = TestBed.createComponent(CantonCardComponent, {
      bindings: [inputBinding(cantonInputName, cantonInput)],
    });
    component = fixture.componentInstance;

    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should get svg by canton', () => {
    //when
    const cantonFlag = fixture.debugElement.queryAll(By.css('.flag'));
    //then
    expect(cantonFlag.length).toBe(1);
    expect(cantonFlag[0].attributes['src']).toContain('assets/images/cantons/AG.svg');
  });

  it('should refresh the rendered flag when the canton input changes', async () => {
    cantonInput.set(cantonBE);

    await fixture.whenStable();

    const cantonFlag = fixture.debugElement.queryAll(By.css('.flag'));
    expect(cantonFlag[0].attributes['src']).toContain('assets/images/cantons/BE.svg');
  });
});
