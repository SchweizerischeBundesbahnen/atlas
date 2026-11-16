import { ComponentFixture, TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it, type Mocked, vi } from 'vitest';
import { OverviewDetailComponent } from './overview-detail.component';
import { AppTestingModule } from '../../../app.testing.module';
import { TranslatePipe } from '@ngx-translate/core';
import { DisplayDatePipe } from '../../../core/pipe/display-date.pipe';
import {
  ContainerTimetableHearingStatementV2,
  HearingStatus,
  StatementStatus,
  SwissCanton,
  TimetableHearingStatementDocument,
  TimetableHearingStatementSenderV2,
  TimetableHearingStatementV2,
  TimetableHearingYear,
} from '../../../api';
import { ActivatedRoute } from '@angular/router';
import { of } from 'rxjs';
import moment from 'moment';
import { Component, input, output, provideZonelessChangeDetection } from '@angular/core';
import { By } from '@angular/platform-browser';
import { SelectionModel } from '@angular/cdk/collections';
import { TableColumn } from '../../../core/components/table/table-column';
import { TableFilter } from '../../../core/components/table-filter/config/table-filter';
import { TablePagination } from '../../../core/components/table/table-pagination';
import { ColumnDropDownEvent } from '../../../core/components/table/column-drop-down-event';
import {
  adminPermissionServiceMock,
  MockAtlasButtonComponent,
  MockAtlasFieldErrorComponent,
  MockTableComponent,
} from '../../../app.testing.mocks';
import { AtlasSelectComponent } from '@atlas/form';
import { AtlasSpacerComponent } from '../../../core/components/spacer/atlas-spacer.component';
import { AtlasLabelFieldComponent } from '@atlas/form';
import { PermissionService } from '../../../core/auth/permission/permission.service';
import { TimetableHearingStatementInternalService } from '../../../api/service/tth/timetable-hearing-statement-internal.service';
import { TimetableHearingYearInternalService } from '../../../api/service/tth/timetable-hearing-year-internal.service';
import { TableComponent } from '../../../core/components/table/table.component';
import { MatDialog } from '@angular/material/dialog';
import { OverviewToTabShareDataService } from '../overview-tab/service/overview-to-tab-share-data.service';
import { DialogService } from '../../../core/components/dialog/dialog.service';
import { TthChangeStatusDialogComponent } from './tth-change-status-dialog/tth-change-status-dialog.component';

@Component({
  selector: 'atlas-timetable-hearing-overview-tab-heading',
  template: '<p>MockAppTthOverviewTabHeadingComponent</p>',
  imports: [AppTestingModule],
})
class MockAppTthOverviewTabHeadingComponent {
  readonly cantonShort = input.required<string>();
  readonly foundTimetableHearingYear = input.required<TimetableHearingYear>();
  readonly hearingStatus = input.required<HearingStatus>();
  readonly noActiveTimetableHearingYearFound = input.required<boolean>();
  readonly noTimetableHearingYearFound = input.required<boolean>();
  readonly noPlannedTimetableHearingYearFound = input.required<boolean>();
}

const mockTimetableHearingYearsService: Mocked<
  Pick<TimetableHearingYearInternalService, 'getHearingYears' | 'startTimetableHearingYear'>
> = {
  getHearingYears: vi.fn(),
  startTimetableHearingYear: vi.fn(),
};
const mockTimetableHearingStatementsService: Mocked<Pick<TimetableHearingStatementInternalService, 'getStatements'>> = {
  getStatements: vi.fn(),
};
const dialogSpy: Mocked<Pick<MatDialog, 'open'>> = { open: vi.fn() };

let dialogServiceSpy: Mocked<
  Pick<DialogService, 'openDialogDataWithConfirmationResult' | 'openCustomDataWithConfirmationResult'>
>;

const hearingYear2000: TimetableHearingYear = {
  timetableYear: 2000,
  hearingFrom: moment().toDate(),
  hearingTo: moment().toDate(),
};
const hearingYear2001: TimetableHearingYear = {
  timetableYear: 2001,
  hearingFrom: moment().toDate(),
  hearingTo: moment().toDate(),
};

const timetableHearingStatement: TimetableHearingStatementV2 = {
  timetableYear: 2001,
  statementStatus: 'REVOKED',
  ttfnid: 'ch:1:ttfnid:1000008',
  timetableFieldNumber: 'ch:1:ttfnid:1000008',
  swissCanton: 'BASEL_COUNTRY',
  responsibleTransportCompanies: [
    {
      id: 1000,
      number: '#0001',
      abbreviation: 'SBB',
      businessRegisterName: 'Schweizerische Bundesbahnen SBB',
    },
    {
      id: 1001,
      number: '#0001',
      abbreviation: 'Post Auto',
      businessRegisterName: 'Post Auto',
    },
    {
      id: 1002,
      number: '#0001',
      abbreviation: 'BLS',
      businessRegisterName: 'BLS',
    },
  ],
  statementSender: { emails: new Set('a@b.c') },
  statement: 'Ich hätte gerne mehrere Verbindungen am Abend.',
  documents: [],
  dossierId: 123,
};
const containerTimetableHearingStatement: ContainerTimetableHearingStatementV2 = {
  objects: [timetableHearingStatement, timetableHearingStatement],
  totalCount: 2,
};

function baseTestConfiguration() {
  mockTimetableHearingStatementsService.getStatements.mockReturnValue(of(containerTimetableHearingStatement));

  mockTimetableHearingYearsService.getHearingYears.mockReturnValue(of([hearingYear2000, hearingYear2001]));

  dialogServiceSpy = {
    openDialogDataWithConfirmationResult: vi.fn().mockReturnValue(of(true)),
    openCustomDataWithConfirmationResult: vi.fn().mockReturnValue(of(true)),
  };

  TestBed.configureTestingModule({
    imports: [
      AppTestingModule,
      OverviewDetailComponent,
      AtlasSelectComponent,
      AtlasLabelFieldComponent,
      MockAtlasFieldErrorComponent,
      AtlasSpacerComponent,
      MockAppTthOverviewTabHeadingComponent,
      MockTableComponent,
      MockAtlasButtonComponent,
    ],
    providers: [
      provideZonelessChangeDetection(),
      {
        provide: TimetableHearingStatementInternalService,
        useValue: mockTimetableHearingStatementsService,
      },
      {
        provide: TimetableHearingYearInternalService,
        useValue: mockTimetableHearingYearsService,
      },
      OverviewToTabShareDataService,
      { provide: TranslatePipe },
      { provide: DisplayDatePipe },
      { provide: PermissionService, useValue: adminPermissionServiceMock },
      { provide: MatDialog, useValue: dialogSpy },
      { provide: DialogService, useValue: dialogServiceSpy },
    ],
  }).overrideComponent(OverviewDetailComponent, {
    remove: { imports: [TableComponent] },
    add: { imports: [MockTableComponent] },
  });

  return TestBed.createComponent(OverviewDetailComponent);
}

describe('TimetableHearingOverviewDetailComponent', () => {
  let component: OverviewDetailComponent;
  let route: ActivatedRoute;
  let fixture: ComponentFixture<OverviewDetailComponent>;
  let overviewToTabService: OverviewToTabShareDataService;

  describe('HearingOverviewTab Active', () => {
    beforeEach(() => {
      fixture = baseTestConfiguration();
      route = TestBed.inject(ActivatedRoute);
      overviewToTabService = TestBed.inject(OverviewToTabShareDataService);

      route.snapshot.data = { hearingStatus: HearingStatus.Active };

      overviewToTabService.setCantonShort('ch');
      overviewToTabService.setTimetableHearingYear(hearingYear2000);
      overviewToTabService.setTimetableHearingYearLoading(false);

      component = fixture.componentInstance;
      fixture.detectChanges();
    });

    it('should create', () => {
      expect(component).toBeTruthy();
    });

    it('should open dialog on addNewTimetableHearing()', () => {
      component.addNewTimetableHearing();

      expect(dialogServiceSpy.openCustomDataWithConfirmationResult).toHaveBeenCalledTimes(1);
    });

    it('should open dialog on changeSelectedStatus with the single selected status, not the array', () => {
      component.changeSelectedStatus({
        value: timetableHearingStatement,
        $event: { value: [StatementStatus.Received] },
      });

      expect(dialogServiceSpy.openDialogDataWithConfirmationResult).toHaveBeenCalledTimes(1);
      expect(dialogServiceSpy.openDialogDataWithConfirmationResult).toHaveBeenCalledWith(
        expect.objectContaining({ statementStatus: StatementStatus.Received }),
        TthChangeStatusDialogComponent
      );
    });

    it('should open dialog on collectingStatusChangeAction()', () => {
      component.selectedItems.set([{} as TimetableHearingStatementV2]);
      component.collectingStatusChangeAction({} as StatementStatus);

      expect(dialogServiceSpy.openDialogDataWithConfirmationResult).toHaveBeenCalledTimes(1);
    });

    it('should open dialog on collectingCantonDeliveryAction()', () => {
      component.selectedItems.set([{} as TimetableHearingStatementV2]);
      component.collectingCantonDeliveryAction('be');

      expect(dialogServiceSpy.openDialogDataWithConfirmationResult).toHaveBeenCalledTimes(1);
    });

    it('isSwissCanton false', () => {
      //given
      overviewToTabService.setCantonShort('ag');
      //when
      fixture.detectChanges();
      //then
      expect(component.isSwissCanton()).toBeFalsy();
    });

    it('isSwissCanton true', () => {
      //given
      overviewToTabService.setCantonShort('ch');
      //when
      fixture.detectChanges();
      //then
      expect(component.isSwissCanton).toBeTruthy();
    });

    it('isHearingYearActive true', () => {
      expect(component.isHearingYearActive).toBeTruthy();
    });

    it('should display active ch timetableHearing', () => {
      //given
      overviewToTabService.setCantonShort('ch');
      //when
      fixture.detectChanges();
      //then
      expect(component.showManageTimetableHearingButton()).toBeTruthy();
      expect(component.showAddNewStatementButton()).toBeFalsy();
      expect(component.showDownloadCsvButton()).toBeTruthy();
      expect(component.showStartTimetableHearingButton()).toBeFalsy();
      expect(component.showAddNewTimetableHearingButton()).toBeFalsy();
      expect(component.showHearingDetail()).toBeFalsy();
      expect(component.showDownloadCsvButton()).toBeTruthy();
    });

    it('should display active table columns timetableHearing', () => {
      //when
      fixture.detectChanges();
      //then
      expect(component.tableColumns().length).toEqual(11);
      expect(component.tableColumns()[0].value).toEqual('statementStatus');
      expect(component.tableColumns()[1].value).toEqual('swissCanton');
      expect(component.tableColumns()[2].value).toEqual('id');
      expect(component.tableColumns()[3].value).toEqual('statementSender');
      expect(component.tableColumns()[4].value).toEqual('responsibleTransportCompaniesDisplay');
      expect(component.tableColumns()[5].value).toEqual('timetableFieldNumber');
      expect(component.tableColumns()[6].value).toEqual('timetableFieldDescription');
      expect(component.tableColumns()[7].value).toEqual('topic');
      expect(component.tableColumns()[8].value).toEqual('dataProtectionChecked');
      expect(component.tableColumns()[9].value).toEqual('documents');
      expect(component.tableColumns()[10].value).toEqual('etagVersion');
    });

    it('should display active table columns timetableHearing for Canton CH', () => {
      //given
      overviewToTabService.setCantonShort('ch');
      //when
      component.tableColumns.set(component.getActiveTableColumns());
      //then
      expect(component.tableColumns().length).toEqual(11);
      expect(component.tableColumns()[0].value).toEqual('statementStatus');
      expect(component.tableColumns()[1].value).toEqual('swissCanton');
      expect(component.tableColumns()[2].value).toEqual('id');
      expect(component.tableColumns()[3].value).toEqual('statementSender');
      expect(component.tableColumns()[4].value).toEqual('responsibleTransportCompaniesDisplay');
      expect(component.tableColumns()[5].value).toEqual('timetableFieldNumber');
      expect(component.tableColumns()[6].value).toEqual('timetableFieldDescription');
      expect(component.tableColumns()[7].value).toEqual('topic');
      expect(component.tableColumns()[8].value).toEqual('dataProtectionChecked');
      expect(component.tableColumns()[9].value).toEqual('documents');
      expect(component.tableColumns()[10].value).toEqual('etagVersion');
    });

    it('should display active table columns timetableHearing for Canton BL', () => {
      //given
      overviewToTabService.setCantonShort('bl');
      //when
      component.tableColumns.set(component.getActiveTableColumns());
      //then
      expect(component.tableColumns().length).toEqual(10);
      expect(component.tableColumns()[0].value).toEqual('statementStatus');
      expect(component.tableColumns()[1].value).toEqual('id');
      expect(component.tableColumns()[2].value).toEqual('statementSender');
      expect(component.tableColumns()[3].value).toEqual('responsibleTransportCompaniesDisplay');
      expect(component.tableColumns()[4].value).toEqual('timetableFieldNumber');
      expect(component.tableColumns()[5].value).toEqual('timetableFieldDescription');
      expect(component.tableColumns()[6].value).toEqual('topic');
      expect(component.tableColumns()[7].value).toEqual('dataProtectionChecked');
      expect(component.tableColumns()[8].value).toEqual('documents');
      expect(component.tableColumns()[9].value).toEqual('etagVersion');
    });

    it('should get statements table', async () => {
      //when
      overviewToTabService.setCantonShort('ch');
      fixture.detectChanges();
      //then
      expect(component.timeTableHearingStatements()).toEqual([timetableHearingStatement, timetableHearingStatement]);
      expect(component.totalCount()).toEqual(2);
      expect(component.isTimetableHearingYearFound()).toBeFalsy();
    });

    it('should return the short form of the Swiss canton', () => {
      const testCanton: SwissCanton = SwissCanton.Bern;
      expect(component.mapToShortCanton(testCanton)).toEqual('BE');
    });

    it('should return the last name of the statement sender', () => {
      const testSender: TimetableHearingStatementSenderV2 = {
        firstName: 'Max',
        lastName: 'Mustermann',
        emails: new Set('muster@muster.com'),
      };
      expect(component.mapToLastname(testSender)).toEqual('Mustermann');
    });

    it('should return true if the documents array is not empty', () => {
      const testDocuments: Array<TimetableHearingStatementDocument> = [
        { id: 1, fileName: 'Document 1', fileSize: 123 },
      ];
      expect(component.isDocumentExisting(testDocuments)).toBe(true);
    });

    it('should open dialog', () => {
      dialogSpy.open.mockReturnValue({
        afterClosed: () => of(null),
      } as ReturnType<MatDialog['open']>);

      component.openTthExportAnonymizationChoiceDialog();

      expect(dialogSpy.open).toHaveBeenCalledTimes(1);
    });

    it('should call downloadCsv(true) when dialog returns isAnonymized=true', () => {
      vi.spyOn(component, 'downloadCsv').mockImplementation(() => {});

      dialogSpy.open.mockReturnValue({
        afterClosed: () => of({ isAnonymized: true }),
      } as ReturnType<MatDialog['open']>);

      component.openTthExportAnonymizationChoiceDialog();

      expect(component.downloadCsv).toHaveBeenCalledTimes(1);
      expect(component.downloadCsv).toHaveBeenCalledWith(true);
    });

    it('should call downloadCsv(false) when dialog returns isAnonymized=false', () => {
      vi.spyOn(component, 'downloadCsv').mockImplementation(() => {});

      dialogSpy.open.mockReturnValue({
        afterClosed: () => of({ isAnonymized: false }),
      } as ReturnType<MatDialog['open']>);

      component.openTthExportAnonymizationChoiceDialog();

      expect(component.downloadCsv).toHaveBeenCalledTimes(1);
      expect(component.downloadCsv).toHaveBeenCalledWith(false);
    });

    describe('collectingActions', () => {
      beforeEach(() => {
        component.statusChangeCollectingActionsEnabled.set(false);
        component.cantonDeliveryCollectingActionsEnabled.set(false);
        component.showCollectingActionButton.set(true);
      });

      it('should enable status change collecting actions when STATUS_CHANGE is selected', () => {
        vi.spyOn(component, 'loadData').mockImplementation(() => {});
        component.collectingActions('STATUS_CHANGE');
        expect(component.statusChangeCollectingActionsEnabled()).toBe(true);
        expect(component.showCollectingActionButton()).toBe(false);
        expect(component.loadData).toHaveBeenCalledTimes(1);
      });

      it('should enable canton delivery collecting actions when CANTON_DELIVERY is selected', () => {
        vi.spyOn(component, 'loadData').mockImplementation(() => {});
        component.collectingActions('CANTON_DELIVERY');
        expect(component.cantonDeliveryCollectingActionsEnabled()).toBe(true);
        expect(component.showCollectingActionButton()).toBe(false);
        expect(component.loadData).toHaveBeenCalledTimes(1);
      });

      it('should not change state when other value is selected', () => {
        vi.spyOn(component, 'loadData').mockImplementation(() => {});
        component.collectingActions('OTHER_ACTION');
        expect(component.statusChangeCollectingActionsEnabled()).toBe(false);
        expect(component.cantonDeliveryCollectingActionsEnabled()).toBe(false);
        expect(component.showCollectingActionButton()).toBe(true);
        expect(component.loadData).not.toHaveBeenCalled();
      });

      it('should call loadData only once for STATUS_CHANGE', () => {
        vi.spyOn(component, 'loadData').mockImplementation(() => {});
        component.collectingActions('STATUS_CHANGE');
        expect(component.loadData).toHaveBeenCalledTimes(1);
      });

      it('should call loadData only once for CANTON_DELIVERY', () => {
        vi.spyOn(component, 'loadData').mockImplementation(() => {});
        component.collectingActions('CANTON_DELIVERY');
        expect(component.loadData).toHaveBeenCalledTimes(1);
      });

      it('should not affect cantonDelivery when STATUS_CHANGE is selected', () => {
        vi.spyOn(component, 'loadData').mockImplementation(() => {});
        component.collectingActions('STATUS_CHANGE');
        expect(component.cantonDeliveryCollectingActionsEnabled()).toBe(false);
      });

      it('should not affect statusChange when CANTON_DELIVERY is selected', () => {
        vi.spyOn(component, 'loadData').mockImplementation(() => {});
        component.collectingActions('CANTON_DELIVERY');
        expect(component.statusChangeCollectingActionsEnabled()).toBe(false);
      });
    });
  });

  describe('HearingOverviewTab Active with checkbox', async () => {
    beforeEach(() => {
      fixture = baseTestConfiguration();
      route = TestBed.inject(ActivatedRoute);
      route.snapshot.data = { hearingStatus: HearingStatus.Active };
      component = fixture.componentInstance;
      component.cantonDeliveryCollectingActionsEnabled.set(true);
      component.statusChangeCollectingActionsEnabled.set(true);
      fixture.detectChanges();
    });

    it('should display active table columns timetableHearing with checkbox', () => {
      //when
      fixture.detectChanges();
      //then
      expect(component.tableColumns().length).toEqual(12);
      expect(component.tableColumns()[0].value).toEqual('id');
      expect(component.tableColumns()[1].value).toEqual('statementStatus');
      expect(component.tableColumns()[2].value).toEqual('swissCanton');
      expect(component.tableColumns()[3].value).toEqual('id');
      expect(component.tableColumns()[4].value).toEqual('statementSender');
      expect(component.tableColumns()[5].value).toEqual('responsibleTransportCompaniesDisplay');
      expect(component.tableColumns()[6].value).toEqual('timetableFieldNumber');
      expect(component.tableColumns()[7].value).toEqual('timetableFieldDescription');
      expect(component.tableColumns()[8].value).toEqual('topic');
      expect(component.tableColumns()[9].value).toEqual('dataProtectionChecked');
      expect(component.tableColumns()[10].value).toEqual('documents');
      expect(component.tableColumns()[11].value).toEqual('etagVersion');
    });
  });

  describe('HearingOverviewTab Planned', async () => {
    const hearingYear: TimetableHearingYear = {
      timetableYear: 2000,
      hearingFrom: moment().toDate(),
      hearingTo: moment().toDate(),
    };
    const hearingYears: TimetableHearingYear[] = [hearingYear, hearingYear];
    mockTimetableHearingYearsService.getHearingYears.mockReturnValue(of(hearingYears));

    beforeEach(() => {
      fixture = baseTestConfiguration();
      route = TestBed.inject(ActivatedRoute);
      overviewToTabService = TestBed.inject(OverviewToTabShareDataService);

      overviewToTabService.setHearingStatus(HearingStatus.Planned);
      overviewToTabService.setCantonShort('ch');
      overviewToTabService.setTimetableHearingYear(hearingYear2000);
      overviewToTabService.setTimetableHearingYearLoading(false);
      overviewToTabService.setTimetableHearingYearFound(false);
      dialogServiceSpy.openDialogDataWithConfirmationResult.mockReturnValue(of(true));

      component = fixture.componentInstance;
      fixture.detectChanges();
    });

    it('isHearingYearActive false', () => {
      expect(component.isHearingYearActive()).toBeFalsy();
    });

    it('should display planned button timetableHearing', () => {
      //when
      fixture.detectChanges();
      //then
      expect(component.showAddNewTimetableHearingButton()).toBeTruthy();
      expect(component.showStartTimetableHearingButton()).toBeFalsy();
      expect(component.showHearingDetail()).toBeTruthy();
      expect(component.showAddNewStatementButton()).toBeFalsy();
      expect(component.showDownloadCsvButton()).toBeFalsy();
    });

    it('should display planned table columns timetableHearing', () => {
      //when
      fixture.detectChanges();
      //then
      expect(component.tableColumns().length).toEqual(7);
      expect(component.tableColumns()[0].value).toEqual('swissCanton');
      expect(component.tableColumns()[1].value).toEqual('id');
      expect(component.tableColumns()[2].value).toEqual('statementSender');
      expect(component.tableColumns()[3].value).toEqual('responsibleTransportCompaniesDisplay');
      expect(component.tableColumns()[4].value).toEqual('timetableFieldNumber');
      expect(component.tableColumns()[5].value).toEqual('timetableFieldDescription');
      expect(component.tableColumns()[6].value).toEqual('documents');
    });

    it('should display planned table columns timetableHearing for Canton CH', () => {
      //given
      overviewToTabService.setCantonShort('ch');
      //when
      component.tableColumns.set(component.getPlannedOrArchivedTableColumns());
      //then
      expect(component.tableColumns().length).toEqual(7);
      expect(component.tableColumns()[0].value).toEqual('swissCanton');
      expect(component.tableColumns()[1].value).toEqual('id');
      expect(component.tableColumns()[2].value).toEqual('statementSender');
      expect(component.tableColumns()[3].value).toEqual('responsibleTransportCompaniesDisplay');
      expect(component.tableColumns()[4].value).toEqual('timetableFieldNumber');
      expect(component.tableColumns()[5].value).toEqual('timetableFieldDescription');
      expect(component.tableColumns()[6].value).toEqual('documents');
    });

    it('should display planned table columns timetableHearing for Canton BL', () => {
      //given
      overviewToTabService.setCantonShort('bl');
      //when
      component.tableColumns.set(component.getPlannedOrArchivedTableColumns());
      //then
      expect(component.tableColumns().length).toEqual(6);
      expect(component.tableColumns()[0].value).toEqual('id');
      expect(component.tableColumns()[1].value).toEqual('statementSender');
      expect(component.tableColumns()[2].value).toEqual('responsibleTransportCompaniesDisplay');
      expect(component.tableColumns()[3].value).toEqual('timetableFieldNumber');
      expect(component.tableColumns()[4].value).toEqual('timetableFieldDescription');
      expect(component.tableColumns()[5].value).toEqual('documents');
    });

    it('should startTimetableHearingYear', () => {
      mockTimetableHearingYearsService.startTimetableHearingYear.mockReturnValue(of(hearingYear2000));

      component.startTimetableHearing();

      expect(mockTimetableHearingYearsService.startTimetableHearingYear).toHaveBeenCalledTimes(1);
      expect(mockTimetableHearingYearsService.startTimetableHearingYear).toHaveBeenCalledWith(2000);
    });
  });

  describe('HearingOverviewTab Archived', async () => {
    const hearingYear: TimetableHearingYear = {
      timetableYear: 2000,
      hearingFrom: moment().toDate(),
      hearingTo: moment().toDate(),
    };

    const hearingYears: TimetableHearingYear[] = [hearingYear, hearingYear];

    mockTimetableHearingYearsService.getHearingYears.mockReturnValue(of(hearingYears));

    beforeEach(() => {
      fixture = baseTestConfiguration();
      route = TestBed.inject(ActivatedRoute);
      overviewToTabService = TestBed.inject(OverviewToTabShareDataService);

      overviewToTabService.setHearingStatus(HearingStatus.Archived);
      overviewToTabService.setCantonShort('ch');
      overviewToTabService.setTimetableHearingYear(hearingYear2000);
      overviewToTabService.setTimetableHearingYearLoading(false);
      overviewToTabService.setTimetableHearingYearFound(true);

      component = fixture.componentInstance;
      fixture.detectChanges();
    });

    it('isHearingYearActive false', () => {
      overviewToTabService.setHearingStatus(HearingStatus.Planned);

      expect(component.isHearingYearActive()).toBeFalsy();
    });

    it('should display archived button timetableHearing', () => {
      //when
      fixture.detectChanges();
      //then
      expect(component.showManageTimetableHearingButton()).toBeFalsy();
      expect(component.showAddNewStatementButton()).toBeFalsy();
      expect(component.showStartTimetableHearingButton()).toBeFalsy();
      expect(component.showAddNewTimetableHearingButton()).toBeFalsy();
      expect(component.showHearingDetail()).toBeFalsy();
      expect(component.showDownloadCsvButton()).toBeTruthy();
    });

    it('should display archived table columns timetableHearing', () => {
      //when
      fixture.detectChanges();
      //then
      expect(component.tableColumns().length).toEqual(7);
      expect(component.tableColumns()[0].value).toEqual('swissCanton');
      expect(component.tableColumns()[1].value).toEqual('id');
      expect(component.tableColumns()[2].value).toEqual('statementSender');
      expect(component.tableColumns()[3].value).toEqual('responsibleTransportCompaniesDisplay');
      expect(component.tableColumns()[4].value).toEqual('timetableFieldNumber');
      expect(component.tableColumns()[5].value).toEqual('timetableFieldDescription');
      expect(component.tableColumns()[6].value).toEqual('documents');
    });

    it('should display archived table columns timetableHearing for Canton CH', () => {
      //given
      overviewToTabService.setCantonShort('ch');
      //when
      component.tableColumns.set(component.getPlannedOrArchivedTableColumns());
      //then
      expect(component.tableColumns().length).toEqual(7);
      expect(component.tableColumns()[0].value).toEqual('swissCanton');
      expect(component.tableColumns()[1].value).toEqual('id');
      expect(component.tableColumns()[2].value).toEqual('statementSender');
      expect(component.tableColumns()[3].value).toEqual('responsibleTransportCompaniesDisplay');
      expect(component.tableColumns()[4].value).toEqual('timetableFieldNumber');
      expect(component.tableColumns()[5].value).toEqual('timetableFieldDescription');
      expect(component.tableColumns()[6].value).toEqual('documents');
    });

    it('should display archived table columns timetableHearing for Canton BL', () => {
      //given
      overviewToTabService.setCantonShort('bl');
      //when
      component.tableColumns.set(component.getPlannedOrArchivedTableColumns());
      //then
      expect(component.tableColumns().length).toEqual(6);
      expect(component.tableColumns()[0].value).toEqual('id');
      expect(component.tableColumns()[1].value).toEqual('statementSender');
      expect(component.tableColumns()[2].value).toEqual('responsibleTransportCompaniesDisplay');
      expect(component.tableColumns()[3].value).toEqual('timetableFieldNumber');
      expect(component.tableColumns()[4].value).toEqual('timetableFieldDescription');
      expect(component.tableColumns()[5].value).toEqual('documents');
    });
  });
});

@Component({
  selector: 'atlas-table',
  template: '<ng-content />',
})
class MockProjectingTableComponent<DATATYPE> {
  readonly tableData = input<DATATYPE[]>([]);
  readonly tableFilterConfig = input<TableFilter<unknown>[][]>([]);
  readonly tableColumns = input.required<TableColumn<DATATYPE>[]>();
  readonly totalCount = input.required<number>();
  readonly checkBoxModeEnabled = input(false);
  readonly checkBoxSelection = input(new SelectionModel<TimetableHearingStatementV2>(true, []));

  readonly checkedBoxEvent = output<SelectionModel<TimetableHearingStatementV2>>();
  readonly editElementEvent = output<DATATYPE>();
  readonly changeDropdownEvent = output<ColumnDropDownEvent<TimetableHearingStatementV2>>();
  readonly tableChanged = output<TablePagination>();
}

/**
 * Renders the real collecting-action controls (the production MockTableComponent swallows
 * projected content) so that OnPush refresh of the bulk-selection state is asserted on the DOM.
 */
describe('TimetableHearingOverviewDetailComponent bulk collecting actions', () => {
  let component: OverviewDetailComponent;
  let fixture: ComponentFixture<OverviewDetailComponent>;
  let overviewToTabService: OverviewToTabShareDataService;
  let tableMock: MockProjectingTableComponent<TimetableHearingStatementV2>;

  const statementA: TimetableHearingStatementV2 = { ...timetableHearingStatement, id: 1 };
  const statementB: TimetableHearingStatementV2 = { ...timetableHearingStatement, id: 2 };

  function statusChangeSelect(): { disabled: boolean } | null {
    const debugElement = fixture.debugElement
      .queryAll(By.directive(AtlasSelectComponent))
      .find((element) => element.componentInstance.dataCy() === 'collect-status-change-action-type');
    return debugElement ? { disabled: debugElement.componentInstance.field()().disabled() } : null;
  }

  async function enterStatusChangeMode(): Promise<void> {
    component.collectingActions('STATUS_CHANGE');
    await fixture.whenStable();
  }

  async function selectRows(...rows: TimetableHearingStatementV2[]): Promise<void> {
    const selection = new SelectionModel<TimetableHearingStatementV2>(true, [...rows]);
    tableMock.checkedBoxEvent.emit(selection);
    await fixture.whenStable();
  }

  beforeEach(async () => {
    mockTimetableHearingStatementsService.getStatements.mockReturnValue(of(containerTimetableHearingStatement));
    mockTimetableHearingYearsService.getHearingYears.mockReturnValue(of([hearingYear2000, hearingYear2001]));

    dialogServiceSpy = {
      openDialogDataWithConfirmationResult: vi.fn().mockReturnValue(of(true)),
      openCustomDataWithConfirmationResult: vi.fn().mockReturnValue(of(true)),
    };

    TestBed.configureTestingModule({
      imports: [
        AppTestingModule,
        OverviewDetailComponent,
        AtlasSelectComponent,
        AtlasLabelFieldComponent,
        MockAtlasFieldErrorComponent,
        AtlasSpacerComponent,
        MockAppTthOverviewTabHeadingComponent,
        MockProjectingTableComponent,
        MockAtlasButtonComponent,
      ],
      providers: [
        provideZonelessChangeDetection(),
        {
          provide: TimetableHearingStatementInternalService,
          useValue: mockTimetableHearingStatementsService,
        },
        {
          provide: TimetableHearingYearInternalService,
          useValue: mockTimetableHearingYearsService,
        },
        OverviewToTabShareDataService,
        { provide: TranslatePipe },
        { provide: DisplayDatePipe },
        { provide: PermissionService, useValue: adminPermissionServiceMock },
        { provide: MatDialog, useValue: dialogSpy },
        { provide: DialogService, useValue: dialogServiceSpy },
      ],
    }).overrideComponent(OverviewDetailComponent, {
      remove: { imports: [TableComponent] },
      add: { imports: [MockProjectingTableComponent] },
    });

    fixture = TestBed.createComponent(OverviewDetailComponent);
    component = fixture.componentInstance;
    overviewToTabService = TestBed.inject(OverviewToTabShareDataService);

    overviewToTabService.setHearingStatus(HearingStatus.Active);
    overviewToTabService.setCantonShort('ch');
    overviewToTabService.setTimetableHearingYear({ ...hearingYear2000, statementEditable: true });
    overviewToTabService.setTimetableHearingYearFound(true);
    overviewToTabService.setTimetableHearingYearLoading(false);

    await fixture.whenStable();
    tableMock = fixture.debugElement.query(By.directive(MockProjectingTableComponent)).componentInstance;
  });

  it('should keep bulk action dropdown disabled while no row is selected', async () => {
    await enterStatusChangeMode();

    expect(component.selectedItems()).toEqual([]);
    expect(statusChangeSelect()?.disabled).toBe(true);
  });

  it('should enable the bulk action dropdown as soon as rows are selected', async () => {
    await enterStatusChangeMode();
    expect(statusChangeSelect()?.disabled).toBe(true);

    await selectRows(statementA, statementB);

    expect(component.selectedItems()).toEqual([statementA, statementB]);
    expect(statusChangeSelect()?.disabled).toBe(false);
  });

  it('should disable the bulk action dropdown again when the selection is cleared', async () => {
    await enterStatusChangeMode();
    await selectRows(statementA);
    expect(statusChangeSelect()?.disabled).toBe(false);

    await selectRows();

    expect(component.selectedItems()).toEqual([]);
    expect(statusChangeSelect()?.disabled).toBe(true);
  });

  it('should reload the list exactly once after a successful bulk status change', async () => {
    await enterStatusChangeMode();
    await selectRows(statementA, statementB);
    dialogServiceSpy.openDialogDataWithConfirmationResult.mockReturnValue(of(true));
    mockTimetableHearingStatementsService.getStatements.mockClear();

    component.collectingStatusChangeAction(StatementStatus.Accepted);
    await fixture.whenStable();

    expect(mockTimetableHearingStatementsService.getStatements).toHaveBeenCalledTimes(1);
    expect(component.selectedItems()).toEqual([]);
    expect(component.statusChangeCollectingActionsEnabled()).toBe(false);
    expect(component.showCollectingActionButton()).toBe(true);
  });

  it('should reload the list exactly once after a successful bulk canton delivery', async () => {
    component.collectingActions('CANTON_DELIVERY');
    await fixture.whenStable();
    await selectRows(statementA);
    dialogServiceSpy.openDialogDataWithConfirmationResult.mockReturnValue(of(true));
    mockTimetableHearingStatementsService.getStatements.mockClear();

    component.collectingCantonDeliveryAction('be');
    await fixture.whenStable();

    expect(mockTimetableHearingStatementsService.getStatements).toHaveBeenCalledTimes(1);
    expect(component.cantonDeliveryCollectingActionsEnabled()).toBe(false);
  });

  it('should preserve the selection and the mode when a bulk action is not confirmed', async () => {
    await enterStatusChangeMode();
    await selectRows(statementA, statementB);
    dialogServiceSpy.openDialogDataWithConfirmationResult.mockReturnValue(of(false));
    mockTimetableHearingStatementsService.getStatements.mockClear();

    component.collectingStatusChangeAction(StatementStatus.Accepted);
    await fixture.whenStable();

    expect(component.selectedItems()).toEqual([statementA, statementB]);
    expect(component.statusChangeCollectingActionsEnabled()).toBe(true);
    expect(statusChangeSelect()?.disabled).toBe(false);
    expect(mockTimetableHearingStatementsService.getStatements).not.toHaveBeenCalled();
  });

  it('should not run a bulk action when nothing is selected', async () => {
    await enterStatusChangeMode();
    dialogServiceSpy.openDialogDataWithConfirmationResult.mockClear();

    component.collectingStatusChangeAction(StatementStatus.Accepted);
    component.collectingCantonDeliveryAction('be');
    await fixture.whenStable();

    expect(dialogServiceSpy.openDialogDataWithConfirmationResult).not.toHaveBeenCalled();
  });

  it('should reload exactly once when an effect dependency changes', async () => {
    mockTimetableHearingStatementsService.getStatements.mockClear();

    overviewToTabService.setCantonShort('be');
    await fixture.whenStable();

    expect(mockTimetableHearingStatementsService.getStatements).toHaveBeenCalledTimes(1);
  });

  it('should reload exactly once when entering a collecting action mode', async () => {
    mockTimetableHearingStatementsService.getStatements.mockClear();

    await enterStatusChangeMode();

    expect(mockTimetableHearingStatementsService.getStatements).toHaveBeenCalledTimes(1);
    expect(component.isCheckBoxModeActive()).toBe(true);
  });

  it('should not reload while the hearing year is still loading', async () => {
    mockTimetableHearingStatementsService.getStatements.mockClear();

    overviewToTabService.setTimetableHearingYearLoading(true);
    overviewToTabService.setCantonShort('be');
    await fixture.whenStable();

    expect(mockTimetableHearingStatementsService.getStatements).not.toHaveBeenCalled();
  });

  it('should render the freshly loaded rows and total count', async () => {
    mockTimetableHearingStatementsService.getStatements.mockReturnValue(of({ objects: [statementA], totalCount: 1 }));

    overviewToTabService.setCantonShort('be');
    await fixture.whenStable();

    expect(component.timeTableHearingStatements()).toEqual([statementA]);
    expect(component.totalCount()).toEqual(1);
    expect(tableMock.tableData()).toEqual([statementA]);
    expect(tableMock.totalCount()).toEqual(1);
  });
});
