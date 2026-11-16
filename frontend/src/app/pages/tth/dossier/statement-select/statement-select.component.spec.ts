import { ComponentFixture, TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it, type Mocked, vi } from 'vitest';
import { provideZonelessChangeDetection } from '@angular/core';
import { StatementSelectComponent } from './statement-select.component';
import { ActivatedRoute, Router } from '@angular/router';
import { of, Subject } from 'rxjs';
import { SwissCanton, TimetableHearingStatementV2 } from '../../../../api';
import { TimetableHearingStatementInternalService } from '../../../../api/service/tth/timetable-hearing-statement-internal.service';
import { FormatPipe } from '../../../../core/components/table/pipe/format.pipe';
import { TranslatePipe } from '@ngx-translate/core';
import { mock } from 'vitest-mock-extended';
import { translateServiceProvider } from '../../../../app.testing.mocks';

const statement: TimetableHearingStatementV2 = {
  id: 456,
  swissCanton: SwissCanton.Bern,
  statement: 'Mehr Bös pls',
  statementSender: {
    emails: new Set('me@sbb.ch'),
  },
  documents: [],
};
const timetableHearingStatementInternalService: Mocked<Pick<TimetableHearingStatementInternalService, 'getStatement'>> =
  {
    getStatement: vi.fn().mockReturnValue(of(statement)),
  };
const router = mock<Router>();

describe('StatementSelectComponent', () => {
  let component: StatementSelectComponent;
  let fixture: ComponentFixture<StatementSelectComponent>;

  const activatedRoute = {
    snapshot: {
      data: {
        dossier: undefined,
      },
    },
  };

  beforeEach(() => {
    router.navigate.mockResolvedValue(true);
    timetableHearingStatementInternalService.getStatement.mockClear();
    TestBed.configureTestingModule({
      providers: [
        provideZonelessChangeDetection(),
        {
          provide: ActivatedRoute,
          useValue: activatedRoute,
        },
        {
          provide: Router,
          useValue: router,
        },
        {
          provide: TimetableHearingStatementInternalService,
          useValue: timetableHearingStatementInternalService,
        },
        {
          provide: TranslatePipe,
          useValue: mock<TranslatePipe>(),
        },
        translateServiceProvider,
        FormatPipe,
      ],
    });

    fixture = TestBed.createComponent(StatementSelectComponent);
    fixture.componentRef.setInput('selectedStatements', [1000]);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should remove statement', () => {
    component.selectedStatements.set([1000]);

    component.removeStatement({ id: 1000 } as TimetableHearingStatementV2);

    expect(component.selectedStatements()).toEqual([]);
  });

  it('should go to statement', () => {
    component.goToStatement(statement);

    expect(router.navigate).toHaveBeenCalledWith(['timetable-hearing', 'be', 'active', 'statements', 456]);
  });

  it('should emit the selectedStatements model to the parent when a statement is removed', async () => {
    const emitted: number[][] = [];
    fixture.componentRef.setInput('selectedStatements', [1000, 1001]);
    component.selectedStatements.subscribe((value) => emitted.push(value));
    await fixture.whenStable();

    component.removeStatement({ id: 1000 } as TimetableHearingStatementV2);
    await fixture.whenStable();

    expect(emitted).toEqual([[1001]]);
    expect(component.selectedStatements()).toEqual([1001]);
  });

  it('should load the selected statements into the table signal', async () => {
    await fixture.whenStable();

    expect(component.statements()).toEqual([statement]);
  });

  it('should refresh the rendered table when the selection changes', async () => {
    await fixture.whenStable();
    expect(fixture.nativeElement.querySelector('atlas-table')).not.toBeNull();

    component.selectedStatements.set([]);
    await fixture.whenStable();

    expect(component.statements()).toEqual([]);
    expect(fixture.nativeElement.querySelector('atlas-table')).toBeNull();
    expect(fixture.nativeElement.textContent).toContain('TTH.DOSSIER.NO_STATEMENTS');
  });

  it('should reload exactly once per selection change', async () => {
    await fixture.whenStable();
    timetableHearingStatementInternalService.getStatement.mockClear();

    component.selectedStatements.set([1001]);
    await fixture.whenStable();

    expect(timetableHearingStatementInternalService.getStatement).toHaveBeenCalledTimes(1);
    expect(timetableHearingStatementInternalService.getStatement).toHaveBeenCalledWith(1001);
  });

  it('should drop the remove column when showRemoveOption is false', async () => {
    const withRemove = component.tableColumns().length;

    fixture.componentRef.setInput('showRemoveOption', false);
    await fixture.whenStable();

    expect(component.tableColumns().length).toEqual(withRemove - 1);
  });

  it('should ignore the response of an outdated selection', async () => {
    await fixture.whenStable();
    const slowResponse = new Subject<TimetableHearingStatementV2>();
    const newerStatement = { ...statement, id: 1002 };
    timetableHearingStatementInternalService.getStatement.mockReturnValueOnce(slowResponse);
    timetableHearingStatementInternalService.getStatement.mockReturnValueOnce(of(newerStatement));

    component.selectedStatements.set([1001]);
    await fixture.whenStable();
    component.selectedStatements.set([1002]);
    await fixture.whenStable();
    slowResponse.next({ ...statement, id: 1001 });
    slowResponse.complete();

    expect(component.statements()).toEqual([newerStatement]);
  });
});
