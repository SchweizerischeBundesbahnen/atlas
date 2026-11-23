import { ComponentFixture, TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vitest';
import { UserComponent } from './user.component';
import { AuthService } from '../../auth/auth.service';
import { By } from '@angular/platform-browser';
import { adminUserServiceMock, authServiceMock, translateServiceProvider } from '../../../app.testing.mocks';
import { UserService } from '../../auth/user/user.service';
import { provideZonelessChangeDetection } from '@angular/core';
import { ReplaySubject } from 'rxjs';

describe('UserComponent', () => {
  let component: UserComponent;
  let fixture: ComponentFixture<UserComponent>;
  let userChanged: ReplaySubject<void>;

  beforeEach(() => {
    // Mocking
    userChanged = new ReplaySubject<void>(1);

    // Config
    TestBed.configureTestingModule({
      providers: [
        provideZonelessChangeDetection(),
        translateServiceProvider,
        { provide: AuthService, useValue: authServiceMock },
        { provide: UserService, useValue: { ...adminUserServiceMock, userChanged } },
      ],
    });

    // Arrangement
    fixture = TestBed.createComponent(UserComponent);
    component = fixture.componentInstance;
    component.init();
  });

  describe('Component Rendering', () => {
    it('should create', () => {
      expect(component).toBeTruthy();
    });

    it('should render username on the title', () => {
      fixture.detectChanges();
      expect(fixture.nativeElement.querySelector('button').title).toContain('Test');
    });

    it('should logout', () => {
      // Open user menu
      fixture.detectChanges();
      const usermenuOpenButton = fixture.debugElement.query(By.css('button'));
      usermenuOpenButton.nativeElement.click();

      // Logout
      const logoutButton = fixture.debugElement.query(By.css('#logout'));
      logoutButton.nativeElement.click();

      expect(authServiceMock.logout).toHaveBeenCalled();
    });

    it('should login', () => {
      component.isLoggedIn.set(false);
      fixture.detectChanges();

      // Login
      const loginButton = fixture.debugElement.query(By.css('#login'));
      loginButton.nativeElement.click();

      expect(authServiceMock.login).toHaveBeenCalled();
    });

    it('should render user once userChanged emits', async () => {
      component.isLoggedIn.set(false);
      await fixture.whenStable();
      expect(fixture.debugElement.query(By.css('#login'))).toBeTruthy();

      userChanged.next();
      await fixture.whenStable();

      expect(fixture.debugElement.query(By.css('#login'))).toBeNull();
      expect(fixture.nativeElement.querySelector('[data-cy="user-name"]').textContent.trim()).toBe('Test');
    });
  });

  describe('Component logic', () => {
    it('should extract username', () => {
      expect(component.userName()).toBe('Test');
    });

    it('should return null when name is null', () => {
      component.user.set(undefined);
      expect(component.userName()).toBeUndefined();
    });

    it('should return user name if no (', () => {
      const result = component.removeDepartment('ATLAS / LIDI / FPFN Admin User');
      expect(result).toBe('ATLAS / LIDI / FPFN Admin User');
    });

    it('should return part before (', () => {
      const result = component.removeDepartment('Lastname Firstname (TEST-DEP)');
      expect(result).toBe('Lastname Firstname');
    });
  });
});
