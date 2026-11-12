import { ChangeDetectorRef, Component, inject, input } from '@angular/core';
import { AtlasLabelFieldComponent } from '@atlas/form';
import { TextFieldComponent } from '../../../../core/form-components/text-field/text-field.component';
import { TimetableFieldNumberSelectComponent } from '../../../../core/form-components/ttfn-select/timetable-field-number-select.component';
import { TranslatePipe } from '@ngx-translate/core';
import { TransportCompanySelectComponent } from '../../../../core/form-components/tu-select/transport-company-select.component';
import { FormGroup } from '@angular/forms';
import { StatementDetailFormGroup } from '../statement-detail/statement-detail-form-group';
import { TimetableFieldNumber, TimetableHearingStatementV2, TransportCompany } from '../../../../api';
import { TimetableHearingStatementInternalService } from '../../../../api/service/tth/timetable-hearing-statement-internal.service';

@Component({
  selector: 'atlas-statement-data',
  imports: [
    AtlasLabelFieldComponent,
    TextFieldComponent,
    TimetableFieldNumberSelectComponent,
    TranslatePipe,
    TransportCompanySelectComponent,
  ],
  templateUrl: './statement-data.component.html',
  styleUrls: ['./statement-data.component.scss'],
})
export class StatementDataComponent {
  readonly form = input.required<FormGroup<StatementDetailFormGroup>>();
  readonly statement = input.required<TimetableHearingStatementV2>();
  readonly isNew = input<boolean>();

  private readonly timetableHearingStatementsService = inject(TimetableHearingStatementInternalService);
  private readonly changeDetectorRef = inject(ChangeDetectorRef);

  ttfnSelectionChanged(newTtfn?: TimetableFieldNumber) {
    if (newTtfn) {
      this.timetableHearingStatementsService
        .getResponsibleTransportCompanies(newTtfn.ttfnid!, this.form().value.timetableYear! - 1)
        .subscribe((result: TransportCompany[]) => {
          this.form().controls.responsibleTransportCompanies.setValue(result);
          // The shared tu-select is still ChangeDetectionStrategy.Eager and swaps its options observable
          // inside a valueChanges subscription; this async update would not be rendered without marking.
          // Remove once the shared form components are OnPush (zoneless plan, step 3a).
          this.changeDetectorRef.markForCheck();
        });
    }
  }
}
