package ch.sbb.line.directory.module.line.validation;

import static ch.sbb.line.directory.module.line.LineVersionV3TestData.CONCESSION_REFERENCING_LINE_SLNID;
import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatCode;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import ch.sbb.atlas.api.lidi.enumaration.v3.TransportRight;
import ch.sbb.atlas.api.lidi.enumaration.v3.LineCategory;
import ch.sbb.atlas.model.Status;
import ch.sbb.line.directory.exception.RevokedException;
import ch.sbb.line.directory.module.line.LineVersionV3TestData;
import ch.sbb.line.directory.module.line.entity.LineVersionV3;
import ch.sbb.line.directory.module.line.exception.LineV3FieldNotUpdatableException;
import ch.sbb.line.directory.module.line.exception.LineV3ReferencingLineFieldNotAllowedException;
import ch.sbb.line.directory.module.line.exception.LineV3TransportRightMandatoryException;
import org.junit.jupiter.api.Test;

class LineV3UpdateValidatorTest {

  private final LineV3UpdateValidator updateValidator = new LineV3UpdateValidator();

  @Test
  void shouldRejectUpdateOfRevokedLine() {
    // Given
    LineVersionV3 current = LineVersionV3TestData.lineBuilder().status(Status.REVOKED).build();

    // When & Then
    assertThatThrownBy(() -> updateValidator.validateNotRevoked(current)).isInstanceOf(RevokedException.class);
  }

  @Test
  void shouldRejectUpdateOfRevokedReferencingLine() {
    // Given
    LineVersionV3 current = LineVersionV3TestData.referencingLineBuilder().status(Status.REVOKED).build();

    // When & Then
    assertThatThrownBy(() -> updateValidator.validateNotRevoked(current)).isInstanceOf(RevokedException.class);
  }

  @Test
  void shouldAcceptUpdateOfValidatedLine() {
    // Given
    LineVersionV3 current = LineVersionV3TestData.line();

    // When & Then
    assertThatCode(() -> updateValidator.validateNotRevoked(current)).doesNotThrowAnyException();
  }

  @Test
  void shouldRejectUpdatingSwissLineNumberOfLineWithNotAllowedCategory() {
    // Given
    LineVersionV3 current = LineVersionV3TestData.referencingLineBuilder().lineCategory(LineCategory.TEMPORARY).build();
    LineVersionV3 edited = current.toBuilder().swissLineNumber("90.1").build();

    // When & Then
    assertThatThrownBy(() -> updateValidator.validateTransportRightFieldsUpdatable(current, edited))
        .isInstanceOf(LineV3FieldNotUpdatableException.class);
  }

  @Test
  void shouldRejectUpdatingTransportRightOfReferencingLine() {
    // Given
    LineVersionV3 current = LineVersionV3TestData.referencingLine();
    LineVersionV3 edited = current.toBuilder().transportRight(TransportRight.CANTONALLY_APPROVED_LINE).build();

    // When & Then
    assertThatThrownBy(() -> updateValidator.validateTransportRightFieldsUpdatable(current, edited))
        .isInstanceOf(LineV3ReferencingLineFieldNotAllowedException.class);
  }

  @Test
  void shouldRejectClearingTransportRightOfLineWithoutReference() {
    // Given
    LineVersionV3 current = LineVersionV3TestData.line();
    LineVersionV3 edited = current.toBuilder().transportRight(null).build();

    // When & Then
    assertThatThrownBy(() -> updateValidator.validateTransportRightFieldsUpdatable(current, edited))
        .isInstanceOf(LineV3TransportRightMandatoryException.class);
  }

  @Test
  void shouldAcceptUpdateOfReferencingLineWithoutTransportRight() {
    // Given
    LineVersionV3 current = LineVersionV3TestData.referencingLine();
    LineVersionV3 edited = current.toBuilder().description("changed").build();

    // When & Then
    assertThatCode(() -> updateValidator.validateTransportRightFieldsUpdatable(current, edited)).doesNotThrowAnyException();
  }

  @Test
  void shouldAcceptUpdateOfSwissLineNumberOfZoneLine() {
    // Given
    LineVersionV3 current = LineVersionV3TestData.zone();
    LineVersionV3 edited = current.toBuilder().swissLineNumber("Z90.999").build();

    // When & Then
    assertThatCode(() -> updateValidator.validateTransportRightFieldsUpdatable(current, edited)).doesNotThrowAnyException();
  }

  @Test
  void shouldAcceptUpdateOfConcessionReferencingLineSwissLineNumber() {
    // Given
    LineVersionV3 current = LineVersionV3TestData.concessionReferencingLineBuilder().build();
    LineVersionV3 edited = current.toBuilder().swissLineNumber("90.583.9").build();

    // When & Then
    assertThat(current.getSlnid()).isEqualTo(CONCESSION_REFERENCING_LINE_SLNID);
    assertThatCode(() -> updateValidator.validateTransportRightFieldsUpdatable(current, edited)).doesNotThrowAnyException();
  }

}
