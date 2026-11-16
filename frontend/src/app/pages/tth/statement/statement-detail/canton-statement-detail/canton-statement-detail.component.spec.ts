import {
  HearingStatus,
  StatementStatus,
  SwissCanton,
  TimetableHearingStatementAlternating,
  TimetableHearingStatementV2,
  TimetableHearingYear,
  TransportCompany,
} from '../../../../../api';
import { ActivatedRoute, Router } from '@angular/router';
import { BehaviorSubject, EMPTY, of, Subject } from 'rxjs';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { TranslatePipe } from '@ngx-translate/core';
import { CantonStatementDetailComponent } from './canton-statement-detail.component';
import { adminPermissionServiceMock, translateServiceProvider } from '../../../../../app.testing.mocks';
import { By } from '@angular/platform-browser';
import { LoadingSpinnerService } from '../../../../../core/components/loading-spinner/loading-spinner.service';
import { StatementShareService } from '../../../overview-detail/statement-share-service';
import { PermissionService } from '../../../../../core/auth/permission/permission.service';
import { TimetableHearingStatementInternalService } from '../../../../../api/service/tth/timetable-hearing-statement-internal.service';
import { TimetableHearingYearInternalService } from '../../../../../api/service/tth/timetable-hearing-year-internal.service';
import { TimetableYearChangeInternalService } from '../../../../../api/service/lidi/timetable-year-change-internal.service';
import { afterEach, beforeEach, describe, expect, it, type Mocked, vi } from 'vitest';
import { provideZonelessChangeDetection } from '@angular/core';
import { DialogService } from '../../../../../core/components/dialog/dialog.service';
import { mock, mockClear } from 'vitest-mock-extended';
import { Pages } from '../../../../pages';
import { StatementDialogData } from '../../statement-dialog/statement.dialog.component';

const existingStatement: TimetableHearingStatementV2 = {
  id: 1,
  swissCanton: SwissCanton.Bern,
  statement: 'Öper isch am YB-Match gsi',
  editor: 'Harry Potter',
  statementSender: {
    emails: new Set('fan@yb.ch'),
  },
  documents: [
    { id: 123, fileName: 'fileName', fileSize: 1234, anonymous: true },
    { id: 234, fileName: 'fileName.pdf', fileSize: 1234, anonymous: false },
  ],
};

const years: TimetableHearingYear[] = [
  {
    timetableYear: 2024,
    hearingFrom: new Date('2023-05-1'),
    hearingTo: new Date('2023-05-31'),
  },
];

let component: CantonStatementDetailComponent;
let fixture: ComponentFixture<CantonStatementDetailComponent>;
let router: Router;

const mockStatementShareService: Mocked<
  Pick<StatementShareService, 'getCloneStatement' | 'clearCachedStatement'> & {
    statement: TimetableHearingStatementV2;
  }
> = {
  getCloneStatement: vi.fn().mockReturnValue(existingStatement),
  clearCachedStatement: vi.fn(),
  statement: existingStatement,
};
const mockTimetableHearingYearsService: Mocked<Pick<TimetableHearingYearInternalService, 'getHearingYears'>> = {
  getHearingYears: vi.fn(),
};

const mockTimetableHearingStatementsService: Mocked<
  Pick<
    TimetableHearingStatementInternalService,
    | 'createStatement'
    | 'getNextStatement'
    | 'getPreviousStatement'
    | 'getResponsibleTransportCompanies'
    | 'updateHearingStatement'
    | 'getStatementDocument'
  >
> = {
  createStatement: vi.fn(),
  getNextStatement: vi.fn(),
  getPreviousStatement: vi.fn(),
  getResponsibleTransportCompanies: vi.fn(),
  updateHearingStatement: vi.fn(),
  getStatementDocument: vi.fn(),
};

const timetableYearChangeInternalServiceSpy: Mocked<
  Pick<TimetableYearChangeInternalService, 'getTimetableYearChange'>
> = {
  getTimetableYearChange: vi.fn().mockReturnValue(EMPTY),
};

const alternation: TimetableHearingStatementAlternating = {
  timetableHearingStatement: existingStatement,
  pageable: {
    pageNumber: 1,
  },
};
const transportCompany: TransportCompany = {
  number: '#0001',
  businessRegisterName: 'Schweizerische Bundesbahnen SBB',
};
mockTimetableHearingStatementsService.getNextStatement.mockReturnValue(of(alternation));
mockTimetableHearingStatementsService.getPreviousStatement.mockReturnValue(of(alternation));
mockTimetableHearingStatementsService.getResponsibleTransportCompanies.mockReturnValue(of([transportCompany]));
mockStatementShareService.getCloneStatement.mockReturnValue(existingStatement);

const blob = 'Blob' as unknown as Blob;
mockTimetableHearingStatementsService.getStatementDocument.mockReturnValue(of(blob));

const dialogService = mock<DialogService>();

describe('StatementDetailComponent for existing statement', () => {
  beforeEach(() => {
    const mockRoute = {
      snapshot: {
        data: {
          statement: existingStatement,
        },
        params: {
          canton: 'be',
        },
      },
    };
    setupTestBed(mockRoute);

    fixture = TestBed.createComponent(CantonStatementDetailComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
    router = TestBed.inject(Router);
  });

  it('should be created', () => {
    expect(component).toBeTruthy();
    expect(component.isNew()).toBe(false);
  });

  it('should load existing Statement form successfully', () => {
    expect(component.statementForm.statement().value()).toBe(existingStatement.statement);
  });

  it('should switch to edit mode successfully', () => {
    expect(component.statementForm().disabled()).toBe(true);

    component.toggleEdit();
    expect(component.editMode()).toBe(true);
    expect(component.statementForm().disabled()).toBe(false);
  });

  it('should not enable form when hearingStatus is Archived', () => {
    component.hearingStatus.set(HearingStatus.Archived);

    expect(component.statementForm().disabled()).toBe(true);
  });

  it('should not enable form when hearingStatus is Archived and clicking on toggleEdit', () => {
    //given
    component.hearingStatus.set(HearingStatus.Archived);

    //when
    component.toggleEdit();

    //then
    expect(component.editMode()).toBe(false);
    expect(component.statementForm().disabled()).toBe(true);
  });

  it('should go to next statement', () => {
    component.hearingStatus.set(HearingStatus.Archived);

    component.next();
    expect(mockTimetableHearingStatementsService.getNextStatement).toHaveBeenCalledTimes(1);
  });

  it('should go to previous statement', () => {
    component.hearingStatus.set(HearingStatus.Archived);

    component.previous();
    expect(mockTimetableHearingStatementsService.getPreviousStatement).toHaveBeenCalledTimes(1);
  });

  it('should update statement', () => {
    mockTimetableHearingStatementsService.updateHearingStatement.mockReturnValue(of(existingStatement));
    component.toggleEdit();
    expect(component.editMode()).toBe(true);

    component.statementForm.timetableYear().value.set(2025);
    component.statementForm.statementStatus().value.set(StatementStatus.Received);
    component.statementForm.statement().value.set('New comment');
    component.statementForm.statementSender.emails().value.set(['test@bav.ch']);
    component.save();
    expect(mockTimetableHearingStatementsService.updateHearingStatement).toHaveBeenCalledTimes(1);
    expect(mockTimetableHearingStatementsService.updateHearingStatement.mock.calls[0][1]).toEqual(
      expect.objectContaining({ id: 1, timetableYear: 2025, statement: 'New comment' })
    );
  });

  it('should ask for a transfer comment when the canton changed on save', () => {
    //given
    vi.spyOn(router, 'navigate').mockResolvedValue(true);
    component.toggleEdit();
    component.statementForm.swissCanton().value.set(SwissCanton.Zurich);
    //when
    component.save();
    //then
    expect(mockTimetableHearingStatementsService.updateHearingStatement).not.toHaveBeenCalled();
    const dialogData = dialogService.openCustomDataWithConfirmationResult.mock.calls[0][0] as StatementDialogData;
    expect(dialogData.toApiModel()).toEqual(
      expect.objectContaining({
        editor: existingStatement.editor,
        swissCanton: SwissCanton.Zurich,
        oldSwissCanton: SwissCanton.Bern,
      })
    );
    expect(router.navigate).toHaveBeenCalledWith(['..', 1], expect.any(Object));
  });

  it('should removeDocument', () => {
    //given
    component.toggleEdit();
    expect(component.documents().length).toBe(2);

    //when
    component.removeDocument('fileName.pdf');
    //then
    expect(component.documents().map((document) => document.fileName)).toEqual(['fileName']);
    expect(component.statementForm.documents().dirty()).toBe(true);
  });

  it('should downloadLocalFile', () => {
    //given
    expect(component.uploadedFiles().length).toBe(2);
    mockTimetableHearingStatementsService.updateHearingStatement.mockReturnValue(of(existingStatement));
    const blob = 'Blob' as unknown as Blob;
    mockTimetableHearingStatementsService.getStatementDocument.mockReturnValue(of(blob));
    const documents = existingStatement.documents;
    //when
    component.downloadLocalFile(1, documents);
    //then
    expect(component.uploadedFiles().length).toBe(4);
    expect(component.uploadedFiles()[0].name).toBeDefined();
    expect(component.uploadedFiles()[1].name).toBeDefined();
  });

  it('should open data protection dialog and reload on save', () => {
    //given
    vi.spyOn(router, 'navigate').mockResolvedValue(true);
    //when
    component.openDataProtectionCheck();
    //then
    expect(dialogService.openCustomDataWithConfirmationResult).toHaveBeenCalledTimes(1);
    expect(router.navigate).toHaveBeenCalledTimes(1);
  });

  it('should go to dossier', () => {
    //given
    component.statement.set({
      id: 1,
      swissCanton: SwissCanton.Bern,
      statement: 'Öper isch am YB-Match gsi',
      statementSender: {
        emails: new Set('fan@yb.ch'),
      },
      dossierId: 123,
    });

    vi.spyOn(router, 'navigate').mockResolvedValue(true);
    //when
    component.goToDossier();
    //then
    expect(router.navigate).toHaveBeenCalledWith(['../..', Pages.TTH_DOSSIERS.path, 123], expect.any(Object));
  });
});

describe('test editButton', () => {
  function setup(hearingStatus: HearingStatus) {
    const mockRoute = {
      snapshot: {
        data: {
          statement: existingStatement,
          hearingStatus,
        },
        params: {
          canton: 'be',
        },
      },
    };
    setupTestBed(mockRoute);

    mockTimetableHearingYearsService.getHearingYears.mockReturnValue(
      of([
        {
          ...years[0],
          statementEditable: true,
        },
      ])
    );

    fixture = TestBed.createComponent(CantonStatementDetailComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
    router = TestBed.inject(Router);
  }

  it('should not show edit button when HearingStatus is Archived', () => {
    setup(HearingStatus.Archived);

    const buttons = fixture.debugElement.queryAll(By.css('atlas-button'));
    const buttonsText = buttons.map((button) => button.nativeElement.attributes['buttontext']?.value);
    expect(buttonsText).not.toContain('COMMON.EDIT');
  });

  it('should show edit button when HearingStatus is not Archived and statement is editable', () => {
    setup(HearingStatus.Active);

    const buttons = fixture.debugElement.queryAll(By.css('atlas-button'));
    const buttonsText = buttons.map((button) => button.nativeElement.attributes['buttontext']?.value);
    expect(buttonsText).toContain('COMMON.EDIT');
  });
});

describe('StatementDetailComponent for new statement', () => {
  beforeEach(() => {
    const mockRoute = {
      snapshot: {
        data: {
          statement: undefined,
        },
        params: {
          canton: 'be',
        },
      },
    };
    setupTestBed(mockRoute);

    fixture = TestBed.createComponent(CantonStatementDetailComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
    router = TestBed.inject(Router);
  });

  it('should create', () => {
    expect(component).toBeTruthy();
    expect(component.isNew()).toBe(true);
  });

  describe('create new statement', () => {
    it('successfully', () => {
      vi.spyOn(router, 'navigate').mockResolvedValue(true);
      mockTimetableHearingStatementsService.createStatement.mockReturnValue(of(existingStatement));

      component.statementForm.swissCanton().value.set(SwissCanton.Bern);
      component.statementForm.statement().value.set('my yb busses');
      component.statementForm.statementSender.emails().value.set(['fan@yb.ch']);
      fixture.detectChanges();

      component.save();
      expect(mockTimetableHearingStatementsService.createStatement).toHaveBeenCalledTimes(1);

      fixture.detectChanges();

      const snackBarContainer = fixture.nativeElement.parentElement.querySelector('mat-snack-bar-container');
      expect(snackBarContainer).toBeDefined();
      expect(snackBarContainer.textContent.trim()).toBe('TTH.STATEMENT.NOTIFICATION.ADD_SUCCESS');
      expect(snackBarContainer.classList).toContain('success');
      expect(router.navigate).toHaveBeenCalledTimes(1);
    });
  });
});

describe('StatementDetailComponent duplicating a statement', () => {
  afterEach(() => mockTimetableHearingStatementsService.getStatementDocument.mockReturnValue(of(blob)));

  it('should show the copied documents in the file upload once they are downloaded', () => {
    const documentDownload = new Subject<Blob>();
    mockTimetableHearingStatementsService.getStatementDocument.mockReturnValue(documentDownload);
    const mockRoute = { snapshot: { data: { statement: undefined }, params: { canton: 'be' } } };
    setupTestBed(mockRoute);

    fixture = TestBed.createComponent(CantonStatementDetailComponent);
    fixture.detectChanges();
    const renderedFiles = () =>
      fixture.debugElement.query(By.css('atlas-file-upload')).queryAll(By.css('atlas-file')).length;
    expect(renderedFiles()).toBe(0);

    documentDownload.next(blob);
    fixture.detectChanges();

    expect(renderedFiles()).toBe(2);
  });
});

function setupTestBed(activatedRoute: { snapshot: { data: { statement: undefined | TimetableHearingStatementV2 } } }) {
  mockClear(dialogService);
  dialogService.openCustomDataWithConfirmationResult.mockReturnValue(of(true));

  mockTimetableHearingYearsService.getHearingYears.mockReturnValue(of(years));

  TestBed.configureTestingModule({
    providers: [
      provideZonelessChangeDetection(),
      translateServiceProvider,
      {
        provide: LoadingSpinnerService,
        useValue: { loading: new BehaviorSubject(false) },
      },
      {
        provide: TimetableHearingYearInternalService,
        useValue: mockTimetableHearingYearsService,
      },
      {
        provide: TimetableHearingStatementInternalService,
        useValue: mockTimetableHearingStatementsService,
      },
      {
        provide: TimetableYearChangeInternalService,
        useValue: timetableYearChangeInternalServiceSpy,
      },
      {
        provide: StatementShareService,
        useValue: mockStatementShareService,
      },
      {
        provide: DialogService,
        useValue: dialogService,
      },
      { provide: PermissionService, useValue: adminPermissionServiceMock },
      { provide: TranslatePipe },
      {
        provide: ActivatedRoute,
        useValue: activatedRoute,
      },
    ],
  });
}
