import { ComponentFixture, TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vitest';
import { AtlasClipboardComponent } from './atlas-clipboard.component';
import { translateServiceProvider } from '../../../app.testing.mocks';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';

describe('AtlasClipboardComponent', () => {
  let component: AtlasClipboardComponent;
  let fixture: ComponentFixture<AtlasClipboardComponent>;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [translateServiceProvider, provideHttpClient(), provideHttpClientTesting()],
    });

    fixture = TestBed.createComponent(AtlasClipboardComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should show the copy control only for a visible, nonempty value', () => {
    expect(fixture.nativeElement.querySelector('svg')).toBeNull();

    fixture.componentRef.setInput('value', 'ch:1:sloid:123');
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('svg')).not.toBeNull();

    fixture.componentRef.setInput('showMe', false);
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('svg')).toBeNull();

    fixture.componentRef.setInput('showMe', true);
    fixture.componentRef.setInput('value', '');
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('svg')).toBeNull();
  });
});
