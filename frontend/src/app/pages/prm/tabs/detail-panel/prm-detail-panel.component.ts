import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { DateRange } from '../../../../core/versioning/date-range';
import { DateRangeTextComponent } from '../../../../core/versioning/date-range-text/date-range-text.component';
import { SloidContainerComponent } from '../../../../core/sloid-container/sloid-container.component';

@Component({
  selector: 'atlas-prm-detail-panel',
  templateUrl: './prm-detail-panel.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [DateRangeTextComponent, SloidContainerComponent],
})
export class PrmDetailPanelComponent {
  readonly isNew = input(false);

  readonly selectedVersion = input<{
    sloid?: string;
  }>(undefined!);

  readonly maxValidity = input<DateRange>(undefined!);
}
