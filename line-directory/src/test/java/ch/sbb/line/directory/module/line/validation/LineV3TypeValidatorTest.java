package ch.sbb.line.directory.module.line.validation;

import static ch.sbb.line.directory.module.line.LineVersionV3TestData.PARENT_SLNID;
import static org.assertj.core.api.Assertions.assertThatCode;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.when;

import ch.sbb.atlas.api.lidi.enumaration.v3.LineCategory;
import ch.sbb.atlas.api.lidi.enumaration.v3.TransportRight;
import ch.sbb.atlas.model.Status;
import ch.sbb.line.directory.exception.SlnidNotFoundException;
import ch.sbb.line.directory.module.line.LineVersionV3TestData;
import ch.sbb.line.directory.module.line.entity.LineVersionV3;
import ch.sbb.line.directory.module.line.entity.LineVersionV3.Fields;
import ch.sbb.line.directory.module.line.exception.LineV3ConflictException;
import ch.sbb.line.directory.module.line.exception.LineV3MandatoryFieldException;
import ch.sbb.line.directory.module.line.exception.LineV3ReferencingLineFieldNotAllowedException;
import ch.sbb.line.directory.module.line.exception.LineV3ReferencingLineCategoryMismatchException;
import ch.sbb.line.directory.module.line.exception.LineV3SwissLineNumberNotAllowedException;
import ch.sbb.line.directory.module.line.exception.LineV3TransportRightMandatoryException;
import ch.sbb.line.directory.module.line.exception.LineV3TypeNotAllowedException;
import ch.sbb.line.directory.module.line.exception.ReferencedLineHasParentException;
import ch.sbb.line.directory.module.line.exception.ReferencedLineRevokedException;
import ch.sbb.line.directory.module.line.service.LineVersionV3ReadService;
import java.util.List;
import java.util.Set;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;
import org.junit.jupiter.params.provider.EnumSource;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.mockito.junit.jupiter.MockitoSettings;
import org.mockito.quality.Strictness;

@ExtendWith(MockitoExtension.class)
@MockitoSettings(strictness = Strictness.LENIENT)
class LineV3TypeValidatorTest {

  @Mock
  private LineVersionV3ReadService lineVersionV3ReadService;

  private LineV3TypeValidator typeValidator;

  @BeforeEach
  void setUp() {
    typeValidator = new LineV3TypeValidator(lineVersionV3ReadService);
  }

  private void givenReferencedLine(LineVersionV3... referencedLineVersions) {
    when(lineVersionV3ReadService.findAllBySlnidOrderByValidFrom(PARENT_SLNID)).thenReturn(List.of(referencedLineVersions));
  }

  @ParameterizedTest
  @EnumSource(value = LineCategory.class, names = {"ORDERLY", "ZONE"})
  void shouldAcceptLineWithoutReferenceForAllowedCategory(LineCategory lineCategory) {
    LineVersionV3 line = LineVersionV3TestData.lineBuilder().lineCategory(lineCategory).build();

    assertThatCode(() -> typeValidator.validateLineCategory(line)).doesNotThrowAnyException();
  }

  @ParameterizedTest
  @EnumSource(value = LineCategory.class, names = {"ORDERLY", "ZONE"}, mode = EnumSource.Mode.EXCLUDE)
  void shouldRejectLineWithoutReferenceForReferenceOnlyCategory(LineCategory lineCategory) {
    LineVersionV3 line = LineVersionV3TestData.lineBuilder().lineCategory(lineCategory).build();

    assertThatThrownBy(() -> typeValidator.validateLineCategory(line)).isInstanceOf(LineV3TypeNotAllowedException.class);
  }

  @Test
  void shouldRejectLineWithoutTransportRight() {
    LineVersionV3 line = LineVersionV3TestData.lineBuilder().transportRight(null).build();

    assertThatThrownBy(() -> typeValidator.validateLineCategory(line))
        .isInstanceOf(LineV3TransportRightMandatoryException.class);
  }

  @Test
  void shouldRejectZoneWithoutTransportRight() {
    LineVersionV3 line = LineVersionV3TestData.zoneBuilder().transportRight(null).build();

    assertThatThrownBy(() -> typeValidator.validateLineCategory(line))
        .isInstanceOf(LineV3TransportRightMandatoryException.class);
  }

  @Test
  void shouldAcceptLineWithoutSwissLineNumber() {
    LineVersionV3 line = LineVersionV3TestData.lineBuilder().swissLineNumber(null).build();

    assertThatCode(() -> typeValidator.validateLineCategory(line)).doesNotThrowAnyException();
  }

  @Test
  void shouldRejectLineWithoutNumber() {
    LineVersionV3 line = LineVersionV3TestData.lineBuilder().number(" ").build();

    assertThatThrownBy(() -> typeValidator.validateLineCategory(line))
        .isInstanceOf(LineV3MandatoryFieldException.class)
        .extracting(exception -> ((LineV3MandatoryFieldException) exception).getFields())
        .isEqualTo(Set.of(Fields.number));
  }

  @Test
  void shouldReportAllMissingMandatoryLineFieldsAtOnce() {
    LineVersionV3 line = LineVersionV3TestData.lineBuilder().number(null).offerCategory(null).build();

    assertThatThrownBy(() -> typeValidator.validateLineCategory(line))
        .isInstanceOf(LineV3MandatoryFieldException.class)
        .extracting(exception -> ((LineV3MandatoryFieldException) exception).getFields())
        .isEqualTo(Set.of(Fields.number, Fields.offerCategory));
  }

  @ParameterizedTest
  @CsvSource({
      "ORDERLY, ORDERLY", "ORDERLY, CONCESSION", "ORDERLY, TECHNICAL", "ORDERLY, DISPOSITION", "ORDERLY, TEMPORARY",
      "ORDERLY, OPERATIONAL", "ZONE, ORDERLY", "ZONE, CONCESSION", "ZONE, TECHNICAL", "ZONE, DISPOSITION",
      "ZONE, TEMPORARY", "ZONE, OPERATIONAL"
  })
  void shouldAcceptAllowedCategoryCombination(LineCategory referencedCategory, LineCategory referencingLineCategory) {
    givenReferencedLine(referencedLineOfCategory(referencedCategory));

    assertThatCode(() -> typeValidator.validateReferencingLineCategory(referencingLineOfCategory(referencingLineCategory))).doesNotThrowAnyException();
  }

  @ParameterizedTest
  @EnumSource(value = LineCategory.class, names = {"ORDERLY", "ZONE"}, mode = EnumSource.Mode.EXCLUDE)
  void shouldRejectReferenceToLineWithNotAllowedCategory(LineCategory referencedCategory) {
    givenReferencedLine(referencedLineOfCategory(referencedCategory));

    assertThatThrownBy(() -> typeValidator.validateReferencingLineCategory(referencingLineOfCategory(LineCategory.TECHNICAL)))
        .isInstanceOf(LineV3ReferencingLineCategoryMismatchException.class);
  }

  @Test
  void shouldRejectZoneWithReference() {
    givenReferencedLine(LineVersionV3TestData.line());

    assertThatThrownBy(() -> typeValidator.validateReferencingLineCategory(referencingLineOfCategory(LineCategory.ZONE)))
        .isInstanceOf(LineV3ReferencingLineCategoryMismatchException.class);
  }

  @Test
  void shouldRejectReferencingLineWhenReferencedLineDoesNotExist() {
    when(lineVersionV3ReadService.findAllBySlnidOrderByValidFrom(PARENT_SLNID)).thenReturn(List.of());

    assertThatThrownBy(() -> typeValidator.validateReferencingLineCategory(LineVersionV3TestData.referencingLine()))
        .isInstanceOf(SlnidNotFoundException.class);
  }

  @Test
  void shouldRejectReferencingLineWhenReferencedLineIsRevoked() {
    givenReferencedLine(LineVersionV3TestData.lineBuilder().status(Status.REVOKED).build());

    assertThatThrownBy(() -> typeValidator.validateReferencingLineCategory(LineVersionV3TestData.referencingLine()))
        .isInstanceOf(ReferencedLineRevokedException.class);
  }

  @ParameterizedTest
  @EnumSource(LineCategory.class)
  void shouldRejectReferencingLineWhenReferencedLineItselfReferencesALine(LineCategory referencedCategory) {
    givenReferencedLine(LineVersionV3TestData.lineBuilder().lineCategory(referencedCategory)
        .referencedLineSlnid("ch:1:slnid:1000001").build());

    assertThatThrownBy(() -> typeValidator.validateReferencingLineCategory(LineVersionV3TestData.referencingLine()))
        .isInstanceOf(ReferencedLineHasParentException.class);
  }

  @Test
  void shouldRejectReferencingLineWithTransportRight() {
    givenReferencedLine(LineVersionV3TestData.line());
    LineVersionV3 referencingLine = LineVersionV3TestData.referencingLineBuilder()
        .transportRight(TransportRight.CANTONALLY_APPROVED_LINE).build();

    assertThatThrownBy(() -> typeValidator.validateReferencingLineCategory(referencingLine))
        .isInstanceOf(LineV3ReferencingLineFieldNotAllowedException.class)
        .extracting(exception -> ((LineV3ReferencingLineFieldNotAllowedException) exception).getFields())
        .isEqualTo(Set.of(Fields.transportRight));
  }

  @Test
  void shouldRejectReferencingLineWithoutMandatoryFields() {
    givenReferencedLine(LineVersionV3TestData.line());
    LineVersionV3 referencingLine = LineVersionV3TestData.referencingLineBuilder().number(null).offerCategory(null).build();

    assertThatThrownBy(() -> typeValidator.validateReferencingLineCategory(referencingLine))
        .isInstanceOf(LineV3MandatoryFieldException.class)
        .extracting(exception -> ((LineV3MandatoryFieldException) exception).getFields())
        .isEqualTo(Set.of(Fields.number, Fields.offerCategory));
  }

  @ParameterizedTest
  @EnumSource(value = LineCategory.class, names = {"ORDERLY", "CONCESSION"})
  void shouldAcceptSwissLineNumberForAllowedReferencingLineCategory(LineCategory lineCategory) {
    givenReferencedLine(LineVersionV3TestData.line());
    LineVersionV3 referencingLine = LineVersionV3TestData.referencingLineBuilder().lineCategory(lineCategory)
        .swissLineNumber("90.583.2").build();

    assertThatCode(() -> typeValidator.validateReferencingLineCategory(referencingLine)).doesNotThrowAnyException();
  }

  @ParameterizedTest
  @EnumSource(value = LineCategory.class, names = {"ORDERLY", "ZONE"})
  void shouldAcceptSwissLineNumberForAllowedLineCategory(LineCategory lineCategory) {
    LineVersionV3 line = LineVersionV3TestData.lineBuilder().lineCategory(lineCategory).swissLineNumber("90.583").build();

    assertThatCode(() -> typeValidator.validateLineCategory(line)).doesNotThrowAnyException();
  }

  @ParameterizedTest
  @EnumSource(value = LineCategory.class, names = {"ORDERLY", "ZONE", "CONCESSION"}, mode = EnumSource.Mode.EXCLUDE)
  void shouldRejectSwissLineNumberForNotAllowedCategory(LineCategory lineCategory) {
    givenReferencedLine(LineVersionV3TestData.line());
    LineVersionV3 referencingLine = LineVersionV3TestData.referencingLineBuilder().lineCategory(lineCategory)
        .swissLineNumber("90.583.2").build();

    assertThatThrownBy(() -> typeValidator.validateReferencingLineCategory(referencingLine))
        .isInstanceOf(LineV3SwissLineNumberNotAllowedException.class);
  }

  @Test
  void shouldRejectSwissLineNumberOverlapAcrossCategories() {
    LineVersionV3 line = LineVersionV3TestData.zone();
    LineVersionV3 other = LineVersionV3TestData.lineBuilder().swissLineNumber(line.getSwissLineNumber()).build();
    when(lineVersionV3ReadService.findSwissLineNumberOverlaps(line)).thenReturn(List.of(other));

    assertThatThrownBy(() -> typeValidator.validateSwissLineNumberUniqueness(line))
        .isInstanceOf(LineV3ConflictException.class);
  }

  @Test
  void shouldCheckSwissLineNumberOverlapForReferencingLine() {
    LineVersionV3 referencingLine = LineVersionV3TestData.concessionReferencingLineBuilder().swissLineNumber("90.583").build();
    when(lineVersionV3ReadService.findSwissLineNumberOverlaps(referencingLine)).thenReturn(List.of(LineVersionV3TestData.line()));

    assertThatThrownBy(() -> typeValidator.validateSwissLineNumberUniqueness(referencingLine))
        .isInstanceOf(LineV3ConflictException.class);
  }

  @Test
  void shouldSkipSwissLineNumberUniquenessWhenNotSet() {
    LineVersionV3 line = LineVersionV3TestData.lineBuilder().swissLineNumber(null).build();
    when(lineVersionV3ReadService.findSwissLineNumberOverlaps(any())).thenReturn(List.of(LineVersionV3TestData.line()));

    assertThatCode(() -> typeValidator.validateSwissLineNumberUniqueness(line)).doesNotThrowAnyException();
  }

  private static LineVersionV3 referencedLineOfCategory(LineCategory lineCategory) {
    return LineVersionV3TestData.lineBuilder().lineCategory(lineCategory).build();
  }

  private static LineVersionV3 referencingLineOfCategory(LineCategory lineCategory) {
    return LineVersionV3TestData.referencingLineBuilder().lineCategory(lineCategory).build();
  }

}
