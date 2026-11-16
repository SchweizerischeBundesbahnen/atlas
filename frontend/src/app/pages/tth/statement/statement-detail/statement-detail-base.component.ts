import { ActivatedRoute, Router } from '@angular/router';
import { computed, inject, signal } from '@angular/core';
import { disabled, form } from '@angular/forms/signals';
import { TimetableHearingStatementInternalService } from '../../../../api/service/tth/timetable-hearing-statement-internal.service';
import { HearingStatus, TimetableHearingStatementV2 } from '../../../../api';
import { Pages } from '../../../pages';
import { FileDownloadService } from '../../../../core/components/file-upload/file/file-download.service';
import { FormValidators } from '../../../../core/validation/form-validators.service';
import {
  STATEMENT_CANTON_TRANSFER_COMMENT_MAX_LENGTH,
  STATEMENT_SENDER_CITY_MAX_LENGTH,
  STATEMENT_SENDER_MAX_LENGTH,
  STATEMENT_SENDER_ZIP_MAX,
  STATEMENT_SENDER_ZIP_MIN,
  STATEMENT_STOP_PLACE_MAX_LENGTH,
  STATEMENT_TEXT_MAX_LENGTH,
  STATEMENT_TOPIC_MAX_LENGTH,
  StatementDetailForm,
  StatementDetailFormModel,
} from './statement-detail-form';

export abstract class StatementDetailBaseComponent {
  protected readonly router = inject(Router);
  protected readonly route = inject(ActivatedRoute);
  protected readonly timetableHearingStatementsService = inject(TimetableHearingStatementInternalService);
  private readonly formValidators = inject(FormValidators);

  readonly statement = signal<TimetableHearingStatementV2 | undefined>(undefined);
  readonly hearingStatus = signal<HearingStatus | undefined>(undefined);
  readonly isNew = signal(false);
  readonly editMode = signal(false);

  readonly formModel = signal<StatementDetailFormModel>(StatementDetailForm.toFormModel());
  readonly statementForm = form(this.formModel, (schemaPath) => {
    disabled(schemaPath, { when: () => !this.editMode() });
    disabled(schemaPath.statementStatus, { when: () => this.isNew() });

    this.formValidators.required(schemaPath.timetableYear);
    this.formValidators.required(schemaPath.statementStatus);
    this.formValidators.required(schemaPath.swissCanton);
    this.formValidators.maxLength(schemaPath.stopPlace, STATEMENT_STOP_PLACE_MAX_LENGTH);
    this.formValidators.blankOrEmptySpaceSurrounding(schemaPath.stopPlace);
    this.formValidators.required(schemaPath.statement);
    this.formValidators.maxLength(schemaPath.statement, STATEMENT_TEXT_MAX_LENGTH);
    this.formValidators.maxLength(schemaPath.anonymousStatement, STATEMENT_TEXT_MAX_LENGTH);
    this.formValidators.maxLength(schemaPath.publicComment, STATEMENT_TEXT_MAX_LENGTH);
    this.formValidators.maxLength(schemaPath.internalComment, STATEMENT_TEXT_MAX_LENGTH);
    this.formValidators.maxLength(schemaPath.cantonTransferComment, STATEMENT_CANTON_TRANSFER_COMMENT_MAX_LENGTH);
    this.formValidators.maxLength(schemaPath.topic, STATEMENT_TOPIC_MAX_LENGTH);

    const sender = schemaPath.statementSender;
    this.formValidators.maxLength(sender.firstName, STATEMENT_SENDER_MAX_LENGTH);
    this.formValidators.maxLength(sender.lastName, STATEMENT_SENDER_MAX_LENGTH);
    this.formValidators.maxLength(sender.organisation, STATEMENT_SENDER_MAX_LENGTH);
    this.formValidators.numeric(sender.zip);
    this.formValidators.numberRange(sender.zip, STATEMENT_SENDER_ZIP_MIN, STATEMENT_SENDER_ZIP_MAX);
    this.formValidators.maxLength(sender.city, STATEMENT_SENDER_CITY_MAX_LENGTH);
    this.formValidators.maxLength(sender.street, STATEMENT_SENDER_MAX_LENGTH);
    this.formValidators.atLeastOneSelected(sender.emails);
  });

  readonly dirty = computed(() => this.statementForm().dirty());
  readonly documents = computed(() => this.formModel().documents);
  readonly alreadySavedDocuments = computed(() => this.documents().map((document) => document.fileName));

  protected resetForm(statement: TimetableHearingStatementV2 | undefined) {
    this.statementForm().reset(StatementDetailForm.toFormModel(statement));
  }

  protected backToOverview() {
    this.router
      .navigate(
        [Pages.TTH.path, this.route.snapshot.params.canton.toLowerCase(), this.hearingStatus()!.toLowerCase()],
        {
          queryParams: {
            year: this.statement()?.timetableYear,
          },
        }
      )
      .then();
  }

  protected downloadFile(fileName: string) {
    this.timetableHearingStatementsService
      .getStatementDocument(this.statement()!.id!, fileName)
      .subscribe((response) => FileDownloadService.downloadFile(fileName, response));
  }
}
