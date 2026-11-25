import { describe, expect, it } from 'vitest';
import { BusinessOrganisationDetailForm } from './business-organisation-detail-form-group';
import { BusinessOrganisationVersion } from '../../../../api';

const version: BusinessOrganisationVersion = {
  descriptionDe: 'desc',
  descriptionFr: 'desc',
  descriptionIt: 'desc',
  descriptionEn: 'desc',
  abbreviationDe: 'de',
  abbreviationFr: 'fr',
  abbreviationIt: 'it',
  abbreviationEn: 'en',
  organisationNumber: 123,
  businessTypes: new Set(),
  validFrom: new Date('2026-01-01'),
  validTo: new Date('2099-12-31'),
  etagVersion: 1,
};

describe('BusinessOrganisationDetailForm', () => {
  it('should keep an absent contactEnterpriseEmail absent on roundtrip', () => {
    const result = BusinessOrganisationDetailForm.toApiModel(BusinessOrganisationDetailForm.toFormModel(version));

    expect(result.contactEnterpriseEmail).toBeUndefined();
  });

  it('should map an empty contactEnterpriseEmail to undefined', () => {
    const formModel = { ...BusinessOrganisationDetailForm.toFormModel(version), contactEnterpriseEmail: '' };

    expect(BusinessOrganisationDetailForm.toApiModel(formModel).contactEnterpriseEmail).toBeUndefined();
  });

  it('should keep a filled contactEnterpriseEmail', () => {
    const result = BusinessOrganisationDetailForm.toApiModel(
      BusinessOrganisationDetailForm.toFormModel({ ...version, contactEnterpriseEmail: 'info@sbb.ch' }),
    );

    expect(result.contactEnterpriseEmail).toBe('info@sbb.ch');
  });
});
