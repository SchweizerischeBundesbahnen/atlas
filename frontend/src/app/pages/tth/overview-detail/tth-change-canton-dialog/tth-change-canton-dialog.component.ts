import { Component, inject, signal } from '@angular/core';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { NgOptimizedImage } from '@angular/common';
import { form } from '@angular/forms/signals';
import { AtlasSelectComponent } from '@atlas/form';
import { NotificationService } from '../../../../core/notification/notification.service';
import { ChangeCantonData } from './model/change-canton-data';
import { TimetableHearingStatementInternalService } from '../../../../api/service/tth/timetable-hearing-statement-internal.service';
import { BaseChangeDialogComponent } from '../base-change-dialog/base-change-dialog.component';
import { Cantons } from '../../../../core/cantons/Cantons';
import { SwissCanton } from '../../../../api';
import { FormValidators } from '../../../../core/validation/form-validators.service';

export const CANTON_CHANGE_COMMENT_MAX_LENGTH = 280;

interface ChangeCantonFormModel {
  cantonChangeComment: string;
  swissCanton: SwissCanton | null;
}

@Component({
  selector: 'atlas-tth-change-canton-dialog',
  templateUrl: './tth-change-canton-dialog.component.html',
  imports: [BaseChangeDialogComponent, AtlasSelectComponent, NgOptimizedImage],
})
export class TthChangeCantonDialogComponent {
  protected readonly dialogRef = inject(MatDialogRef<TthChangeCantonDialogComponent>);
  private readonly data: ChangeCantonData = inject(MAT_DIALOG_DATA);
  private readonly notificationService = inject(NotificationService);
  private readonly timetableHearingStatementsServiceV2 = inject(TimetableHearingStatementInternalService);
  private readonly formValidators = inject(FormValidators);

  protected readonly maxChars = String(CANTON_CHANGE_COMMENT_MAX_LENGTH);
  readonly formModel = signal<ChangeCantonFormModel>({
    cantonChangeComment: '',
    swissCanton: this.data.swissCanton ?? null,
  });
  readonly changeCantonForm = form(this.formModel, (schemaPath) => {
    this.formValidators.maxLength(schemaPath.cantonChangeComment, CANTON_CHANGE_COMMENT_MAX_LENGTH);
    this.formValidators.required(schemaPath.swissCanton);
  });
  readonly showSwissCantonDropdown = !!this.data.swissCanton;

  readonly CANTON_DROPDOWN_OPTIONS_WITHOUT_SWISS: SwissCanton[] = Cantons.cantons.map((canton) => canton.enumCanton!);
  readonly cantonShort = (swissCanton: SwissCanton) => Cantons.fromSwissCanton(swissCanton)!.short;

  onClick() {
    this.changeCantonForm().markAsTouched();
    if (this.changeCantonForm().invalid()) {
      return;
    }
    const { cantonChangeComment, swissCanton } = this.formModel();
    this.timetableHearingStatementsServiceV2
      .updateHearingCanton({
        ids: this.data.tths.map((value) => Number(value.id)),
        comment: cantonChangeComment || undefined,
        swissCanton: swissCanton!,
      })
      .subscribe(() => {
        this.notificationService.success('TTH.NOTIFICATION.CANTON_CHANGE.SUCCESS');
        this.dialogRef.close(true);
      });
  }
}
