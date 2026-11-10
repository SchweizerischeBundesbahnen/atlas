import { ComponentFixture, TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vitest';
import { CantonCardComponent } from './canton-card.component';
import { By } from '@angular/platform-browser';
import { Canton } from '../../../../core/cantons/Canton';
import { translateServiceProvider } from '../../../../app.testing.mocks';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';

const cantonAG: Canton = { short: 'AG', path: 'ag' };

describe('CantonCardComponent', () => {
  let component: CantonCardComponent;
  let fixture: ComponentFixture<CantonCardComponent>;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [translateServiceProvider, provideHttpClient(), provideHttpClientTesting()],
    });

    fixture = TestBed.createComponent(CantonCardComponent);
    component = fixture.componentInstance;
    fixture.componentRef.setInput('canton', cantonAG);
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
});
