import {
  StatementStatus,
  SwissCanton,
  TimetableHearingStatementDocument,
  TimetableHearingStatementV2,
  TransportCompany,
} from '../../../../api';

export const STATEMENT_TEXT_MAX_LENGTH = 5000;
export const STATEMENT_STOP_PLACE_MAX_LENGTH = 255;
export const STATEMENT_TOPIC_MAX_LENGTH = 255;
export const STATEMENT_CANTON_TRANSFER_COMMENT_MAX_LENGTH = 280;
export const STATEMENT_SENDER_MAX_LENGTH = 100;
export const STATEMENT_SENDER_CITY_MAX_LENGTH = 50;
export const STATEMENT_SENDER_ZIP_MIN = 1000;
export const STATEMENT_SENDER_ZIP_MAX = 99999;
export const STATEMENT_SENDER_MAX_EMAILS = 10;

export interface StatementSenderFormModel {
  firstName: string;
  lastName: string;
  organisation: string;
  zip: string;
  city: string;
  street: string;
  emails: string[];
}

export interface StatementDetailFormModel {
  timetableYear: number | null;
  statementStatus: StatementStatus | null;
  ttfnid: string | null;
  responsibleTransportCompanies: TransportCompany[];
  swissCanton: SwissCanton | null;
  stopPlace: string;
  statement: string;
  anonymousStatement: string;
  publicComment: string;
  internalComment: string;
  cantonTransferComment: string;
  topic: string;
  statementSender: StatementSenderFormModel;
  documents: TimetableHearingStatementDocument[];
}

export class StatementDetailForm {
  static readonly emptyFormValue: StatementDetailFormModel = {
    timetableYear: null,
    statementStatus: null,
    ttfnid: null,
    responsibleTransportCompanies: [],
    swissCanton: null,
    stopPlace: '',
    statement: '',
    anonymousStatement: '',
    publicComment: '',
    internalComment: '',
    cantonTransferComment: '',
    topic: '',
    statementSender: {
      firstName: '',
      lastName: '',
      organisation: '',
      zip: '',
      city: '',
      street: '',
      emails: [],
    },
    documents: [],
  };

  static toFormModel(statement?: TimetableHearingStatementV2): StatementDetailFormModel {
    if (!statement) {
      return structuredClone(this.emptyFormValue);
    }
    const sender = statement.statementSender;
    return {
      timetableYear: statement.timetableYear ?? null,
      statementStatus: statement.statementStatus ?? null,
      ttfnid: statement.ttfnid ?? null,
      responsibleTransportCompanies: [...(statement.responsibleTransportCompanies ?? [])],
      swissCanton: statement.swissCanton ?? null,
      stopPlace: statement.stopPlace ?? '',
      statement: statement.statement ?? '',
      anonymousStatement: statement.anonymousStatement ?? '',
      publicComment: statement.publicComment ?? '',
      internalComment: statement.internalComment ?? '',
      cantonTransferComment: statement.cantonTransferComment ?? '',
      topic: statement.topic ?? '',
      statementSender: {
        firstName: sender?.firstName ?? '',
        lastName: sender?.lastName ?? '',
        organisation: sender?.organisation ?? '',
        zip: sender?.zip?.toString() ?? '',
        city: sender?.city ?? '',
        street: sender?.street ?? '',
        emails: Array.from(sender?.emails ?? []),
      },
      documents: [...(statement.documents ?? [])].sort((a, b) => a.fileName.localeCompare(b.fileName)),
    };
  }

  static toApiModel(
    model: StatementDetailFormModel,
    currentStatement?: TimetableHearingStatementV2
  ): TimetableHearingStatementV2 {
    const sender = model.statementSender;
    return {
      id: currentStatement?.id,
      etagVersion: currentStatement?.etagVersion,
      editor: currentStatement?.editor,
      statementAnonymous: currentStatement?.statementAnonymous,
      oldSwissCanton: currentStatement?.oldSwissCanton,
      timetableYear: model.timetableYear ?? undefined,
      statementStatus: model.statementStatus ?? undefined,
      ttfnid: model.ttfnid || undefined,
      responsibleTransportCompanies: model.responsibleTransportCompanies.map((transportCompany) => ({
        id: transportCompany.id,
        number: transportCompany.number,
        abbreviation: transportCompany.abbreviation,
        businessRegisterName: transportCompany.businessRegisterName,
      })),
      swissCanton: model.swissCanton!,
      stopPlace: model.stopPlace || undefined,
      statement: model.statement,
      anonymousStatement: model.anonymousStatement || undefined,
      publicComment: model.publicComment || undefined,
      internalComment: model.internalComment || undefined,
      cantonTransferComment: model.cantonTransferComment || undefined,
      topic: model.topic || undefined,
      statementSender: {
        firstName: sender.firstName || undefined,
        lastName: sender.lastName || undefined,
        organisation: sender.organisation || undefined,
        zip: sender.zip ? Number(sender.zip) : undefined,
        city: sender.city || undefined,
        street: sender.street || undefined,
        // Sent as JSON, where a Set would serialize to {}
        emails: [...sender.emails] as unknown as Set<string>,
      },
      documents: model.documents,
    };
  }
}
