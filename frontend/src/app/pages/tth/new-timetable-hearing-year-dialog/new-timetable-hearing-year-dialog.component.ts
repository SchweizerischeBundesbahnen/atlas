import { Component, inject, OnInit, signal } from '@angular/core';
import { MAT_DIALOG_DATA, MatDialogActions, MatDialogClose, MatDialogRef } from '@angular/material/dialog';
import { NewTimetableHearingYearDialogData } from './model/new-timetable-hearing-year-dialog.data';
import { HearingStatus, TimetableHearingYear } from '../../../api';
import { NotificationService } from '../../../core/notification/notification.service';
import { DialogService } from '../../../core/components/dialog/dialog.service';
import { Moment } from 'moment';
import { Subject } from 'rxjs';
import { takeUntil } from 'rxjs/operators';
import { TthUtils } from '../util/tth-utils';
import { TimetableHearingYearInternalService } from '../../../api/service/tth/timetable-hearing-year-internal.service';
import { AtlasLabelFieldComponent, AtlasSelectComponent } from '@atlas/form';
import { AtlasDateRangeComponent } from '../../../core/form-components/atlas-date-range/atlas-date-range.component';
import { TranslatePipe, TranslateService } from '@ngx-translate/core';
import { form, SchemaPath, validate } from '@angular/forms/signals';
import { FormValidators } from '../../../core/validation/form-validators.service';

export interface NewTimetableHearingYearFormModel {
  timetableYear: number | null;
  validFrom: Moment | null;
  validTo: Moment | null;
}

@Component({
  selector: 'atlas-tthdialog',
  templateUrl: './new-timetable-hearing-year-dialog.component.html',
  imports: [
    MatDialogClose,
    AtlasLabelFieldComponent,
    AtlasSelectComponent,
    AtlasDateRangeComponent,
    MatDialogActions,
    TranslatePipe,
  ],
  providers: [TranslatePipe],
})
export class NewTimetableHearingYearDialogComponent implements OnInit {
  private readonly formValidators = inject(FormValidators);
  private readonly translateService = inject(TranslateService);

  readonly formModel = signal<NewTimetableHearingYearFormModel>({
    timetableYear: null,
    validFrom: null,
    validTo: null,
  });
  readonly form = form(this.formModel, (schemaPath) => {
    this.formValidators.required(schemaPath.timetableYear);
    this.formValidators.required(schemaPath.validFrom);
    this.formValidators.required(schemaPath.validTo);
    this.formValidators.validToAfterOrEqualValidFrom(schemaPath);
    this.inYearBeforeTimetableYear(schemaPath.validFrom, schemaPath.timetableYear);
    this.inYearBeforeTimetableYear(schemaPath.validTo, schemaPath.timetableYear);
  });
  readonly YEAR_OPTIONS = signal<number[]>([]);
  readonly saveEnabled = signal(true);

  private readonly ngUnsubscribe = new Subject<void>();

  protected readonly EXAMPLE_DATE_FROM = '01.01.2023';
  protected readonly EXAMPLE_DATE_UNTIL = '31.12.2023';

  public readonly data: NewTimetableHearingYearDialogData = inject(MAT_DIALOG_DATA);
  private readonly dialogRef = inject(MatDialogRef<NewTimetableHearingYearDialogComponent, boolean>);
  private readonly timetableHearingYearsService = inject(TimetableHearingYearInternalService);
  private readonly notificationService = inject(NotificationService);
  private readonly dialogService = inject(DialogService);

  ngOnInit(): void {
    this.initOverviewOfferedYears();
  }

  initOverviewOfferedYears() {
    this.timetableHearingYearsService
      .getHearingYears([HearingStatus.Active, HearingStatus.Planned, HearingStatus.Archived])
      .pipe(takeUntil(this.ngUnsubscribe))
      .subscribe((timetableHearingYears) => {
        const sortedTimetableHearingYears = TthUtils.sortByTimetableHearingYear(timetableHearingYears, false);
        if (sortedTimetableHearingYears) {
          const activeYear = this.getActiveYear(sortedTimetableHearingYears);
          const plannedAndArchivedYears = this.getAllPlanedAndArchivedYears(sortedTimetableHearingYears);
          const proposedYears = this.calculateProposedYears(activeYear, plannedAndArchivedYears);
          this.YEAR_OPTIONS.set(proposedYears);
          this.formModel.update((model) => ({ ...model, timetableYear: proposedYears[0] ?? null }));
        }
      });
  }

  createNewTimetableHearingYear() {
    this.saveEnabled.set(false);
    this.form().markAsTouched();
    if (this.form().valid()) {
      const { timetableYear, validFrom, validTo } = this.formModel();
      const timetableHearingYear: TimetableHearingYear = {
        timetableYear: timetableYear!,
        hearingFrom: validFrom!.toDate(),
        hearingTo: validTo!.toDate(),
      };
      this.timetableHearingYearsService
        .createHearingYear(timetableHearingYear)
        .pipe(takeUntil(this.ngUnsubscribe))
        .subscribe({
          next: () => {
            this.notificationService.success('TTH.NEW_YEAR.DIALOG.NOTIFICATION_SUCCESS');
            this.dialogRef.close(true);
          },
          error: () => this.saveEnabled.set(true),
        });
    } else {
      this.saveEnabled.set(true);
    }
  }

  getActiveYear(timetableHearingYears: Array<TimetableHearingYear>): number {
    const timetableHearingYear = timetableHearingYears.find((thy) => {
      return thy.hearingStatus === HearingStatus.Active;
    });
    if (!timetableHearingYear) {
      return new Date().getFullYear();
    }
    return timetableHearingYear.timetableYear;
  }

  getAllPlanedAndArchivedYears(timetableHearingYears: Array<TimetableHearingYear>): Array<TimetableHearingYear> {
    return timetableHearingYears.filter(
      (year) => year.hearingStatus === HearingStatus.Planned || year.hearingStatus === HearingStatus.Archived
    );
  }

  calculateProposedYears(
    activeYear: number,
    plannedAndArchivedHearingYears: Array<TimetableHearingYear>
  ): Array<number> {
    const proposedYears: number[] = [];
    let counter = 1;
    while (proposedYears.length < 5) {
      const proposedYear = activeYear + counter;
      if (!this.isYearAlreadyPlannedOrArchived(proposedYear, plannedAndArchivedHearingYears)) {
        proposedYears.push(proposedYear);
      }
      counter++;
    }
    return proposedYears;
  }

  isYearAlreadyPlannedOrArchived(proposedYear: number, timetableHearingYears: Array<TimetableHearingYear>): boolean {
    return timetableHearingYears.filter((year) => year.timetableYear === proposedYear).length > 0;
  }

  closeDialog() {
    this.dialogService.confirmLeave().subscribe((confirm) => {
      if (confirm) {
        this.dialogRef.close();
      }
    });
  }

  private inYearBeforeTimetableYear(path: SchemaPath<Moment | null>, timetableYearPath: SchemaPath<number | null>) {
    validate(path, ({ value, valueOf }) => {
      const timetableYear = valueOf(timetableYearPath);
      const date = value();
      if (timetableYear && date && date.year() !== timetableYear - 1) {
        return {
          kind: 'oneYearBefore',
          message: this.translateService.instant('VALIDATION.ONE_YEAR_BEFORE', { number: timetableYear - 1 }),
        };
      }
      return null;
    });
  }
}
