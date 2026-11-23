import { Component, OnInit, inject, signal } from '@angular/core';
import { MAT_DIALOG_DATA, MatDialogClose, MatDialogRef } from '@angular/material/dialog';

import { take } from 'rxjs';
import { TranslatePipe } from '@ngx-translate/core';

import { TimetableHearingYear } from '../../../api';
import { NotificationService } from '../../../core/notification/notification.service';
import { TimetableHearingYearInternalService } from '../../../api/service/tth/timetable-hearing-year-internal.service';
import { AtlasSlideToggleComponent } from '../../../core/form-components/atlas-slide-toggle/atlas-slide-toggle.component';
import { AtlasButtonComponent } from '../../../core/components/button/atlas-button.component';

export type ManageTthView = 'loading' | 'manage' | 'closeTimetableHearing';

@Component({
  selector: 'atlas-dialog-manage-tth',
  templateUrl: './dialog-manage-tth.component.html',
  styleUrls: ['./dialog-manage-tth.component.scss'],
  imports: [MatDialogClose, AtlasSlideToggleComponent, AtlasButtonComponent, TranslatePipe],
})
export class DialogManageTthComponent implements OnInit {
  private readonly year: number = inject(MAT_DIALOG_DATA);
  private readonly timetableHearingYearsService = inject(TimetableHearingYearInternalService);
  private readonly notificationService = inject(NotificationService);
  private readonly dialogRef = inject(MatDialogRef<DialogManageTthComponent, boolean>);

  readonly statementCreatableExternalSliderValue = signal(false);
  readonly statementCreatableInternalSliderValue = signal(false);
  readonly statementEditableSliderValue = signal(false);

  readonly currentView = signal<ManageTthView>('loading');
  readonly actionButtonsDisabled = signal(false);

  private timetableHearingYear?: TimetableHearingYear;

  ngOnInit(): void {
    this.currentView.set('loading');
    this.timetableHearingYearsService
      .getHearingYear(this.year)
      .pipe(take(1))
      .subscribe({
        next: (year) => {
          this.timetableHearingYear = year;
          this.statementCreatableExternalSliderValue.set(!!year.statementCreatableExternal);
          this.statementCreatableInternalSliderValue.set(!!year.statementCreatableInternal);
          this.statementEditableSliderValue.set(!!year.statementEditable);
          this.currentView.set('manage');
        },
        error: (err) => {
          this.dialogRef.close(true);
          this.notificationService.error(err);
        },
      });
  }

  handleManageViewCancelClick(): void {
    this.dialogRef.close();
  }

  handleSaveAndCloseClick(): void {
    const timetableHearingYear = this.timetableHearingYear;
    if (!timetableHearingYear) {
      throw new Error('TimetableHearingYear should be defined here');
    }

    this.actionButtonsDisabled.set(true);

    timetableHearingYear.statementCreatableExternal = this.statementCreatableExternalSliderValue();
    timetableHearingYear.statementCreatableInternal = this.statementCreatableInternalSliderValue();
    timetableHearingYear.statementEditable = this.statementEditableSliderValue();

    this.timetableHearingYearsService
      .updateTimetableHearingSettings(this.year, timetableHearingYear)
      .pipe(take(1))
      .subscribe({
        next: () => {
          this.dialogRef.close(true);
          this.notificationService.success('TTH.MANAGE_TIMETABLE_HEARING.SUCCESSFUL_SAVE_NOTIFICATION');
        },
        error: (err) => {
          this.dialogRef.close();
          this.notificationService.error(err);
        },
      });
  }

  handleManageViewTthCloseClick(): void {
    this.currentView.set('closeTimetableHearing');
  }

  handleCloseViewCancelClick(): void {
    this.currentView.set('manage');
  }

  handleCloseViewTthCloseClick(): void {
    this.actionButtonsDisabled.set(true);
    this.timetableHearingYearsService
      .closeTimetableHearingYear(this.year)
      .pipe(take(1))
      .subscribe({
        next: () => {
          this.dialogRef.close(true);
          this.notificationService.success('TTH.CLOSE_TIMETABLE_HEARING.SUCCESSFUL_CLOSE_NOTIFICATION');
        },
        error: (err) => {
          this.dialogRef.close();
          this.notificationService.error(err);
        },
      });
  }
}
