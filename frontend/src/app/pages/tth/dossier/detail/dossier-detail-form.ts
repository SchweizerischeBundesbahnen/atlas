import moment, { Moment } from 'moment';
import { SwissCanton } from '../../../../api';
import { TthDossier } from '../../../../api/model/tthDossier';
import { DossierStatus } from '../../../../api/model/dossierStatus';

export const DOSSIER_TOPIC_MAX_LENGTH = 255;
export const DOSSIER_BO_CONTACT_MAIL_MAX_LENGTH = 255;
export const DOSSIER_TEXT_MAX_LENGTH = 5000;

export interface DossierDetailFormModel {
  topic: string;
  statementIds: number[];
  boContactMail: string | null;
  boDeadlineToAnswer: Moment | null;
  question: string;
  answerToCanton: string;
  internalComment: string;
  publicComment: string;
  dossierStatus: DossierStatus | null;
}

export class DossierDetailForm {
  static readonly emptyFormValue: DossierDetailFormModel = {
    topic: '',
    statementIds: [],
    boContactMail: null,
    boDeadlineToAnswer: null,
    question: '',
    answerToCanton: '',
    internalComment: '',
    publicComment: '',
    dossierStatus: null,
  };

  static toFormModel(dossier?: TthDossier): DossierDetailFormModel {
    if (!dossier) {
      return { ...this.emptyFormValue };
    }
    const question = dossier.questions.at(0);
    return {
      topic: dossier.topic ?? '',
      statementIds: dossier.statementIds ?? [],
      boContactMail: dossier.boContactMail ?? null,
      boDeadlineToAnswer: dossier.boDeadlineToAnswer ? moment(dossier.boDeadlineToAnswer) : null,
      question: question?.question ?? '',
      answerToCanton: question?.answerToCanton ?? '',
      internalComment: dossier.internalComment ?? '',
      publicComment: dossier.publicComment ?? '',
      dossierStatus: dossier.dossierStatus ?? null,
    };
  }

  static toApiModel(model: DossierDetailFormModel, swissCanton: SwissCanton, currentDossier?: TthDossier): TthDossier {
    const currentQuestion = currentDossier?.questions.at(0);
    return {
      id: currentDossier?.id,
      statementIds: model.statementIds,
      swissCanton,
      topic: model.topic,
      internalComment: model.internalComment || undefined,
      publicComment: model.publicComment || undefined,
      boContactMail: model.boContactMail || undefined,
      boDeadlineToAnswer: model.boDeadlineToAnswer?.toDate(),
      dossierStatus: model.dossierStatus ?? undefined,
      etagVersion: currentDossier?.etagVersion,
      questions: [
        {
          id: currentQuestion?.id,
          question: model.question || undefined,
          answerToCanton: model.answerToCanton || undefined,
          etagVersion: currentQuestion?.etagVersion,
        },
      ],
    };
  }
}
