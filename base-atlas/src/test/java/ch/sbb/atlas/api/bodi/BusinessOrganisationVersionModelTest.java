package ch.sbb.atlas.api.bodi;

import static org.assertj.core.api.Assertions.assertThat;

import ch.sbb.atlas.api.bodi.BusinessOrganisationVersionModel.BusinessOrganisationVersionModelBuilder;
import ch.sbb.atlas.model.BaseValidatorTest;
import jakarta.validation.ConstraintViolation;
import java.time.LocalDate;
import java.util.Set;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;

class BusinessOrganisationVersionModelTest extends BaseValidatorTest {

  private static BusinessOrganisationVersionModelBuilder<?, ?> versionModel() {
    return BusinessOrganisationVersionModel.builder()
        .descriptionDe("desc")
        .descriptionFr("desc")
        .descriptionIt("desc")
        .descriptionEn("desc")
        .abbreviationDe("de")
        .abbreviationFr("fr")
        .abbreviationIt("it")
        .abbreviationEn("en")
        .organisationNumber(123)
        .validFrom(LocalDate.of(2026, 1, 1))
        .validTo(LocalDate.of(2099, 12, 31));
  }

  @Test
  void shouldAcceptNullContactEnterpriseEmail() {
    Set<ConstraintViolation<BusinessOrganisationVersionModel>> violations = validator.validate(
        versionModel().contactEnterpriseEmail(null).build());

    assertThat(violations).isEmpty();
  }

  @Test
  void shouldAcceptValidContactEnterpriseEmail() {
    Set<ConstraintViolation<BusinessOrganisationVersionModel>> violations = validator.validate(
        versionModel().contactEnterpriseEmail("hans.muster@enterprise.ch").build());

    assertThat(violations).isEmpty();
  }

  @ParameterizedTest
  @ValueSource(strings = {"", " hans.muster@enterprise.ch", "hans.muster@enterprise.ch "})
  void shouldRejectBlankOrUntrimmedContactEnterpriseEmail(String email) {
    Set<ConstraintViolation<BusinessOrganisationVersionModel>> violations = validator.validate(
        versionModel().contactEnterpriseEmail(email).build());

    assertThat(violations)
        .extracting(violation -> violation.getPropertyPath().toString())
        .contains(BusinessOrganisationVersionModel.Fields.contactEnterpriseEmail);
  }
}
