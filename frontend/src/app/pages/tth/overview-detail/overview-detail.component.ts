import { Component, DestroyRef, effect, inject, signal, untracked } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import {
  ApplicationType,
  HearingStatus,
  StatementStatus,
  SwissCanton,
  TimetableHearingStatementV2,
  TransportCompany,
} from '../../../api';
import { Cantons } from '../../../core/cantons/Cantons';
import { TableColumn } from '../../../core/components/table/table-column';
import { Pages } from '../../pages';
import { identity, Subscription, take } from 'rxjs';
import { OverviewToTabShareDataService } from '../overview-tab/service/overview-to-tab-share-data.service';
import { TthUtils } from '../util/tth-utils';
import { TablePagination } from '../../../core/components/table/table-pagination';
import { ColumnDropDownEvent } from '../../../core/components/table/column-drop-down-event';
import { addElementsToArrayWhenNotUndefined } from '../../../core/util/arrays';
import { SelectionModel } from '@angular/cdk/collections';
import { TranslatePipe, TranslateService } from '@ngx-translate/core';
import { FileDownloadService } from '../../../core/components/file-upload/file/file-download.service';
import { MatDialog } from '@angular/material/dialog';
import { DialogManageTthComponent } from '../dialog-manage-tth/dialog-manage-tth.component';
import { DialogService } from '../../../core/components/dialog/dialog.service';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { TableService } from '../../../core/components/table/table.service';
import { TableFilter } from '../../../core/components/table-filter/config/table-filter';
import { TthTableFilterSettingsService } from '../tth-table-filter-settings.service';
import { PermissionService } from '../../../core/auth/permission/permission.service';
import { TimetableHearingStatementInternalService } from '../../../api/service/tth/timetable-hearing-statement-internal.service';
import { TimetableHearingYearInternalService } from '../../../api/service/tth/timetable-hearing-year-internal.service';
import { NgOptimizedImage } from '@angular/common';
import { AtlasSelectComponent } from '@atlas/form';
import { disabled, form } from '@angular/forms/signals';
import { AtlasSpacerComponent } from '../../../core/components/spacer/atlas-spacer.component';
import { AtlasButtonComponent } from '../../../core/components/button/atlas-button.component';
import { DownloadIconComponent } from '../../../core/form-components/download-icon/download-icon.component';
import { TableComponent } from '../../../core/components/table/table.component';
import { DisplayDatePipe } from '../../../core/pipe/display-date.pipe';
import { DialogData } from '../../../core/components/dialog/dialog.data';
import { TthExportAnonymizationChoiceDialogComponent } from './tth-export-anonymization-choice-dialog/tth-export-anonymization-choice-dialog.component';
import { StatementOverviewMenuComponent } from './statement-overview-menu/statement-overview-menu.component';
import { TableFilterBoolean } from '../../../core/components/table-filter/config/table-filter-boolean';
import { ChangeCantonData } from './tth-change-canton-dialog/model/change-canton-data';
import { TthChangeCantonDialogComponent } from './tth-change-canton-dialog/tth-change-canton-dialog.component';
import { StatusChangeData } from './tth-change-status-dialog/model/status-change-data';
import { TthChangeStatusDialogComponent } from './tth-change-status-dialog/tth-change-status-dialog.component';
import { NewTimetableHearingYearDialogComponent } from '../new-timetable-hearing-year-dialog/new-timetable-hearing-year-dialog.component';
import { StatementTableHandler } from '../util/statement-table-handler';

interface CollectingActionModel {
  action: string | null;
  statementStatus: StatementStatus | null;
  canton: string | null;
}

const EMPTY_COLLECTING_ACTION: CollectingActionModel = { action: null, statementStatus: null, canton: null };

@Component({
  selector: 'atlas-timetable-hearing-overview-detail',
  templateUrl: './overview-detail.component.html',
  styleUrls: ['./overview-detail.component.scss'],
  imports: [
    AtlasSelectComponent,
    AtlasSpacerComponent,
    AtlasButtonComponent,
    DownloadIconComponent,
    TableComponent,
    DisplayDatePipe,
    TranslatePipe,
    NgOptimizedImage,
    StatementOverviewMenuComponent,
  ],
})
export class OverviewDetailComponent extends StatementTableHandler {
  protected readonly identity = identity;

  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly timetableHearingStatementsService = inject(TimetableHearingStatementInternalService);
  private readonly timetableHearingYearsService = inject(TimetableHearingYearInternalService);
  private readonly overviewToTabService = inject(OverviewToTabShareDataService);
  private readonly dialogService = inject(DialogService);
  private readonly tableService = inject(TableService);
  private readonly translateService = inject(TranslateService);
  private readonly permissionService = inject(PermissionService);
  private readonly matDialog = inject(MatDialog);
  private readonly destroyRef = inject(DestroyRef);
  private overviewSubscription?: Subscription;

  readonly timeTableHearingStatements = signal<TimetableHearingStatementV2[]>([]);
  readonly totalCount = signal(0);
  readonly tableColumns = signal<TableColumn<TimetableHearingStatementV2>[]>([]);

  readonly CANTON_DROPDOWN_OPTIONS_WITHOUT_SWISS = Cantons.cantons.map((value) => value.short);

  readonly STATUS_OPTIONS = Object.values(StatementStatus);

  readonly COLLECTING_ACTION_DROPDOWN_OPTIONS = ['STATUS_CHANGE', 'CANTON_DELIVERY'];

  readonly collectingActionForm = form(signal<CollectingActionModel>({ ...EMPTY_COLLECTING_ACTION }), (path) => {
    disabled(path.action, {
      when: () => this.totalCount() === 0 || !this.timetableYear().statementEditable,
    });
    disabled(path.statementStatus, { when: () => this.selectedItems().length === 0 });
    disabled(path.canton, { when: () => this.selectedItems().length === 0 });
  });

  readonly showDownloadCsvButton = signal(false);
  readonly showManageTimetableHearingButton = signal(false);
  readonly showAddNewStatementButton = signal(false);
  readonly showAddNewTimetableHearingButton = signal(false);
  readonly showStartTimetableHearingButton = signal(false);
  readonly showHearingDetail = signal(false);

  readonly showCollectingActionButton = signal(true);
  readonly statusChangeCollectingActionsEnabled = signal(false);
  readonly cantonDeliveryCollectingActionsEnabled = signal(false);

  readonly isTableColumnsInitialized = signal(false);

  readonly selectedItems = signal<TimetableHearingStatementV2[]>([]);
  sorting = 'statementStatus,asc';
  readonly selectedCheckBox = signal(new SelectionModel<TimetableHearingStatementV2>(true, []));
  readonly isCheckBoxModeActive = signal(false);

  readonly tableFilterConfig = signal<TableFilter<unknown>[][]>([]);

  readonly cantonShort = this.overviewToTabService.cantonShort;
  readonly timetableYear = this.overviewToTabService.timetableYear;
  readonly hearingStatus = this.overviewToTabService.hearingStatus;
  readonly isTimetableHearingYearFound = this.overviewToTabService.isTimetableHearingYearFound;
  readonly isHearingYearActive = this.overviewToTabService.isHearingYearActive;
  readonly isHearingYearPlanned = this.overviewToTabService.isHearingYearPlanned;
  readonly isHearingYearArchived = this.overviewToTabService.isHearingYearArchived;
  readonly isSwissCanton = this.overviewToTabService.isSwissCanton;
  readonly isYearLoading = this.overviewToTabService.isYearLoading;

  constructor() {
    super();
    // Reload triggers are declared explicitly: only the shared hearing context (loading flag,
    // hearing status, canton and timetable year) may re-run a load. loadData() runs untracked
    // because it reads *and* writes component state signals - tracking those would make the
    // effect re-enter itself and reload the list twice per user action.
    effect(() => {
      const isYearLoading = this.isYearLoading();
      this.hearingStatus();
      this.cantonShort();
      this.timetableYear();

      if (!isYearLoading) {
        untracked(() => this.loadData());
      }
    });
  }

  get isCollectingActionEnabled(): boolean {
    return this.permissionService.hasWritePermissionsToForCanton(
      ApplicationType.TimetableHearing,
      this.cantonShort().toLowerCase()
    );
  }

  loadData() {
    const settings = TthTableFilterSettingsService.createSettings();

    if (this.isHearingYearActive()) {
      const activeSettings = this.getActiveSettings();
      this.tableFilterConfig.set(this.tableService.initializeFilterConfig(activeSettings, Pages.TTH_STATEMENTS));

      let activeColumns = this.getActiveTableColumns();
      if (!this.isCollectingActionEnabled) {
        activeColumns = activeColumns.filter((value) => value.value !== 'etagVersion');
        this.disableChangeStatementStatusSelect(activeColumns);
      }
      this.tableColumns.set(activeColumns);
      this.enableCheckboxViewMode();
      this.showManageTimetableHearingButton.set(this.isSwissCanton());
      this.showAddNewStatementButton.set(!this.isSwissCanton());
      this.showDownloadCsvButton.set(true);
      this.initOverviewTable();
    }

    if (this.isHearingYearPlanned()) {
      this.removeCheckBoxViewMode();
      this.tableFilterConfig.set(this.tableService.initializeFilterConfig(settings, Pages.TTH_PLANNED));
      this.sorting = 'swissCanton,asc';
      this.tableColumns.set(this.getPlannedOrArchivedTableColumns());
      this.showAddNewTimetableHearingButton.set(true);
      this.showHearingDetail.set(true);
      this.initShowStartTimetableHearingButton();
      this.initOverviewTable();
    }

    if (this.isHearingYearArchived()) {
      this.removeCheckBoxViewMode();
      this.tableFilterConfig.set(this.tableService.initializeFilterConfig(settings, Pages.TTH_ARCHIVED));
      this.sorting = 'swissCanton,asc';
      this.tableColumns.set(this.getPlannedOrArchivedTableColumns());
      this.showDownloadCsvButton.set(true);
      this.initOverviewTable();
    }
  }

  getActiveSettings() {
    const settings = TthTableFilterSettingsService.createSettings();
    if (this.permissionService.isTthCanton()) {
      Object.assign(settings, this.tableFilterShowStatementInDossier);
    }
    return settings;
  }

  getOverview(pagination: TablePagination) {
    const selectedCantonEnum = this.getSelectedCantonToBeSearchFromNavigation();

    // Cancel the previous request so a slow, outdated response cannot overwrite the current page
    this.overviewSubscription?.unsubscribe();
    this.overviewSubscription = this.timetableHearingStatementsService
      .getStatements(
        this.timetableYear().timetableYear,
        selectedCantonEnum,
        this.tableService.filter.chipSearch.getActiveSearch(),
        this.tableService.filter.multiSelectStatementStatus.getActiveSearch(),
        this.tableService.filter.searchSelectTTFN.getActiveSearch()?.ttfnid,
        TthUtils.toTransportCompanyIds(this.tableService.filter.searchSelectTU.getActiveSearch() as TransportCompany[]),
        this.getShowStatementInDossierFilter(),
        pagination.page,
        pagination.size,
        addElementsToArrayWhenNotUndefined(pagination.sort, this.sorting, 'id,ASC')
      )
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((container) => {
        this.timeTableHearingStatements.set(container.objects ?? []);
        this.totalCount.set(container.totalCount ?? 0);
        this.isTableColumnsInitialized.set(true);
      });
  }

  getShowStatementInDossierFilter() {
    if (this.isHearingYearActive()) {
      if (this.tableService.filter.showStatementInDossierFilter.getActiveSearch()) {
        return undefined;
      }
      return this.tableService.filter.showStatementInDossierFilter.getActiveSearch();
    }
  }

  editStatement(statement: TimetableHearingStatementV2) {
    this.router
      .navigate([statement.id], {
        relativeTo: this.route,
      })
      .then();
  }

  downloadCsv(anonymizedExport: boolean) {
    this.timetableHearingStatementsService
      .getStatementsAsCsv(
        this.translateService.currentLang()!,
        this.timetableYear().timetableYear,
        this.getSelectedCantonToBeSearchFromNavigation(),
        this.tableService.filter.chipSearch.getActiveSearch(),
        this.tableService.filter.multiSelectStatementStatus.getActiveSearch(),
        this.tableService.filter.searchSelectTTFN.getActiveSearch()?.ttfnid,
        (this.tableService.filter.searchSelectTU.getActiveSearch() as TransportCompany[])
          ?.map((tu) => tu.id)
          .filter((numberOrUndefined): numberOrUndefined is number => !!numberOrUndefined),
        this.getShowStatementInDossierFilter(),
        anonymizedExport
      )
      .subscribe((response) => FileDownloadService.downloadFile('statements.csv', response));
  }

  openTthExportAnonymizationChoiceDialog(): void {
    const data: DialogData = {
      title: 'TTH.DIALOG.EXPORT_ANONYMIZATION_CHOICE_TITLE',
      message: 'TTH.DIALOG.EXPORT_ANONYMIZATION_CHOICE_MESSAGE',
      cancelText: 'TTH.DIALOG.CANCEL',
      confirmText: 'TTH.DIALOG.CONFIRM',
    };

    this.matDialog
      .open(TthExportAnonymizationChoiceDialogComponent, {
        data: data,
        disableClose: true,
        panelClass: 'atlas-dialog-panel',
        backdropClass: 'atlas-dialog-backdrop',
      })
      .afterClosed()
      .pipe()
      .subscribe((result: { isAnonymized: boolean }) => {
        if (result != null) {
          this.downloadCsv(result.isAnonymized);
        }
      });
  }

  manageTimetableHearing() {
    this.matDialog
      .open<DialogManageTthComponent, number, boolean>(DialogManageTthComponent, {
        data: this.timetableYear().timetableYear,
        disableClose: true,
        panelClass: 'atlas-dialog-panel',
        backdropClass: 'atlas-dialog-backdrop',
      })
      .afterClosed()
      .pipe(take(1))
      .subscribe({
        next: (needsInit) => {
          if (needsInit) {
            this.loadData();
            this.router
              .navigate(['..', Pages.TTH_ACTIVE.path, Pages.TTH_STATEMENTS.path], {
                relativeTo: this.route,
              })
              .then();
          }
        },
      });
  }

  addNewStatement() {
    this.router
      .navigate(['add'], {
        relativeTo: this.route,
        state: { data: this.cantonShort() },
      })
      .then();
  }

  addNewTimetableHearing() {
    this.dialogService
      .openCustomDataWithConfirmationResult({}, NewTimetableHearingYearDialogComponent, {
        width: '40%',
      })
      .subscribe((result) => {
        if (result) {
          this.overviewToTabService.setTimetableHearingYearFound(false);
          this.loadData();
          this.router
            .navigate(['..'], {
              relativeTo: this.route,
            })
            .then();
        }
      });
  }

  startTimetableHearing() {
    this.dialogService
      .openDialogDataWithConfirmationResult({
        title: 'TTH.START_HEARING_DIALOG.TITLE',
        message: 'TTH.START_HEARING_DIALOG.TEXT',
        confirmText: 'TTH.START_HEARING_DIALOG.CONFIRM',
      })
      .subscribe((confirmed) => {
        if (confirmed) {
          this.timetableHearingYearsService
            .startTimetableHearingYear(this.timetableYear().timetableYear)
            .subscribe(() => {
              this.router
                .navigate(['..', Pages.TTH_ACTIVE.path, Pages.TTH_STATEMENTS.path], {
                  relativeTo: this.route.parent,
                })
                .then();
            });
        }
      });
  }

  collectingActions(action: string) {
    if (action === 'STATUS_CHANGE') {
      this.statusChangeCollectingActionsEnabled.set(true);
      this.showCollectingActionButton.set(false);
      this.loadData();
    }
    if (action === 'CANTON_DELIVERY') {
      this.cantonDeliveryCollectingActionsEnabled.set(true);
      this.showCollectingActionButton.set(false);
      this.loadData();
    }
  }

  changeSelectedStatus(changedStatus: ColumnDropDownEvent<TimetableHearingStatementV2>) {
    const dialogData: StatusChangeData = {
      title: 'TTH.DIALOG.STATUS_CHANGE',
      message: 'TTH.DIALOG.STATUS_CHANGE_MESSAGE',
      cancelText: 'TTH.DIALOG.BACK',
      confirmText: 'TTH.DIALOG.STATUS_CHANGE',
      tths: [changedStatus.value],
      statementStatus: changedStatus.$event.value[0] as StatementStatus,
      internalComment: changedStatus.value.internalComment,
      type: 'SINGLE',
    };

    this.dialogService
      .openDialogDataWithConfirmationResult(dialogData, TthChangeStatusDialogComponent)
      .subscribe(() => {
        this.loadData();
      });
  }

  cancelCollectingAction() {
    this.removeCheckBoxViewMode();
    this.loadData();
  }

  collectingStatusChangeAction(changedStatus: StatementStatus) {
    const selectedItems = this.selectedItems();
    if (selectedItems.length > 0) {
      const dialogData: StatusChangeData = {
        title: 'TTH.DIALOG.STATUS_CHANGE',
        message: 'TTH.DIALOG.MULTIPLE_STATUS_CHANGE_MESSAGE',
        cancelText: 'TTH.DIALOG.BACK',
        confirmText: 'TTH.DIALOG.STATUS_CHANGE',
        tths: selectedItems,
        statementStatus: changedStatus,
        type: 'MULTIPLE',
      };

      this.dialogService
        .openDialogDataWithConfirmationResult(dialogData, TthChangeStatusDialogComponent)
        .subscribe((result) => {
          if (result) {
            this.statusChangeCollectingActionsEnabled.set(false);
            this.showCollectingActionButton.set(true);
            this.selectedCheckBox.set(new SelectionModel<TimetableHearingStatementV2>(true, []));
            this.removeCheckBoxViewMode();
            this.loadData();
          }
        });
    }
  }

  collectingCantonDeliveryAction(canton: string) {
    const selectedItems = this.selectedItems();
    if (selectedItems.length > 0) {
      const dialogData: ChangeCantonData = {
        title: 'TTH.STATEMENT.DIALOG.TITLE',
        message: 'TTH.DIALOG.MULTIPLE_STATUS_CHANGE_MESSAGE',
        cancelText: 'TTH.DIALOG.BACK',
        confirmText: 'TTH.DIALOG.CANTON_CHANGE',
        tths: selectedItems,
        swissCanton: Cantons.getSwissCantonEnum(canton),
      };
      this.dialogService
        .openDialogDataWithConfirmationResult(dialogData, TthChangeCantonDialogComponent)
        .subscribe((result) => {
          if (result) {
            this.cantonDeliveryCollectingActionsEnabled.set(false);
            this.showCollectingActionButton.set(true);
            this.selectedCheckBox.set(new SelectionModel<TimetableHearingStatementV2>(true, []));
            this.removeCheckBoxViewMode();
            this.loadData();
          }
        });
    }
  }

  checkedBoxEvent($event: SelectionModel<TimetableHearingStatementV2>) {
    this.selectedItems.set([...$event.selected]);
  }

  private removeCheckBoxViewMode() {
    this.collectingActionForm().reset({ ...EMPTY_COLLECTING_ACTION });
    this.isCheckBoxModeActive.set(false);
    this.showCollectingActionButton.set(true);
    this.statusChangeCollectingActionsEnabled.set(false);
    this.cantonDeliveryCollectingActionsEnabled.set(false);
    this.selectedCheckBox.set(new SelectionModel<TimetableHearingStatementV2>(true, []));
    this.selectedItems.set([]);
    this.tableService.filterConfig?.enableFilters();
  }

  private enableCheckboxViewMode() {
    const isCheckBoxModeActive =
      this.statusChangeCollectingActionsEnabled() || this.cantonDeliveryCollectingActionsEnabled();
    this.isCheckBoxModeActive.set(isCheckBoxModeActive);
    if (!isCheckBoxModeActive) {
      this.removeCheckBoxViewMode();
      return;
    }

    const checkboxColumns = this.getActiveTableColumns();
    checkboxColumns.unshift({
      headerTitle: '',
      disabled: true,
      value: 'id',
      columnDef: 'select',
      checkbox: {
        changeSelectionCallback: this.collectingStatusChangeAction,
      },
    });
    checkboxColumns.forEach((value) => (value.disabled = true));
    this.disableChangeStatementStatusSelect(checkboxColumns);
    this.disableMenuButton(checkboxColumns);
    this.tableColumns.set(checkboxColumns);
    this.tableService.filterConfig?.disableFilters();
  }

  private disableChangeStatementStatusSelect(columns: TableColumn<TimetableHearingStatementV2>[]) {
    const statementStatusTableColumn = columns.find((value) => value.value === 'statementStatus');
    if (statementStatusTableColumn?.dropdown) {
      statementStatusTableColumn.dropdown.disabled = true;
    }
  }

  private disableMenuButton(columns: TableColumn<TimetableHearingStatementV2>[]) {
    const duplicateButtonAction = columns.find((value) => value.value === 'etagVersion');
    if (duplicateButtonAction) {
      duplicateButtonAction.disabled = true;
    }
  }

  private initOverviewTable() {
    this.getOverview({
      page: this.tableService.pageIndex,
      size: this.tableService.pageSize,
      sort: this.tableService.sortString,
    });
  }

  private getSelectedCantonToBeSearchFromNavigation(): SwissCanton | undefined {
    if (this.cantonShort().toLowerCase() === Cantons.swiss.path) {
      // we return undefined to get all cantons from backend
      return undefined;
    } else {
      return Cantons.getSwissCantonEnum(this.cantonShort());
    }
  }

  private getTableColumns(): TableColumn<TimetableHearingStatementV2>[] {
    return [
      {
        headerTitle: 'TTH.STATEMENT_STATUS_HEADER',
        value: 'statementStatus',
        dropdown: {
          disabled: !this.timetableYear().statementEditable!,
          options: this.STATUS_OPTIONS,
          changeSelectionCallback: this.changeSelectedStatus,
          selectedOption: '',
          translate: {
            withPrefix: 'TTH.STATEMENT_STATUS.',
          },
        },
      },
      {
        headerTitle: 'TTH.SWISS_CANTON',
        value: 'swissCanton',
        callback: this.mapToShortCanton,
      },
      ...this.defaultStatementColumns.map((column) => ({ ...column })),
      {
        headerTitle: '',
        value: 'etagVersion',
        disabled: false,
        customCell: true,
      },
    ];
  }

  getActiveTableColumns(): TableColumn<TimetableHearingStatementV2>[] {
    if (this.isSwissCanton()) {
      return this.getTableColumns().filter((col) => this.activeTthAndSwissCanton(col));
    } else {
      return this.getTableColumns().filter((col) => this.activeTth(col));
    }
  }

  private activeTth(col: TableColumn<TimetableHearingStatementV2>): boolean {
    return (
      col.value === 'statementStatus' ||
      col.value === 'dataProtectionChecked' ||
      col.value === 'topic' ||
      col.value === 'etagVersion' ||
      this.plannedOrArchivedTth(col)
    );
  }

  private activeTthAndSwissCanton(col: TableColumn<TimetableHearingStatementV2>): boolean {
    return col.value === 'swissCanton' || this.activeTth(col);
  }

  getPlannedOrArchivedTableColumns(): TableColumn<TimetableHearingStatementV2>[] {
    if (this.isSwissCanton()) {
      return this.getTableColumns().filter((col) => this.plannedOrArchivedTthAndSwissCanton(col));
    } else {
      return this.getTableColumns().filter((col) => this.plannedOrArchivedTth(col));
    }
  }

  private plannedOrArchivedTthAndSwissCanton(col: TableColumn<TimetableHearingStatementV2>): boolean {
    return col.value === 'swissCanton' || this.plannedOrArchivedTth(col);
  }

  private plannedOrArchivedTth(col: TableColumn<TimetableHearingStatementV2>): boolean {
    return (
      col.value === 'id' ||
      col.value === 'responsibleTransportCompaniesDisplay' ||
      col.value === 'timetableFieldNumber' ||
      col.value === 'documents' ||
      col.value === 'statementSender' ||
      col.value === 'timetableFieldDescription'
    );
  }

  private initShowStartTimetableHearingButton() {
    this.showStartTimetableHearingButton.set(true);
    this.timetableHearingYearsService
      .getHearingYears([HearingStatus.Active])
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((timetableHearingYears) => {
        if (timetableHearingYears.length > 0) {
          this.showStartTimetableHearingButton.set(false);
        }
      });
  }

  private readonly tableFilterShowStatementInDossier = {
    showStatementInDossierFilter: new TableFilterBoolean(
      0,
      'col-6 container-right-position',
      'TTH.OVERVIEW_TAB.STATEMENT_IN_DOSSIER_SLIDE'
    ),
  };
}
