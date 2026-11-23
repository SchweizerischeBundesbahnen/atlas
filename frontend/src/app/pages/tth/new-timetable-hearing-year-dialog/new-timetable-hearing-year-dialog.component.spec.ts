import { provideZonelessChangeDetection } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it, type Mocked, vi } from 'vitest';
import { AppTestingModule } from '../../../app.testing.module';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { By } from '@angular/platform-browser';
import { NewTimetableHearingYearDialogComponent } from './new-timetable-hearing-year-dialog.component';
import { TimetableHearingYear } from '../../../api';
import moment from 'moment/moment';
import { of } from 'rxjs';
import { TranslatePipe } from '@ngx-translate/core';
import { TimetableHearingYearInternalService } from '../../../api/service/tth/timetable-hearing-year-internal.service';
import { NotificationService } from '../../../core/notification/notification.service';

const mockTimetableHearingYearsService: Mocked<
  Pick<TimetableHearingYearInternalService, 'getHearingYears' | 'createHearingYear'>
> = {
  getHearingYears: vi.fn(),
  createHearingYear: vi.fn(),
};

describe('NewTimetableHearingYearDialogComponent', () => {
  let newTimetableHearingYearDialogComponent: NewTimetableHearingYearDialogComponent;
  let fixture: ComponentFixture<NewTimetableHearingYearDialogComponent>;

  const currentYear = getCurrentYear();

  const getTimetableHearingYears = function (): TimetableHearingYear[] {
    const currentTTHY: TimetableHearingYear = {
      timetableYear: currentYear,
      hearingStatus: 'ACTIVE',
      hearingFrom: moment().toDate(),
      hearingTo: moment().toDate(),
    };
    const nextTTHY: TimetableHearingYear = {
      timetableYear: currentYear + 1,
      hearingStatus: 'PLANNED',
      hearingFrom: moment().toDate(),
      hearingTo: moment().toDate(),
    };
    const tthyIn2Years: TimetableHearingYear = {
      timetableYear: currentYear + 2,
      hearingStatus: 'PLANNED',
      hearingFrom: moment().toDate(),
      hearingTo: moment().toDate(),
    };
    const tthIn3Years: TimetableHearingYear = {
      timetableYear: currentYear + 3,
      hearingStatus: 'PLANNED',
      hearingFrom: moment().toDate(),
      hearingTo: moment().toDate(),
    };
    return [currentTTHY, nextTTHY, tthyIn2Years, tthIn3Years];
  };

  function getCurrentYear() {
    return new Date().getUTCFullYear();
  }

  beforeEach(() => {
    mockTimetableHearingYearsService.getHearingYears.mockReturnValue(of(getTimetableHearingYears()));
    TestBed.configureTestingModule({
      imports: [AppTestingModule, NewTimetableHearingYearDialogComponent],
      providers: [
        provideZonelessChangeDetection(),
        { provide: MAT_DIALOG_DATA, useValue: { title: 'Title' } },
        { provide: MatDialogRef, useValue: { close: vi.fn() } },
        {
          provide: TimetableHearingYearInternalService,
          useValue: mockTimetableHearingYearsService,
        },
        TranslatePipe,
      ],
    });
  });

  beforeEach(() => {
    fixture = TestBed.createComponent(NewTimetableHearingYearDialogComponent);
    newTimetableHearingYearDialogComponent = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create dialog with title, dropdown, formDateRange and matDialogActions', () => {
    expect(newTimetableHearingYearDialogComponent).toBeTruthy();

    const title = fixture.debugElement.query(By.css('h1'));
    expect(title.nativeElement.textContent).to.contain('TTH.NEW_YEAR.DIALOG.NEW_PLAN_TIMETABLE');

    const dropdownLabel = fixture.debugElement.query(By.css('atlas-label-field'));
    expect(dropdownLabel.nativeElement).toBeTruthy();

    const dropdownSelect = fixture.debugElement.query(By.css('mat-select'));
    expect(dropdownSelect.nativeElement).toBeTruthy();

    const formDateRange = fixture.debugElement.query(By.css('atlas-date-range'));
    expect(formDateRange.nativeElement).toBeTruthy();

    const matDialogActions = fixture.debugElement.query(By.css('mat-dialog-actions'));
    expect(matDialogActions.nativeElement).toBeTruthy();
  });

  it('should convert the typed form dates when creating a hearing year', () => {
    const timetableYear = newTimetableHearingYearDialogComponent.YEAR_OPTIONS()[0];
    const hearingFrom = moment([timetableYear - 1, 4, 1]);
    const hearingTo = hearingFrom.clone().add(14, 'days');
    newTimetableHearingYearDialogComponent.formModel.set({ timetableYear, validFrom: hearingFrom, validTo: hearingTo });
    const expectedYear: TimetableHearingYear = {
      timetableYear,
      hearingFrom: hearingFrom.toDate(),
      hearingTo: hearingTo.toDate(),
    };
    mockTimetableHearingYearsService.createHearingYear.mockReturnValue(of(expectedYear));
    vi.spyOn(TestBed.inject(NotificationService), 'success').mockImplementation(() => {});

    newTimetableHearingYearDialogComponent.createNewTimetableHearingYear();

    expect(mockTimetableHearingYearsService.createHearingYear).toHaveBeenCalledExactlyOnceWith(expectedYear);
    expect(TestBed.inject(MatDialogRef).close).toHaveBeenCalledExactlyOnceWith(true);
  });

  it('should get year options and default year selection', () => {
    newTimetableHearingYearDialogComponent.initOverviewOfferedYears();
    expect(newTimetableHearingYearDialogComponent.YEAR_OPTIONS()).toEqual([
      currentYear + 4,
      currentYear + 5,
      currentYear + 6,
      currentYear + 7,
      currentYear + 8,
    ]);
    expect(newTimetableHearingYearDialogComponent.formModel().timetableYear).toEqual(currentYear + 4);
  });

  it('should get active year', () => {
    const timetableHearingYears: TimetableHearingYear[] = getTimetableHearingYears();
    expect(newTimetableHearingYearDialogComponent.getActiveYear(timetableHearingYears)).toEqual(currentYear);
  });

  it('should get all planned and archived years', () => {
    const timetableHearingYears: TimetableHearingYear[] = getTimetableHearingYears();
    expect(newTimetableHearingYearDialogComponent.getAllPlanedAndArchivedYears(timetableHearingYears)).toEqual([
      timetableHearingYears[1],
      timetableHearingYears[2],
      timetableHearingYears[3],
    ]);
  });

  it('should validate that the year is planned or archived', () => {
    const timetableHearingYears: TimetableHearingYear[] = getTimetableHearingYears();
    expect(
      newTimetableHearingYearDialogComponent.isYearAlreadyPlannedOrArchived(currentYear + 1, timetableHearingYears)
    ).toBe(true);
  });

  it('should validate that the year is neither planned nor archived', () => {
    const timetableHearingYears: TimetableHearingYear[] = getTimetableHearingYears();
    expect(
      newTimetableHearingYearDialogComponent.isYearAlreadyPlannedOrArchived(currentYear + 4, timetableHearingYears)
    ).toBe(false);
  });

  it('should calculate proposed years', () => {
    const timetableHearingYears: TimetableHearingYear[] = getTimetableHearingYears();
    expect(newTimetableHearingYearDialogComponent.calculateProposedYears(currentYear, timetableHearingYears)).toEqual([
      currentYear + 4,
      currentYear + 5,
      currentYear + 6,
      currentYear + 7,
      currentYear + 8,
    ]);
  });

  it('should require hearing dates in the year before the timetable year', () => {
    newTimetableHearingYearDialogComponent.formModel.set({
      timetableYear: 2024,
      validFrom: moment('01.06.2022', 'DD.MM.YYYY'),
      validTo: moment('30.06.2022', 'DD.MM.YYYY'),
    });

    const form = newTimetableHearingYearDialogComponent.form;
    expect(
      form
        .validFrom()
        .errors()
        .map((error) => error.kind)
    ).toEqual(['oneYearBefore']);
    expect(
      form
        .validTo()
        .errors()
        .map((error) => error.kind)
    ).toEqual(['oneYearBefore']);
  });

  it('should accept hearing dates in the year before the timetable year', () => {
    newTimetableHearingYearDialogComponent.formModel.set({
      timetableYear: 2023,
      validFrom: moment('01.06.2022', 'DD.MM.YYYY'),
      validTo: moment('30.06.2022', 'DD.MM.YYYY'),
    });

    expect(newTimetableHearingYearDialogComponent.form().valid()).toBe(true);
  });
});
