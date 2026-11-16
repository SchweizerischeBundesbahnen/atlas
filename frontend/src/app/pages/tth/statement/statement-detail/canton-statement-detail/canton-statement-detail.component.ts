import { Component, computed, DestroyRef, inject, OnInit, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import {
  ApplicationRole,
  ApplicationType,
  HearingStatus,
  StatementStatus,
  SwissCanton,
  TimetableHearingStatementDocument,
  TimetableHearingStatementV2,
  TransportCompany,
} from '../../../../../api';
import { DialogService } from '../../../../../core/components/dialog/dialog.service';
import { Cantons } from '../../../../../core/cantons/Cantons';
import { Canton } from '../../../../../core/cantons/Canton';
import { map } from 'rxjs/operators';
import { identity, catchError, EMPTY, Observable, of } from 'rxjs';
import { NotificationService } from '../../../../../core/notification/notification.service';
import { TthUtils } from '../../../util/tth-utils';
import { OpenStatementInMailService } from '../../open-statement-in-mail.service';
import { StatementShareService } from '../../../overview-detail/statement-share-service';
import { DetailFormComponent } from '../../../../../core/leave-guard/leave-dirty-form-guard.service';
import { TableService } from '../../../../../core/components/table/table.service';
import { addElementsToArrayWhenNotUndefined } from '../../../../../core/util/arrays';
import { PermissionService } from '../../../../../core/auth/permission/permission.service';
import { LoadingSpinnerService } from '../../../../../core/components/loading-spinner/loading-spinner.service';
import { ScrollToTopDirective } from '../../../../../core/scroll-to-top/scroll-to-top.directive';
import { DetailPageContainerComponent } from '../../../../../core/components/detail-page-container/detail-page-container.component';
import { DetailPageContentComponent } from '../../../../../core/components/detail-page-content/detail-page-content.component';
import { NgOptimizedImage } from '@angular/common';
import { UserDetailInfoComponent } from '../../../../../core/components/user-edit-info/user-detail-info.component';
import { AtlasSpacerComponent } from '../../../../../core/components/spacer/atlas-spacer.component';
import { AtlasButtonComponent } from '../../../../../core/components/button/atlas-button.component';
import { DetailFooterComponent } from '../../../../../core/components/detail-footer/detail-footer.component';
import { TransformCantonToShorthandPipe } from '../../../../../core/cantons/display-canton.pipe';
import { TranslatePipe } from '@ngx-translate/core';
import { StatementTextComponent } from '../../statement-text/statement-text.component';
import { StatementPersonalInformationComponent } from '../../statement-personal-information/statement-personal-information.component';
import { StatementDataComponent } from '../../statement-data/statement-data.component';
import { AtlasCommentComponent, AtlasLabelFieldComponent, AtlasSelectComponent } from '@atlas/form';
import { FileComponent } from '../../../../../core/components/file-upload/file/file.component';
import { FileUploadComponent } from '../../../../../core/components/file-upload/file-upload.component';
import { StatementDetailBaseComponent } from '../statement-detail-base.component';
import { TimetableHearingYearInternalService } from '../../../../../api/service/tth/timetable-hearing-year-internal.service';
import { DialogData } from '../../../../../core/components/dialog/dialog.data';
import { StatementDialogComponent, StatementDialogData } from '../../statement-dialog/statement.dialog.component';
import { StatementDataProtectionCheckDialogComponent } from './data-protection-check/statement-data-protection-check.dialog.component';
import { Pages } from '../../../../pages';
import { StatementDetailForm } from '../statement-detail-form';

@Component({
  selector: 'atlas-statement-detail',
  templateUrl: './canton-statement-detail.component.html',
  styleUrls: ['./canton-statement-detail.component.scss'],
  imports: [
    ScrollToTopDirective,
    DetailPageContainerComponent,
    DetailPageContentComponent,
    UserDetailInfoComponent,
    AtlasSelectComponent,
    AtlasSpacerComponent,
    AtlasCommentComponent,
    AtlasButtonComponent,
    DetailFooterComponent,
    TransformCantonToShorthandPipe,
    TranslatePipe,
    NgOptimizedImage,
    StatementTextComponent,
    StatementPersonalInformationComponent,
    StatementDataComponent,
    AtlasLabelFieldComponent,
    FileComponent,
    FileUploadComponent,
  ],
  providers: [OpenStatementInMailService, TranslatePipe],
})
export class CantonStatementDetailComponent
  extends StatementDetailBaseComponent
  implements OnInit, DetailFormComponent
{
  protected readonly identity = identity;
  readonly YEAR_OPTIONS = signal<number[]>([]);
  readonly CANTON_OPTIONS = signal<Canton[]>([]);
  readonly STATUS_OPTIONS = Object.values(StatementStatus);
  readonly isStatementEditable = signal<boolean | undefined>(true);
  readonly uploadedFiles = signal<File[]>([]);
  isDuplicating = false;

  readonly isHearingStatusArchived = computed(() => TthUtils.isHearingStatusArchived(this.hearingStatus()!));
  readonly cantonShort = computed(() => Cantons.fromSwissCanton(this.formModel().swissCanton ?? undefined)?.short);

  private readonly destroyRef = inject(DestroyRef);
  private readonly loadingSpinnerService = inject(LoadingSpinnerService);
  private readonly dialogService = inject(DialogService);
  private readonly notificationService = inject(NotificationService);
  private readonly permissionService = inject(PermissionService);
  private readonly timetableHearingYearsService = inject(TimetableHearingYearInternalService);
  private readonly openStatementInMailService = inject(OpenStatementInMailService);
  private readonly statementShareService = inject(StatementShareService);
  private readonly tableService = inject(TableService);

  readonly extractEnumCanton = (option: Canton) => option.enumCanton!;

  readonly extractShort = (option: Canton) => option.short;

  ngOnInit() {
    this.load(this.route.snapshot.data.statement);
  }

  private load(statement: TimetableHearingStatementV2 | undefined) {
    this.statement.set(statement);
    this.hearingStatus.set(this.route.snapshot.data.hearingStatus);
    this.isNew.set(!statement);
    this.uploadedFiles.set([]);

    this.initStatementEditable();
    this.initForm();
    this.initYearOptions();
    this.initCantonOptions();
    this.initStatusOptions();
  }

  private initStatementEditable() {
    if (this.hearingStatus() === HearingStatus.Active) {
      this.isStatementEditable.set(undefined);
      this.timetableHearingYearsService
        .getHearingYears([HearingStatus.Active])
        .pipe(
          map((timetableHearingYears) => {
            const foundTimetableHearingYears = timetableHearingYears ?? [];
            if (foundTimetableHearingYears.length > 0) {
              return foundTimetableHearingYears[0].statementEditable;
            }
            return false;
          }),
          takeUntilDestroyed(this.destroyRef)
        )
        .subscribe((statementEditable) => this.isStatementEditable.set(statementEditable));
    }
  }

  cantonSelectionChanged() {
    const dialogData: StatementDialogData = {
      statementForm: this.statementForm,
      toApiModel: () => ({
        ...StatementDetailForm.toApiModel(this.formModel(), this.statement()),
        oldSwissCanton: this.statement()!.swissCanton,
      }),
    };
    this.dialogService.openCustomDataWithConfirmationResult(dialogData, StatementDialogComponent).subscribe((confirmed) => {
      if (confirmed) {
        this.navigateToStatementDetail(dialogData.toApiModel());
      } else {
        this.statementForm.cantonTransferComment().value.set(this.statement()?.cantonTransferComment ?? '');
      }
    });
  }

  save() {
    if (!this.isNew() && this.statement()?.swissCanton !== this.formModel().swissCanton) {
      this.cantonSelectionChanged();
    } else {
      this.statementForm().markAsTouched();
      if (this.statementForm().valid()) {
        const hearingStatement = StatementDetailForm.toApiModel(this.formModel(), this.statement());
        this.editMode.set(false);
        if (this.isNew()) {
          this.createStatement(hearingStatement);
        } else {
          this.updateStatement(this.statement()!.id!, hearingStatement);
        }
      }
    }
  }

  toggleEdit() {
    if (this.editMode()) {
      this.showConfirmationDialog();
    } else if (!this.isHearingStatusArchived()) {
      this.editMode.set(true);
    }
  }

  removeDocument(fileName: string) {
    this.statementForm
      .documents()
      .value.update((documents) => documents.filter((document) => document.fileName !== fileName));
    this.statementForm.documents().markAsDirty();
  }

  openAsMail() {
    this.openStatementInMailService.openAsMail(this.statement()!);
  }

  downloadLocalFile(id: number, documents: Array<TimetableHearingStatementDocument> | undefined) {
    for (const document of documents ?? []) {
      this.timetableHearingStatementsService
        .getStatementDocument(id, document.fileName)
        .pipe(takeUntilDestroyed(this.destroyRef))
        .subscribe((response) =>
          this.uploadedFiles.update((files) => [...files, new File([response], document.fileName)])
        );
    }
  }

  private initYearOptions() {
    this.timetableHearingYearsService
      .getHearingYears([HearingStatus.Active, HearingStatus.Planned])
      .subscribe((timetableHearingYears) => {
        const years = timetableHearingYears.map((year) => year.timetableYear);
        if (!this.isNew()) {
          const savedYear = this.formModel().timetableYear!;
          if (years.indexOf(savedYear) === -1) {
            years.push(savedYear);
          }
        }
        years.sort((n1, n2) => n1 - n2);
        this.YEAR_OPTIONS.set(years);
        if (this.isNew()) {
          this.statementForm.timetableYear().value.set(years[0]);
        }
      });
  }

  private initCantonOptions() {
    if (this.isNew()) {
      let cantonOptions: Canton[] = [];
      const tthPermissions = this.permissionService.getApplicationUserPermission(ApplicationType.TimetableHearing);
      if (tthPermissions.role === ApplicationRole.Supervisor || this.permissionService.isAdmin) {
        cantonOptions = Cantons.cantons;
      } else if (tthPermissions.role === ApplicationRole.Writer) {
        cantonOptions = tthPermissions.permissionRestrictions
          .map((restriction) => Cantons.fromSwissCanton(restriction.valueAsString as SwissCanton))
          .filter((element) => element !== undefined)
          .map((e) => e!)
          .sort((n1, n2) => (n1.enumCanton! > n2.enumCanton! ? 1 : -1));
      }
      this.CANTON_OPTIONS.set(cantonOptions);
      const defaultCanton = Cantons.getSwissCantonEnum(this.route.snapshot.params.canton);
      if (defaultCanton && cantonOptions.includes(Cantons.fromSwissCanton(defaultCanton)!)) {
        this.statementForm.swissCanton().value.set(defaultCanton);
      }
    } else {
      this.CANTON_OPTIONS.set(Cantons.cantons);
    }
  }

  private initForm() {
    this.duplicateStatement();
    this.resetForm(this.statement());
    this.editMode.set(this.isNew() && !this.isHearingStatusArchived());
    if (this.isDuplicating) {
      this.statementForm().markAsDirty();
    }
  }

  duplicateStatement() {
    if (this.statementShareService.statement) {
      this.isDuplicating = true;
      const localCopyStatement = this.statementShareService.statement;
      this.statement.set(this.statementShareService.getCloneStatement());
      this.downloadLocalFile(localCopyStatement.id!, localCopyStatement.documents);
      this.statementShareService.clearCachedStatement();
    }
  }

  private initStatusOptions() {
    if (this.isNew()) {
      this.statementForm.statementStatus().value.set(StatementStatus.Received);
    }
  }

  private createStatement(statement: TimetableHearingStatementV2) {
    this.loadingSpinnerService.loading.next(true);
    this.timetableHearingStatementsService
      .createStatement(statement, this.uploadedFiles())
      .pipe(takeUntilDestroyed(this.destroyRef), catchError(this.handleError()))
      .subscribe((statement) => {
        this.loadingSpinnerService.loading.next(false);
        this.isDuplicating = false;
        this.notificationService.success('TTH.STATEMENT.NOTIFICATION.ADD_SUCCESS');
        this.navigateToStatementDetail(statement);
      });
  }

  private updateStatement(id: number, statement: TimetableHearingStatementV2) {
    this.loadingSpinnerService.loading.next(true);
    this.timetableHearingStatementsService
      .updateHearingStatement(id, statement, this.uploadedFiles())
      .pipe(takeUntilDestroyed(this.destroyRef), catchError(this.handleError()))
      .subscribe((statement) => {
        this.loadingSpinnerService.loading.next(false);
        this.notificationService.success('TTH.STATEMENT.NOTIFICATION.EDIT_SUCCESS');
        this.navigateToStatementDetail(statement);
      });
  }

  private navigateToStatementDetail(statement: TimetableHearingStatementV2) {
    this.router.navigate(['..', statement.id], { relativeTo: this.route }).then(() => this.load(statement));
  }

  private handleError() {
    return () => {
      this.loadingSpinnerService.loading.next(false);
      this.editMode.set(true);
      return EMPTY;
    };
  }

  private showConfirmationDialog() {
    this.confirmLeave().subscribe((confirmed) => {
      if (confirmed) {
        if (this.isNew()) {
          this.backToOverview();
        } else {
          this.editMode.set(false);
          this.load(this.statement());
        }
      }
    });
  }

  private confirmLeave(): Observable<boolean> {
    if (this.dirty()) {
      return this.dialogService.openDialogDataWithConfirmationResult({
        title: 'DIALOG.DISCARD_CHANGES_TITLE',
        message: 'DIALOG.LEAVE_SITE',
      } satisfies DialogData);
    }
    return of(true);
  }

  next() {
    this.timetableHearingStatementsService.getNextStatement(...this.getAlternationParams()).subscribe((next) => {
      this.tableService.pageIndex = next.pageable.pageNumber!;
      this.navigateToStatementDetail(next.timetableHearingStatement);
    });
  }

  previous() {
    this.timetableHearingStatementsService.getPreviousStatement(...this.getAlternationParams()).subscribe((next) => {
      this.tableService.pageIndex = next.pageable.pageNumber!;
      this.navigateToStatementDetail(next.timetableHearingStatement);
    });
  }

  private getAlternationParams(): [
    number,
    number | undefined,
    SwissCanton | undefined,
    Array<string> | undefined,
    Array<StatementStatus> | undefined,
    string | undefined,
    Array<number> | undefined,
    number | undefined,
    number | undefined,
    Array<string> | undefined,
  ] {
    const cantonFilter = Cantons.getSwissCantonFromShort(this.route.snapshot.params.canton);
    return [
      this.statement()!.id!,
      this.statement()!.timetableYear,
      cantonFilter,
      this.tableService.filterConfig?.filters.chipSearch.getActiveSearch(),
      this.tableService.filterConfig?.filters.multiSelectStatementStatus.getActiveSearch(),
      this.tableService.filterConfig?.filters.searchSelectTTFN.getActiveSearch()?.ttfnid,
      (this.tableService.filterConfig?.filters.searchSelectTU.getActiveSearch() as TransportCompany[])
        ?.map((tu) => tu.id)
        .filter((numberOrUndefined): numberOrUndefined is number => !!numberOrUndefined),
      this.tableService.pageIndex,
      this.tableService.pageSize,
      addElementsToArrayWhenNotUndefined(this.tableService.sortString, 'statementStatus,asc', 'ttfnid,asc', 'id,ASC'),
    ];
  }

  openDataProtectionCheck() {
    this.dialogService
      .openCustomDataWithConfirmationResult(this.statement()!, StatementDataProtectionCheckDialogComponent)
      .subscribe((result) => {
        if (result) {
          this.router
            .navigate(['..', this.statement()!.id], { relativeTo: this.route })
            .then(() => this.load(this.route.snapshot.data.statement));
        }
      });
  }

  goToDossier() {
    this.router
      .navigate(['../..', Pages.TTH_DOSSIERS.path, this.statement()!.dossierId], {
        relativeTo: this.route,
      })
      .then();
  }
}
