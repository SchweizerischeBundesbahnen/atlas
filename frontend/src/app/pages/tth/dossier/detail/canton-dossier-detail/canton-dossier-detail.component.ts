import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { disabled, form } from '@angular/forms/signals';
import { DetailFormComponent } from '../../../../../core/leave-guard/leave-dirty-form-guard.service';
import { ActivatedRoute, Router } from '@angular/router';
import { TthDossier } from '../../../../../api/model/tthDossier';
import { DetailPageContainerComponent } from '../../../../../core/components/detail-page-container/detail-page-container.component';
import { DetailPageContentComponent } from '../../../../../core/components/detail-page-content/detail-page-content.component';
import { ScrollToTopDirective } from '../../../../../core/scroll-to-top/scroll-to-top.directive';
import { DetailFooterComponent } from '../../../../../core/components/detail-footer/detail-footer.component';
import {
  DOSSIER_BO_CONTACT_MAIL_MAX_LENGTH,
  DOSSIER_TEXT_MAX_LENGTH,
  DOSSIER_TOPIC_MAX_LENGTH,
  DossierDetailForm,
  DossierDetailFormModel,
} from '../dossier-detail-form';
import {
  AtlasCommentComponent,
  AtlasDateComponent,
  AtlasFieldErrorComponent,
  AtlasLabelFieldComponent,
  AtlasSelectComponent,
  AtlasTextFieldComponent,
} from '@atlas/form';
import { TranslatePipe } from '@ngx-translate/core';
import { AtlasSpacerComponent } from '../../../../../core/components/spacer/atlas-spacer.component';
import { AtlasButtonComponent } from '../../../../../core/components/button/atlas-button.component';
import {
  DetailDialogHelperService,
  SignalDetailWithCancelEdit,
} from '../../../../../core/detail/detail-dialog-helper.service';
import { DossierInternalService } from '../../../../../api/service/tth/dossier-internal.service';
import { catchError, EMPTY, forkJoin, mergeMap, of } from 'rxjs';
import { NotificationService } from '../../../../../core/notification/notification.service';
import { toNumberArrayStrict } from '../../../../../core/util/arrays';
import { StatementSelectComponent } from '../../statement-select/statement-select.component';
import { SwissCanton } from '../../../../../api';
import { TimetableHearingStatementInternalService } from '../../../../../api/service/tth/timetable-hearing-statement-internal.service';
import { UserSelectComponent } from '../../../../user-administration/user/user-select/user-select.component';
import { Cantons } from '../../../../../core/cantons/Cantons';
import { DossierStatus } from '../../../../../api/model/dossierStatus';
import { DialogService } from '../../../../../core/components/dialog/dialog.service';
import { OpenCantonDossierInMailService } from './open-canton-dossier-in-mail.service';
import { StatementSelectDialogComponent } from '../../statement-select/dialog/statement-select-dialog.component';
import { StatementSelectData } from '../../statement-select-data';
import { FormValidators } from '../../../../../core/validation/form-validators.service';

export const DOSSIER_EDITABLE_STATES = [
  DossierStatus.Added,
  DossierStatus.DossierCantonCheck,
  DossierStatus.Accepted,
  DossierStatus.Rejected,
  DossierStatus.Moved,
];

@Component({
  selector: 'atlas-dossier-detail',
  imports: [
    DetailPageContainerComponent,
    DetailPageContentComponent,
    ScrollToTopDirective,
    DetailFooterComponent,
    AtlasLabelFieldComponent,
    AtlasTextFieldComponent,
    TranslatePipe,
    AtlasSpacerComponent,
    AtlasButtonComponent,
    AtlasDateComponent,
    AtlasCommentComponent,
    StatementSelectComponent,
    AtlasFieldErrorComponent,
    UserSelectComponent,
    AtlasSelectComponent,
  ],
  providers: [OpenCantonDossierInMailService, TranslatePipe],
  templateUrl: './canton-dossier-detail.component.html',
  styleUrls: ['./canton-dossier-detail.component.scss'],
})
export class CantonDossierDetailComponent
  implements DetailFormComponent, SignalDetailWithCancelEdit<DossierDetailFormModel>, OnInit
{
  private readonly activatedRoute = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly detailHelperService = inject(DetailDialogHelperService);
  private readonly dossierInternalService = inject(DossierInternalService);
  private readonly notificationService = inject(NotificationService);
  private readonly timetableHearingStatementInternalService = inject(TimetableHearingStatementInternalService);
  private readonly dialogService = inject(DialogService);
  private readonly openDossierInMailService = inject(OpenCantonDossierInMailService);
  private readonly formValidators = inject(FormValidators);

  readonly editableStates = DOSSIER_EDITABLE_STATES;
  readonly cancelableStates = [DossierStatus.Added];
  readonly dissolvableStates = [DossierStatus.Accepted, DossierStatus.Rejected, DossierStatus.Moved];
  readonly formStatusOptions: DossierStatus[] = [DossierStatus.Accepted, DossierStatus.Rejected, DossierStatus.Moved];
  readonly textMaxChars = String(DOSSIER_TEXT_MAX_LENGTH);

  readonly emptyFormValue = DossierDetailForm.emptyFormValue;
  readonly formModel = signal<DossierDetailFormModel>(DossierDetailForm.toFormModel());
  readonly editMode = signal(false);

  readonly dossierForm = form(this.formModel, (schemaPath) => {
    disabled(schemaPath, { when: () => !this.editMode() });
    disabled(schemaPath.question, { when: () => this.hasAnswerToCanton() });
    disabled(schemaPath.boContactMail, { when: () => this.hasAnswerToCanton() });
    disabled(schemaPath.boDeadlineToAnswer, { when: () => this.hasAnswerToCanton() });
    disabled(schemaPath.answerToCanton);

    this.formValidators.required(schemaPath.topic);
    this.formValidators.maxLength(schemaPath.topic, DOSSIER_TOPIC_MAX_LENGTH);
    this.formValidators.blankOrEmptySpaceSurrounding(schemaPath.topic);
    this.formValidators.atLeastOneSelected(schemaPath.statementIds);
    this.formValidators.maxLength(schemaPath.boContactMail, DOSSIER_BO_CONTACT_MAIL_MAX_LENGTH);
    this.formValidators.atlasEmailAddress(schemaPath.boContactMail);
    this.formValidators.maxLength(schemaPath.question, DOSSIER_TEXT_MAX_LENGTH);
    this.formValidators.maxLength(schemaPath.answerToCanton, DOSSIER_TEXT_MAX_LENGTH);
    this.formValidators.maxLength(schemaPath.internalComment, DOSSIER_TEXT_MAX_LENGTH);
    this.formValidators.maxLength(schemaPath.publicComment, DOSSIER_TEXT_MAX_LENGTH);
  });

  readonly dirty = computed(() => this.dossierForm().dirty());
  readonly hasAnswerToCanton = computed(() => !!this.formModel().answerToCanton);

  readonly currentDossier = signal<TthDossier | undefined>(undefined);
  private readonly _isNew = signal(false);

  get isNew(): boolean {
    return this._isNew();
  }

  readonly swissCanton = signal<SwissCanton | undefined>(undefined);

  readonly cantonShort = computed(() => Cantons.fromSwissCanton(this.swissCanton())?.short);
  timetableHearingYear!: number;

  /** Also invoked by {@link DetailDialogHelperService} to reset the detail after cancelling an edit. */
  ngOnInit() {
    this.load();
  }

  private load() {
    const dossier: TthDossier | undefined = this.activatedRoute.snapshot.data.dossier;
    this.currentDossier.set(dossier);
    this.dossierForm().reset(DossierDetailForm.toFormModel(dossier));
    if (dossier) {
      this._isNew.set(false);
      this.editMode.set(false);
    } else {
      this._isNew.set(true);
      this.editMode.set(true);
      this.setSelectedStatements(toNumberArrayStrict(this.activatedRoute.snapshot.queryParams?.statementIds));
    }

    this.loadCantonAndYear();
  }

  private loadCantonAndYear() {
    this.timetableHearingStatementInternalService
      .getStatement(this.formModel().statementIds[0])
      .subscribe((statement) => {
        this.swissCanton.set(statement.swissCanton);
        this.timetableHearingYear = statement.timetableYear!;
      });
  }

  readonly isEditable = computed(() => {
    const dossier = this.currentDossier();
    return !!dossier && this.editableStates.includes(dossier.dossierStatus!);
  });

  setSelectedStatements(statementIds: number[]) {
    this.dossierForm.statementIds().value.set(statementIds);
    this.dossierForm.statementIds().markAsDirty();
  }

  toggleEdit() {
    if (this.editMode()) {
      this.detailHelperService.openCancelEditDialog(this);
    } else {
      this.editMode.set(true);
    }
  }

  back() {
    // Only reached outside of edit mode or after a confirmed cancel, so the leave guard must not ask again
    this.dossierForm().reset();
    this.router.navigate(['..'], { relativeTo: this.activatedRoute }).then();
  }

  save() {
    this.dossierForm().markAsTouched();
    if (this.dossierForm().invalid()) {
      return;
    }
    const dossier = DossierDetailForm.toApiModel(this.formModel(), this.swissCanton()!, this.currentDossier());
    this.editMode.set(false);
    if (this.isNew) {
      this.createDossier(dossier);
    } else {
      this.updateDossier(dossier);
    }
  }

  private createDossier(dossier: TthDossier) {
    this.dossierInternalService
      .createDossier(dossier)
      .pipe(catchError(this.handleError()))
      .subscribe((dossier) => {
        this.notificationService.success('TTH.DOSSIER.NOTIFICATION.ADD_SUCCESS');
        this.router
          .navigate(['..', dossier.id], {
            relativeTo: this.activatedRoute,
            queryParams: {},
          })
          .then(() => this.load());
      });
  }

  private updateDossier(dossier: TthDossier) {
    this.dossierInternalService
      .updateDossier(dossier)
      .pipe(catchError(this.handleError()))
      .subscribe((dossier) => {
        this.notificationService.success('TTH.DOSSIER.NOTIFICATION.EDIT_SUCCESS');
        this.goToDossier(dossier.id!);
      });
  }

  private goToDossier(dossierId: number) {
    this.router
      .navigate(['..', dossierId], {
        relativeTo: this.activatedRoute,
        queryParams: {},
      })
      .then(() => this.load());
  }

  private handleError() {
    return () => {
      this.editMode.set(true);
      return EMPTY;
    };
  }

  openAddStatementsDialog() {
    const dialogData: StatementSelectData = {
      title: 'TTH.DIALOG.STATUS_CHANGE',
      message: 'TTH.DIALOG.STATUS_CHANGE',
      cancelText: 'COMMON.CANCEL',
      confirmText: 'COMMON.APPLY',
      selectedStatements: this.formModel().statementIds,
      swissCanton: this.swissCanton()!,
      timetableHearingYear: this.timetableHearingYear,
    };

    this.dialogService
      .openDialogDataWithCustomResult<StatementSelectData, number[]>(dialogData, StatementSelectDialogComponent)
      .subscribe((selected) => {
        if (selected) {
          this.setSelectedStatements(selected);
        }
      });
  }

  readonly isSendableToBo = computed(() => {
    const model = this.formModel();
    return (
      this.currentDossier()?.dossierStatus === DossierStatus.Added &&
      !!model.boContactMail &&
      !!model.boDeadlineToAnswer &&
      !!model.question
    );
  });

  sendToBo() {
    this.performDataProtectionInfo().subscribe((confirmed) => {
      if (confirmed) {
        this.doSendToBo();
      }
    });
  }

  private performDataProtectionInfo() {
    return forkJoin(
      this.formModel().statementIds.map((id) => this.timetableHearingStatementInternalService.getStatement(id))
    ).pipe(
      mergeMap((statements) => {
        const allStatementsDataProtected = statements.every((statement) => statement.dataProtectionChecked!);
        if (allStatementsDataProtected) {
          return of(true);
        } else {
          return this.dialogService.openDialogDataWithConfirmationResult({
            title: 'TTH.STATEMENT.DATA_PROTECTION',
            message: 'TTH.DOSSIER.DATA_PROTECTION_NOT_COMPLETED',
          });
        }
      })
    );
  }

  private doSendToBo() {
    this.dossierInternalService.sendDossierToBo(this.currentDossier()!.id!).subscribe(() => {
      this.notificationService.success('TTH.DOSSIER.NOTIFICATION.SENT_TO_BO');
      this.goToDossier(this.currentDossier()!.id!);
    });
  }

  completeDossier(status: DossierStatus) {
    this.dialogService
      .openDialogDataWithConfirmationResult({
        title: 'TTH.DOSSIER.NOTIFICATION.COMPLETE_TITLE',
        message: 'TTH.DOSSIER.NOTIFICATION.COMPLETE_MESSAGE',
        confirmText: 'DIALOG.OK',
        cancelText: 'DIALOG.CANCEL',
      })
      .subscribe((confirmed) => {
        if (confirmed) {
          this.dossierInternalService.completeDossier(this.currentDossier()!.id!, status).subscribe(() => {
            this.notificationService.success('TTH.DOSSIER.NOTIFICATION.EDIT_SUCCESS');
            this.goToDossier(this.currentDossier()!.id!);
          });
        }
      });
  }

  openInternalFeedbackMail() {
    const model = this.formModel();
    this.openDossierInMailService.openDossierInMailClient({
      topic: this.currentDossier()!.topic,
      statementIds: model.statementIds,
      question: model.question,
      answer: model.answerToCanton,
      internalComment: model.internalComment,
      publicComment: model.publicComment,
    });
  }
}
