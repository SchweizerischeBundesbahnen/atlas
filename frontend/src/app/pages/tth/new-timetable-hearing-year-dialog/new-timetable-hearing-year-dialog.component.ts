import { Component, inject, OnInit, signal } from '@angular/core';
import { MAT_DIALOG_DATA, MatDialogActions, MatDialogClose, MatDialogRef } from '@angular/material/dialog';
import { NewTimetableHearingYearDialogData } from './model/new-timetable-hearing-year-dialog.data';
import { HearingStatus, TimetableHearingYear } from '../../../api';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { AtlasFieldLengthValidator } from '../../../core/validation/field-lengths/atlas-field-length-validator';
import { AtlasCharsetsValidator } from '../../../core/validation/charsets/atlas-charsets-validator';
import { DateRangeValidator } from '../../../core/validation/date-range/date-range-validator';
import { ValidationService } from '../../../core/validation/validation.service';
import { NewTimetableHearingYearFormGroup } from './model/new-timetable-hearing-year-form-group';
import { NotificationService } from '../../../core/notification/notification.service';
import { DialogService } from '../../../core/components/dialog/dialog.service';
import { Moment } from 'moment';
import { identity, Subject } from 'rxjs';
import { takeUntil } from 'rxjs/operators';
import { NewHearingYearValidator } from './new-hearing-year-validator';
import { TthUtils } from '../util/tth-utils';
import { TimetableHearingYearInternalService } from '../../../api/service/tth/timetable-hearing-year-internal.service';
import { AtlasLabelFieldComponent } from '@atlas/form';
import { SelectComponent } from '../../../core/form-components/select/select.component';
import { DateRangeComponent } from '../../../core/form-components/date-range/date-range.component';
import { TranslatePipe } from '@ngx-translate/core';

@Component({
  selector: 'atlas-tthdialog',
  templateUrl: './new-timetable-hearing-year-dialog.component.html',
  imports: [
    ReactiveFormsModule,
    MatDialogClose,
    AtlasLabelFieldComponent,
    SelectComponent,
    DateRangeComponent,
    MatDialogActions,
    TranslatePipe,
  ],
  providers: [TranslatePipe],
})
export class NewTimetableHearingYearDialogComponent implements OnInit {
  protected readonly identity = identity;

  form = new FormGroup<NewTimetableHearingYearFormGroup>(
    {
      timetableYear: new FormControl(2000, [
        Validators.required,
        AtlasFieldLengthValidator.length_50,
        AtlasCharsetsValidator.sid4pt,
      ]),
      hearingFrom: new FormControl<Moment | null>(null, [Validators.required]),
      hearingTo: new FormControl<Moment | null>(null, [Validators.required]),
    },
    [
      DateRangeValidator.fromGreaterThenTo('hearingFrom', 'hearingTo'),
      NewHearingYearValidator.fromAndToOneYearBefore('timetableYear', 'hearingFrom', 'hearingTo'),
    ]
  );
  readonly YEAR_OPTIONS = signal<number[]>([]);
  readonly defaultYearSelection = signal<number | undefined>(undefined);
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
          this.defaultYearSelection.set(proposedYears[0]);
        }
      });
  }

  createNewTimetableHearingYear() {
    this.saveEnabled.set(false);
    ValidationService.validateForm(this.form);
    if (this.form.valid) {
      const { timetableYear, hearingFrom, hearingTo } = this.form.value;
      const timetableHearingYear: TimetableHearingYear = {
        timetableYear: timetableYear!,
        hearingFrom: hearingFrom!.toDate(),
        hearingTo: hearingTo!.toDate(),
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
}
