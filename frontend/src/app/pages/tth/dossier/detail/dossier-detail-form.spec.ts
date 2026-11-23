import { describe, expect, it } from 'vitest';
import moment from 'moment';
import { DossierDetailForm } from './dossier-detail-form';
import { SwissCanton } from '../../../../api/model/swissCanton';
import { DossierStatus } from '../../../../api/model/dossierStatus';
import { TthDossier } from '../../../../api/model/tthDossier';

const dossier: TthDossier = {
  id: 7,
  statementIds: [1],
  swissCanton: SwissCanton.Bern,
  topic: 'Takt',
  boContactMail: 'info@bls.ch',
  boDeadlineToAnswer: new Date('2014-12-14'),
  dossierStatus: DossierStatus.Added,
  etagVersion: 1,
  questions: [{ id: 5, question: 'What is the status?', etagVersion: 2 }],
};

describe('DossierDetailForm', () => {
  it('should map an empty form to a dossier with a single empty question', () => {
    const result = DossierDetailForm.toApiModel(DossierDetailForm.toFormModel(), SwissCanton.Bern);

    expect(result.questions).toEqual([
      { id: undefined, question: undefined, answerToCanton: undefined, etagVersion: undefined },
    ]);
    expect(result.internalComment).toBeUndefined();
    expect(result.boContactMail).toBeUndefined();
  });

  it('should map a dossier to the form model', () => {
    const model = DossierDetailForm.toFormModel(dossier);

    expect(model.topic).toBe('Takt');
    expect(model.question).toBe('What is the status?');
    expect(model.answerToCanton).toBe('');
    expect(model.boDeadlineToAnswer?.isSame(moment(dossier.boDeadlineToAnswer))).toBe(true);
  });

  it('should map the form model back including id, canton and etag versions', () => {
    const model = { ...DossierDetailForm.toFormModel(dossier), topic: 'Takt Bern' };

    const result = DossierDetailForm.toApiModel(model, SwissCanton.Bern, dossier);

    expect(result.id).toBe(7);
    expect(result.topic).toBe('Takt Bern');
    expect(result.swissCanton).toBe(SwissCanton.Bern);
    expect(result.boDeadlineToAnswer).toEqual(dossier.boDeadlineToAnswer);
    expect(result.etagVersion).toBe(1);
    expect(result.questions[0]).toEqual({
      id: 5,
      question: 'What is the status?',
      answerToCanton: undefined,
      etagVersion: 2,
    });
  });
});
