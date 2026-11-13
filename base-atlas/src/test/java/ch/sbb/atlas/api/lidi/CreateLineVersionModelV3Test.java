package ch.sbb.atlas.api.lidi;

import static org.assertj.core.api.Assertions.assertThat;

import ch.sbb.atlas.api.AtlasFieldLengths;
import ch.sbb.atlas.api.lidi.enumaration.v3.LineCategory;
import ch.sbb.atlas.model.BaseValidatorTest;
import jakarta.validation.ConstraintViolation;
import java.time.LocalDate;
import java.util.Set;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.EmptySource;
import org.junit.jupiter.params.provider.ValueSource;

class CreateLineVersionModelV3Test extends BaseValidatorTest {

  private static CreateLineVersionModelV3.CreateLineVersionModelV3Builder<?, ?> valid() {
    return CreateLineVersionModelV3.builder()
        .lineCategory(LineCategory.ORDERLY)
        .description("description")
        .businessOrganisation("ch:1:sboid:100001")
        .validFrom(LocalDate.of(2020, 1, 1))
        .validTo(LocalDate.of(2020, 12, 31));
  }

  private Set<String> properties(CreateLineVersionModelV3 model) {
    Set<ConstraintViolation<CreateLineVersionModelV3>> violations = validator.validate(model);
    return violations.stream().map(v -> v.getPropertyPath().toString()).collect(java.util.stream.Collectors.toSet());
  }

  @Test
  void shouldAcceptValidLine() {
    // When
    Set<ConstraintViolation<CreateLineVersionModelV3>> violations = validator.validate(valid().build());

    // Then
    assertThat(violations).isEmpty();
  }

  @Test
  void shouldAcceptOptionalReferencedLineSlnid() {
    // When
    Set<ConstraintViolation<CreateLineVersionModelV3>> violations =
        validator.validate(valid().referencedLineSlnid("ch:1:slnid:1000001").build());

    // Then
    assertThat(violations).isEmpty();
  }

  @Test
  void shouldRequireLineCategory() {
    // When / Then
    assertThat(properties(valid().lineCategory(null).build())).containsExactly("lineCategory");
  }

  @Test
  void shouldRequireDescription() {
    // When / Then
    assertThat(properties(valid().description(null).build())).containsExactly("description");
  }

  @Test
  void shouldRequireBusinessOrganisation() {
    // When / Then
    assertThat(properties(valid().businessOrganisation(null).build())).contains("businessOrganisation");
  }

  @Test
  void shouldRequireValidityDates() {
    // When / Then
    assertThat(properties(valid().validFrom(null).validTo(null).build())).contains("validFrom", "validTo");
  }

  @Test
  void shouldRejectValidToBeforeValidFrom() {
    // When
    Set<ConstraintViolation<CreateLineVersionModelV3>> violations =
        validator.validate(valid().validTo(LocalDate.of(2019, 1, 1)).build());

    // Then
    assertThat(violations).extracting(ConstraintViolation::getMessage).contains("validTo must not be before validFrom");
  }

  @Test
  void shouldRejectTooLongDescription() {
    // When / Then
    assertThat(properties(valid().description("a".repeat(256)).build())).containsExactly("description");
  }

  @Test
  void shouldRejectTooLongCablewayInstallationNumber() {
    // When / Then
    assertThat(properties(valid().cablewayInstallationNumber("a".repeat(51)).build())).containsExactly("cablewayInstallationNumber");
  }

  @Test
  void shouldRejectSlnidStatusAndEtagVersion() {
    // Given
    CreateLineVersionModelV3 model = valid().slnid("ch:1:slnid:1").etagVersion(0).build();

    // When / Then
    assertThat(properties(model)).containsExactlyInAnyOrder("slnid", "etagVersion");
  }

  @ParameterizedTest
  @ValueSource(strings = {"BAV comment", "a b"})
  void shouldAcceptTrimmedFotComment(String fotComment) {
    // When / Then
    assertThat(validator.validate(valid().fotComment(fotComment).build())).isEmpty();
  }

  @ParameterizedTest
  @EmptySource
  @ValueSource(strings = {" ", " test", "test "})
  void shouldRejectBlankOrUntrimmedFotComment(String fotComment) {
    // When / Then
    assertThat(properties(valid().fotComment(fotComment).build())).containsExactly("fotComment");
  }

  @Test
  void shouldRejectTooLongFotComment() {
    // When / Then
    assertThat(properties(valid().fotComment("a".repeat(AtlasFieldLengths.LENGTH_1500 + 1)).build()))
        .containsExactly("fotComment");
  }
}
