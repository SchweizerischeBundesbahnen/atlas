import { Component, input, output, provideZonelessChangeDetection } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Field, FieldTree } from '@angular/forms/signals';
import { beforeEach, describe, expect, it, type Mocked, vi } from 'vitest';
import { of } from 'rxjs';
import { StatementDataComponent } from './statement-data.component';
import { translateServiceProvider } from '../../../../app.testing.mocks';
import { createStatementForm, statement } from '../statement-test-util';
import { AtlasTuSelectComponent } from '../../../../core/form-components/atlas-tu-select/atlas-tu-select.component';
import { AtlasTtfnSelectComponent } from '../../../../core/form-components/atlas-ttfn-select/atlas-ttfn-select.component';
import { TransportCompany } from '../../../../api';
import { TimetableHearingStatementInternalService } from '../../../../api/service/tth/timetable-hearing-statement-internal.service';
import { StatementDetailFormModel } from '../statement-detail/statement-detail-form';

@Component({ selector: 'atlas-tu-select', template: '' })
class MockAtlasTuSelectComponent {
  readonly field = input.required<Field<TransportCompany[]>>();
  readonly formModus = input(true);
}

@Component({ selector: 'atlas-ttfn-select', template: '' })
class MockAtlasTtfnSelectComponent {
  readonly field = input.required<Field<string | null>>();
  readonly formModus = input(true);
  readonly required = input(true);
  readonly ttfnSelectionChanged = output<string | null>();
}

const transportCompany: TransportCompany = {
  id: 1234,
  description: 'SBB',
};

describe('StatementData', () => {
  let component: StatementDataComponent;
  let fixture: ComponentFixture<StatementDataComponent>;
  let statementForm: FieldTree<StatementDetailFormModel>;
  let statementService: Mocked<Pick<TimetableHearingStatementInternalService, 'getResponsibleTransportCompanies'>>;

  beforeEach(async () => {
    statementService = {
      getResponsibleTransportCompanies: vi.fn().mockReturnValue(of([transportCompany])),
    };
    TestBed.configureTestingModule({
      imports: [StatementDataComponent],
      providers: [
        provideZonelessChangeDetection(),
        translateServiceProvider,
        { provide: TimetableHearingStatementInternalService, useValue: statementService },
      ],
    }).overrideComponent(StatementDataComponent, {
      remove: { imports: [AtlasTuSelectComponent, AtlasTtfnSelectComponent] },
      add: { imports: [MockAtlasTuSelectComponent, MockAtlasTtfnSelectComponent] },
    });

    statementForm = createStatementForm();
    fixture = TestBed.createComponent(StatementDataComponent);
    component = fixture.componentInstance;
    fixture.componentRef.setInput('statementForm', statementForm);
    fixture.componentRef.setInput('statement', statement);
    await fixture.whenStable();
  });

  it('should render the statement id in the title', () => {
    expect(fixture.nativeElement.querySelector('h1').textContent).toContain('1234');
  });

  it('should load responsible transport companies of the previous timetable year on ttfn selection', () => {
    component.ttfnSelectionChanged('ch:1:ttfnid:100');

    expect(statementService.getResponsibleTransportCompanies).toHaveBeenCalledWith('ch:1:ttfnid:100', 2024);
    expect(statementForm.responsibleTransportCompanies().value()).toEqual([transportCompany]);
  });

  it('should not load transport companies when the ttfn is cleared', () => {
    component.ttfnSelectionChanged(null);

    expect(statementService.getResponsibleTransportCompanies).not.toHaveBeenCalled();
  });
});
