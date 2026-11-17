package ch.sbb.line.directory.module.line.validation;

import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.Mockito.doThrow;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;

import ch.sbb.atlas.business.organisation.service.SharedBusinessOrganisationService;
import ch.sbb.atlas.model.exception.SboidNotFoundException;
import ch.sbb.line.directory.module.line.LineVersionV3TestData;
import ch.sbb.line.directory.module.line.entity.LineVersionV3;
import java.util.List;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

@ExtendWith(MockitoExtension.class)
class LineVersionV3ValidationServiceTest {

  @Mock
  private LineV3TypeValidator typeValidator;

  @Mock
  private LineV3ValidityValidator validityValidator;

  @Mock
  private LineV3UpdateValidator updateValidator;

  @Mock
  private LineV3CablewayValidator cablewayValidator;

  @Mock
  private SharedBusinessOrganisationService sharedBusinessOrganisationService;

  @InjectMocks
  private LineVersionV3ValidationService validationService;

  @Test
  void shouldApplyLineCategoryAndUniquenessAndSboidRulesOnLine() {
    // Given
    LineVersionV3 line = LineVersionV3TestData.line();

    // When
    validationService.validatePreconditionBusinessRules(line);

    // Then
    verify(typeValidator).validateLineCategory(line);
    verify(typeValidator).validateSwissLineNumberUniqueness(line);
    verify(cablewayValidator).validateCablewayFields(line);
    verify(sharedBusinessOrganisationService).validateSboidExists(line.getBusinessOrganisation());
  }

  @Test
  void shouldApplyReferencingLineCategoryAndUniquenessAndSboidRulesOnReferencingLine() {
    // Given
    LineVersionV3 referencingLine = LineVersionV3TestData.referencingLine();

    // When
    validationService.validatePreconditionBusinessRules(referencingLine);

    // Then
    verify(typeValidator).validateReferencingLineCategory(referencingLine);
    verify(typeValidator).validateSwissLineNumberUniqueness(referencingLine);
    verify(cablewayValidator).validateCablewayFields(referencingLine);
    verify(sharedBusinessOrganisationService).validateSboidExists(referencingLine.getBusinessOrganisation());
  }

  @Test
  void shouldRejectVersionWhenSboidDoesNotExist() {
    // Given
    LineVersionV3 line = LineVersionV3TestData.line();
    doThrow(new SboidNotFoundException(line.getBusinessOrganisation()))
        .when(sharedBusinessOrganisationService).validateSboidExists(line.getBusinessOrganisation());

    // When & Then
    assertThatThrownBy(() -> validationService.validatePreconditionBusinessRules(line))
        .isInstanceOf(SboidNotFoundException.class);
  }

  @Test
  void shouldApplyDurationLimitsOnLineAfterVersioning() {
    // Given
    List<LineVersionV3> lineVersions = List.of(LineVersionV3TestData.line());

    // When
    validationService.validateValidityConstraints(lineVersions);

    // Then
    verify(validityValidator).validateLineCategoryDurationLimits(lineVersions);
  }

  @Test
  void shouldApplyReferencedLineValidityOnReferencingLineAfterVersioning() {
    // Given
    List<LineVersionV3> referencingLineVersions = List.of(LineVersionV3TestData.referencingLine());

    // When
    validationService.validateValidityConstraints(referencingLineVersions);

    // Then
    verify(validityValidator).validateReferencingLineWithinReferencedLineValidity(referencingLineVersions);
  }

  @Test
  void shouldApplyDurationLimitsAndEmbeddingToReferencingLine() {
    // Given
    List<LineVersionV3> referencingLineVersions = List.of(LineVersionV3TestData.referencingLine());

    // When
    validationService.validateValidityConstraints(referencingLineVersions);

    // Then
    verify(validityValidator).validateLineCategoryDurationLimits(referencingLineVersions);
    verify(validityValidator).validateReferencingLineWithinReferencedLineValidity(referencingLineVersions);
  }

  @Test
  void shouldApplyReferencingLinesWithinLineValidityOnParent() {
    // Given
    List<LineVersionV3> parentVersions = List.of(LineVersionV3TestData.line());

    // When
    validationService.validateReferencingLinesWithinParentValidity(parentVersions);

    // Then
    verify(validityValidator).validateReferencingLinesWithinLineValidity(parentVersions);
  }

  @Test
  void shouldApplyRevokedRuleOnUpdate() {
    // Given
    LineVersionV3 current = LineVersionV3TestData.line();

    // When
    validationService.validateNotRevoked(current);

    // Then
    verify(updateValidator).validateNotRevoked(current);
    verifyNoInteractions(typeValidator, validityValidator);
  }

  @Test
  void shouldApplyConcessionFieldRulesOnUpdate() {
    // Given
    LineVersionV3 current = LineVersionV3TestData.line();
    LineVersionV3 edited = current.toBuilder().description("changed").build();

    // When
    validationService.validateUpdate(current, edited);

    // Then
    verify(updateValidator).validateTransportRightFieldsUpdatable(current, edited);
    verifyNoInteractions(typeValidator, validityValidator);
  }

}
