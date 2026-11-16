import { ComponentFixture, TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vitest';
import { Component, provideZonelessChangeDetection } from '@angular/core';
import { provideRouter } from '@angular/router';
import { Subject } from 'rxjs';
import { AppComponent } from './app.component';
import { AuthService } from './core/auth/auth.service';
import { SwUpdate } from '@angular/service-worker';
import { authServiceMock } from './app.testing.mocks';
import { HeaderComponent } from './core/components/header/header.component';
import { SideNavComponent } from './core/components/side-nav/side-nav.component';

@Component({
  selector: 'atlas-header',
  template: '',
})
class MockHeaderComponent {}

@Component({
  selector: 'atlas-side-nav',
  template: '',
})
class MockSideNavComponent {}

describe('AppComponent', () => {
  let component: AppComponent;
  let fixture: ComponentFixture<AppComponent>;
  let authenticated$: Subject<boolean>;

  beforeEach(() => {
    // Mocking
    authenticated$ = new Subject<boolean>();
    authServiceMock.initAuth.mockReturnValue(authenticated$);

    // Config
    TestBed.configureTestingModule({
      providers: [
        provideZonelessChangeDetection(),
        provideRouter([]),
        { provide: AuthService, useValue: authServiceMock },
        {
          provide: SwUpdate,
          useValue: {},
        },
      ],
    }).overrideComponent(AppComponent, {
      remove: { imports: [HeaderComponent, SideNavComponent] },
      add: { imports: [MockHeaderComponent, MockSideNavComponent] },
    });

    // Arrangement
    fixture = TestBed.createComponent(AppComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should render the shell once authentication is initialised', async () => {
    expect(fixture.nativeElement.querySelector('atlas-header')).toBeNull();

    authenticated$.next(true);
    await fixture.whenStable();

    expect(fixture.nativeElement.querySelector('atlas-header')).toBeTruthy();
    expect(fixture.nativeElement.querySelector('atlas-side-nav')).toBeTruthy();
  });

  it('should serialize date correctly', () => {
    const result = new Date('2029-06-01').toISOString();
    expect(result).toBe('2029-06-01');
  });
});
