import { Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';

import { Cantons } from '../../../core/cantons/Cantons';
import { Canton } from '../../../core/cantons/Canton';
import { CantonCardComponent } from './canton-card/canton-card.component';
import { OverviewToTabShareDataService } from '../overview-tab/service/overview-to-tab-share-data.service';

@Component({
  selector: 'atlas-timetable-hearing-overview',
  templateUrl: './timetable-hearing-overview.component.html',
  styleUrls: ['./timetable-hearing-overview.component.scss'],
  imports: [CantonCardComponent, RouterLink],
})
export class TimetableHearingOverviewComponent {
  private readonly overviewToTabService = inject(OverviewToTabShareDataService);

  readonly cantons: readonly Canton[] = Cantons.cantons;
  readonly swiss: Canton = Cantons.swiss;

  onCantonCardClick(cantonShort: string): void {
    this.overviewToTabService.setCantonShort(cantonShort);
  }
}
