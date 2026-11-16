import { Component, inject, input } from '@angular/core';
import { FieldTree } from '@angular/forms/signals';
import { AtlasLabelFieldComponent, AtlasTextFieldComponent } from '@atlas/form';
import { TranslatePipe } from '@ngx-translate/core';
import { AtlasTuSelectComponent } from '../../../../core/form-components/atlas-tu-select/atlas-tu-select.component';
import { AtlasTtfnSelectComponent } from '../../../../core/form-components/atlas-ttfn-select/atlas-ttfn-select.component';
import { StatementDetailFormModel } from '../statement-detail/statement-detail-form';
import { TimetableHearingStatementV2 } from '../../../../api';
import { TimetableHearingStatementInternalService } from '../../../../api/service/tth/timetable-hearing-statement-internal.service';

@Component({
  selector: 'atlas-statement-data',
  imports: [
    AtlasLabelFieldComponent,
    AtlasTextFieldComponent,
    AtlasTtfnSelectComponent,
    TranslatePipe,
    AtlasTuSelectComponent,
  ],
  templateUrl: './statement-data.component.html',
  styleUrls: ['./statement-data.component.scss'],
})
export class StatementDataComponent {
  readonly statementForm = input.required<FieldTree<StatementDetailFormModel>>();
  readonly statement = input<TimetableHearingStatementV2>();
  readonly isNew = input<boolean>();

  private readonly timetableHearingStatementsService = inject(TimetableHearingStatementInternalService);

  ttfnSelectionChanged(newTtfnid: string | null) {
    if (newTtfnid) {
      const statementForm = this.statementForm();
      this.timetableHearingStatementsService
        .getResponsibleTransportCompanies(newTtfnid, statementForm.timetableYear().value()! - 1)
        .subscribe((result) => statementForm.responsibleTransportCompanies().value.set(result));
    }
  }
}
