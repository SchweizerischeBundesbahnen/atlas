import { Component, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { AuthService } from '../../auth/auth.service';
import { ApplicationRole, ApplicationType, Permission } from '../../../api';
import { UserService } from '../../auth/user/user.service';
import { User } from '../../auth/user/user';
import { MatButton } from '@angular/material/button';
import { MatMenu, MatMenuTrigger } from '@angular/material/menu';
import { TranslatePipe } from '@ngx-translate/core';
import { Router } from '@angular/router';
import { Pages } from '../../../pages/pages';

@Component({
  selector: 'atlas-user',
  templateUrl: './user.component.html',
  styleUrls: ['./user.component.scss'],
  imports: [MatButton, MatMenuTrigger, MatMenu, TranslatePipe],
  providers: [TranslatePipe],
})
export class UserComponent {
  private readonly router = inject(Router);
  private readonly userService = inject(UserService);
  private readonly authService = inject(AuthService);

  readonly user = signal<User | undefined>(undefined);
  readonly userName = computed(() => this.removeDepartment(this.user()?.name));
  readonly isLoggedIn = signal(false);
  readonly isAdmin = signal(false);
  readonly permissions = signal<Permission[] | undefined>(undefined);

  constructor() {
    this.userService.userChanged.pipe(takeUntilDestroyed()).subscribe(() => this.init());
  }

  init() {
    this.isLoggedIn.set(this.userService.loggedIn);
    if (this.isLoggedIn()) {
      this.user.set(this.userService.currentUser);
      this.loadPermissions();
    }
  }

  removeDepartment(username?: string) {
    const departmentStart = '(';
    if (!username?.includes(departmentStart)) {
      return username;
    }
    return username?.substring(0, username.indexOf(departmentStart)).trim();
  }

  loadPermissions() {
    this.isAdmin.set(this.userService.isAdmin);
    this.permissions.set(
      this.userService.permissions.filter(
        (permission) =>
          !(permission.application === ApplicationType.TimetableHearing && permission.role === ApplicationRole.Reader)
      )
    );
  }

  login(): void {
    this.authService.login();
  }

  logout() {
    this.authService.logout();
  }

  goToProfile() {
    this.router.navigate([Pages.USER_PROFILE.path]).then();
  }
}
