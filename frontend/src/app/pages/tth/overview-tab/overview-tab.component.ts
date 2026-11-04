import { Component, inject } from '@angular/core';
import { NgClass } from '@angular/common';
import { ActivatedRoute, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';

import { MatTabLink, MatTabNav, MatTabNavPanel } from '@angular/material/tabs';
import { TranslatePipe } from '@ngx-translate/core';

import { Pages } from '../../pages';
import { OverviewToTabShareDataService } from './service/overview-to-tab-share-data.service';
import { HearingOverviewTab } from './model/hearing-overview-tab';
import { PermissionService } from '../../../core/auth/permission/permission.service';

const CANTON_TABS: readonly HearingOverviewTab[] = [
  {
    link: Pages.TTH_STATEMENTS.path,
    title: 'TTH.TAB.STATEMENTS',
  },
  {
    link: Pages.TTH_DOSSIERS.path,
    title: 'TTH.TAB.DOSSIERS',
  },
];

const BO_TTH_TABS: readonly HearingOverviewTab[] = [
  {
    link: Pages.TTH_DOSSIERS.path,
    title: 'TTH.TAB.DOSSIERS',
  },
];

@Component({
  templateUrl: './overview-tab.component.html',
  imports: [MatTabNav, RouterLinkActive, MatTabLink, RouterLink, MatTabNavPanel, RouterOutlet, TranslatePipe, NgClass],
})
export class OverviewTabComponent {
  protected readonly route = inject(ActivatedRoute);
  private readonly overviewToTabService = inject(OverviewToTabShareDataService);
  private readonly permissionService = inject(PermissionService);

  protected readonly isHearingYearPlanned = this.overviewToTabService.isHearingYearPlanned;
  protected readonly hearingStatus = this.overviewToTabService.hearingStatus;

  readonly TABS: readonly HearingOverviewTab[] =
    this.permissionService.getTthApplicationUserType() === 'BO_TTH' ? BO_TTH_TABS : CANTON_TABS;

  constructor() {
    this.overviewToTabService.setCantonShort(this.route.snapshot.params['canton']);
  }
}
