import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { FieldTree, form } from '@angular/forms/signals';
import {
  SwissCanton,
  TimetableHearingStatementResponsibleTransportCompany,
  TimetableHearingStatementV2,
} from '../../../api';
import { StatementDetailForm, StatementDetailFormModel } from './statement-detail/statement-detail-form';

const responsibleTransportCompanies: Array<TimetableHearingStatementResponsibleTransportCompany> = [
  {
    id: 1,
    number: '123456',
    abbreviation: 'sbb',
    businessRegisterName: 'sbb-123',
  },
];

/** Signal form over the given statement. Must be called after TestBed is configured. */
export function createStatementForm(
  source: TimetableHearingStatementV2 = { ...statement, timetableYear: 2025, responsibleTransportCompanies }
): FieldTree<StatementDetailFormModel> {
  return TestBed.runInInjectionContext(() => form(signal(StatementDetailForm.toFormModel(source))));
}

export const statement: TimetableHearingStatementV2 = {
  id: 1234,
  topic: 'Cosa voui',
  swissCanton: SwissCanton.Aargau,
  statement: 'Mehr Busse bitte',
  statementSender: {
    emails: new Set(['fan@yb.ch', 'fan@nap.ch']),
  },
  documents: [
    {
      id: 1,
      anonymous: true,
      fileName: 'file1',
      fileSize: 12,
    },
    {
      id: 2,
      anonymous: false,
      fileName: 'file1',
      fileSize: 12,
    },
  ],
};
