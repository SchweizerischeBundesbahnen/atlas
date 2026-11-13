package ch.sbb.line.directory.module.line.mapper;

import static org.assertj.core.api.Assertions.assertThat;

import ch.sbb.atlas.api.lidi.CreateLineVersionModelV3;
import ch.sbb.atlas.api.lidi.LineVersionModelV3;
import ch.sbb.atlas.api.lidi.UpdateLineVersionModelV3;
import ch.sbb.atlas.api.lidi.enumaration.OfferCategory;
import ch.sbb.atlas.api.lidi.enumaration.v3.TransportRight;
import ch.sbb.atlas.api.lidi.enumaration.v3.Financing;
import ch.sbb.atlas.api.lidi.enumaration.v3.LineMeanOfTransport;
import ch.sbb.atlas.api.lidi.enumaration.v3.LineCategory;
import ch.sbb.line.directory.module.line.LineVersionV3TestData;
import ch.sbb.line.directory.module.line.entity.LineVersionV3;
import java.time.LocalDate;
import java.util.Set;
import org.junit.jupiter.api.Test;

class LineVersionV3MapperTest {

  @Test
  void shouldNotExposeReferencedLineWhenReferencedLineSlnidIsNull() {
    //given
    LineVersionV3 line = LineVersionV3TestData.line();

    //when
    LineVersionModelV3 result = LineVersionV3Mapper.toModel(line, null);

    //then
    assertThat(result.getReferencedLine()).isNull();
  }

  @Test
  void shouldExposeReferencedLineWhenReferencedLineSlnidIsPresent() {
    //given
    LineVersionV3 referencingLine = LineVersionV3TestData.referencingLine();
    LineVersionV3 parent = LineVersionV3TestData.line();

    //when
    LineVersionModelV3 result = LineVersionV3Mapper.toModel(referencingLine, parent);

    //then
    assertThat(result.getReferencedLine()).isNotNull();
    assertThat(result.getReferencedLine().getLineSlnid()).isEqualTo(LineVersionV3TestData.PARENT_SLNID);
  }

  @Test
  void shouldMapFotCommentIndependentOfComment() {
    //given
    LineVersionV3 line = LineVersionV3TestData.lineBuilder().comment("TU comment").fotComment("BAV comment").build();

    //when
    LineVersionModelV3 result = LineVersionV3Mapper.toModel(line, null);

    //then
    assertThat(result.getComment()).isEqualTo("TU comment");
    assertThat(result.getFotComment()).isEqualTo("BAV comment");
  }

  @Test
  void shouldNotInheritMeansOfTransportFromParent() {
    //given
    LineVersionV3 referencingLine = LineVersionV3TestData.referencingLineBuilder()
        .meansOfTransport(Set.of(LineMeanOfTransport.BUS))
        .build();
    LineVersionV3 parent = LineVersionV3TestData.lineBuilder()
        .meansOfTransport(Set.of(LineMeanOfTransport.TRAIN))
        .build();

    //when
    LineVersionModelV3 result = LineVersionV3Mapper.toModel(referencingLine, parent);

    //then
    assertThat(result.getMeansOfTransport()).containsExactly(LineMeanOfTransport.BUS);
  }

  @Test
  void shouldNotInheritFinancingFromParent() {
    //given
    LineVersionV3 referencingLine = LineVersionV3TestData.referencingLineBuilder().financing(Financing.WBV).build();
    LineVersionV3 parent = LineVersionV3TestData.lineBuilder().financing(Financing.RPV).build();

    //when
    LineVersionModelV3 result = LineVersionV3Mapper.toModel(referencingLine, parent);

    //then
    assertThat(result.getFinancing()).isEqualTo(Financing.WBV);
  }

  @Test
  void shouldReturnNullReferencedLineWhenParentIsMissing() {
    //given
    LineVersionV3 referencingLine = LineVersionV3TestData.referencingLine();

    //when
    LineVersionModelV3 result = LineVersionV3Mapper.toModel(referencingLine, null);

    //then
    assertThat(result.getReferencedLine()).isNull();
  }

  @Test
  void shouldExposeOwnNumberAndOfferCategoryOfAReferencingLine() {
    //given
    LineVersionV3 referencingLine = LineVersionV3TestData.referencingLineBuilder().number("90.584").offerCategory(OfferCategory.RE).build();
    LineVersionV3 parent = LineVersionV3TestData.line();

    //when
    LineVersionModelV3 result = LineVersionV3Mapper.toModel(referencingLine, parent);

    //then
    assertThat(result.getNumber()).isEqualTo("90.584");
    assertThat(result.getOfferCategory()).isEqualTo(OfferCategory.RE);
  }

  @Test
  void shouldInheritTransportRightOnlyInsideReferencedLine() {
    //given
    LineVersionV3 referencingLine = LineVersionV3TestData.referencingLine();
    LineVersionV3 parent = LineVersionV3TestData.line();

    //when
    LineVersionModelV3 result = LineVersionV3Mapper.toModel(referencingLine, parent);

    //then
    assertThat(referencingLine.getLineCategory()).isEqualTo(LineCategory.TECHNICAL);
    assertThat(result.getTransportRight()).isNull();
    assertThat(result.getReferencedLine().getTransportRight()).isEqualTo(TransportRight.CANTONALLY_APPROVED_LINE);
  }

  @Test
  void shouldExposeOwnTransportRightOfALine() {
    //given
    LineVersionV3 line = LineVersionV3TestData.lineBuilder().transportRight(TransportRight.STATE_TREATY).build();

    //when
    LineVersionModelV3 result = LineVersionV3Mapper.toModel(line, null);

    //then
    assertThat(result.getTransportRight()).isEqualTo(TransportRight.STATE_TREATY);
  }

  @Test
  void shouldKeepReferencedLineTransportRightNullWhenParentHoldsNone() {
    //given
    LineVersionV3 referencingLine = LineVersionV3TestData.referencingLine();
    LineVersionV3 parent = LineVersionV3TestData.lineBuilder().transportRight(null).build();

    //when
    LineVersionModelV3 result = LineVersionV3Mapper.toModel(referencingLine, parent);

    //then
    assertThat(result.getReferencedLine().getTransportRight()).isNull();
    assertThat(LineVersionV3Mapper.toModel(referencingLine, null).getReferencedLine()).isNull();
  }

  @Test
  void shouldExposeOnlyLineSlnidAndTransportRightInsideReferencedLine() {
    //when
    LineVersionModelV3 result = LineVersionV3Mapper.toModel(LineVersionV3TestData.referencingLine(), LineVersionV3TestData.line());

    //then
    assertThat(result.getReferencedLine()).hasOnlyFields("lineSlnid", "transportRight");
  }

  @Test
  void shouldMapAuditingAndVersionFields() {
    //given
    LineVersionV3 line = LineVersionV3TestData.lineBuilder()
        .id(29227L)
        .version(3)
        .creator("e123456")
        .editor("e123456")
        .build();

    //when
    LineVersionModelV3 result = LineVersionV3Mapper.toModel(line, null);

    //then
    assertThat(result.getId()).isEqualTo(29227L);
    assertThat(result.getEtagVersion()).isEqualTo(3);
    assertThat(result.getCreator()).isEqualTo("e123456");
    assertThat(result.getEditor()).isEqualTo("e123456");
    assertThat(result.getSlnid()).isEqualTo(LineVersionV3TestData.PARENT_SLNID);
  }

  @Test
  void shouldMapCablewayAttributes() {
    //given
    LineVersionV3 cableway = LineVersionV3TestData.cableway();

    //when
    LineVersionModelV3 result = LineVersionV3Mapper.toModel(cableway, null);

    //then
    assertThat(result.getCablewayInstallationNumber()).isEqualTo("3521");
    assertThat(result.getCablewayInstallationType()).isEqualTo("Pendelbahn");
    assertThat(result.getCablewayInstallationName()).isEqualTo("Luftseilbahn Wengen - Maennlichen");
  }

  @Test
  void shouldLeaveCablewayAttributesNullWhenNotSet() {
    //given
    LineVersionV3 line = LineVersionV3TestData.line();

    //when
    LineVersionModelV3 result = LineVersionV3Mapper.toModel(line, null);

    //then
    assertThat(result.getCablewayInstallationNumber()).isNull();
    assertThat(result.getCablewayInstallationType()).isNull();
    assertThat(result.getCablewayInstallationName()).isNull();
  }

  @Test
  void shouldNotInheritCablewayAttributesFromParent() {
    //given
    LineVersionV3 referencingLine = LineVersionV3TestData.referencingLineBuilder()
        .cablewayInstallationNumber("9999")
        .cablewayInstallationType("Gondelbahn")
        .cablewayInstallationName("Sektion 2")
        .build();
    LineVersionV3 parent = LineVersionV3TestData.cableway();

    //when
    LineVersionModelV3 result = LineVersionV3Mapper.toModel(referencingLine, parent);

    //then
    assertThat(result.getCablewayInstallationNumber()).isEqualTo("9999");
    assertThat(result.getCablewayInstallationType()).isEqualTo("Gondelbahn");
    assertThat(result.getCablewayInstallationName()).isEqualTo("Sektion 2");
  }

  @Test
  void shouldMapAllBusinessFieldsWhenCreatingLine() {
    //given
    CreateLineVersionModelV3 model = createModelBuilder()
        .lineCategory(LineCategory.ORDERLY)
        .transportRight(TransportRight.STATE_TREATY)
        .number("90.583")
        .offerCategory(OfferCategory.RE)
        .swissLineNumber("b1.L1")
        .linienId("583d")
        .meansOfTransport(Set.of(LineMeanOfTransport.BUS))
        .financing(Financing.WBV)
        .cablewayInstallationNumber("3521")
        .cablewayInstallationType("Pendelbahn")
        .cablewayInstallationName("Luftseilbahn Wengen - Maennlichen")
        .comment("Kommentar")
        .shortNumber("583")
        .build();

    //when
    LineVersionV3 result = LineVersionV3Mapper.toEntity(model);

    //then
    assertThat(result.getShortNumber()).isEqualTo("583");
    assertThat(result.getDescription()).isEqualTo("Val-Surses-Bus");
    assertThat(result.getLongName()).isEqualTo("Savognin - Pensa");
    assertThat(result.getBusinessOrganisation()).isEqualTo("ch:1:sboid:100001");
    assertThat(result.getValidFrom()).isEqualTo(LocalDate.of(2024, 1, 1));
    assertThat(result.getValidTo()).isEqualTo(LocalDate.of(2030, 12, 31));
    assertThat(result.getLineCategory()).isEqualTo(LineCategory.ORDERLY);
    assertThat(result.getTransportRight()).isEqualTo(TransportRight.STATE_TREATY);
    assertThat(result.getNumber()).isEqualTo("90.583");
    assertThat(result.getOfferCategory()).isEqualTo(OfferCategory.RE);
    assertThat(result.getSwissLineNumber()).isEqualTo("b1.L1");
    assertThat(result.getLinienId()).isEqualTo("583d");
    assertThat(result.getMeansOfTransport()).containsExactly(LineMeanOfTransport.BUS);
    assertThat(result.getFinancing()).isEqualTo(Financing.WBV);
    assertThat(result.getCablewayInstallationNumber()).isEqualTo("3521");
    assertThat(result.getCablewayInstallationType()).isEqualTo("Pendelbahn");
    assertThat(result.getCablewayInstallationName()).isEqualTo("Luftseilbahn Wengen - Maennlichen");
    assertThat(result.getComment()).isEqualTo("Kommentar");
    assertThat(result.getReferencedLineSlnid()).isNull();
  }

  @Test
  void shouldNotSetServerAssignedFieldsWhenCreating() {
    //given
    CreateLineVersionModelV3 model = createModelBuilder().lineCategory(LineCategory.ORDERLY).build();

    //when
    LineVersionV3 result = LineVersionV3Mapper.toEntity(model);

    //then
    assertThat(result.getId()).isNull();
    assertThat(result.getSlnid()).isNull();
    assertThat(result.getStatus()).isNull();
    assertThat(result.getVersion()).isNull();
  }

  @Test
  void shouldPassParentResolvedFieldsOfAReferencingLineThroughUnchangedSoThatValidationCanRejectThem() {
    //given
    CreateLineVersionModelV3 model = createModelBuilder()
        .lineCategory(LineCategory.TECHNICAL)
        .referencedLineSlnid(LineVersionV3TestData.PARENT_SLNID)
        .number("90.583")
        .swissLineNumber("90.583.1")
        .offerCategory(OfferCategory.RE)
        .transportRight(TransportRight.CANTONALLY_APPROVED_LINE)
        .build();

    //when
    LineVersionV3 result = LineVersionV3Mapper.toEntity(model);

    //then
    assertThat(result.getReferencedLineSlnid()).isEqualTo(LineVersionV3TestData.PARENT_SLNID);
    assertThat(result.getNumber()).isEqualTo("90.583");
    assertThat(result.getSwissLineNumber()).isEqualTo("90.583.1");
    assertThat(result.getOfferCategory()).isEqualTo(OfferCategory.RE);
    assertThat(result.getTransportRight()).isEqualTo(TransportRight.CANTONALLY_APPROVED_LINE);
  }

  @Test
  void shouldKeepParentResolvedFieldsWhenCreatingLine() {
    //given
    CreateLineVersionModelV3 model = createModelBuilder()
        .lineCategory(LineCategory.ORDERLY)
        .number("90.583")
        .offerCategory(OfferCategory.RE)
        .build();

    //when
    LineVersionV3 result = LineVersionV3Mapper.toEntity(model);

    //then
    assertThat(result.getNumber()).isEqualTo("90.583");
    assertThat(result.getOfferCategory()).isEqualTo(OfferCategory.RE);
  }

  @Test
  void shouldKeepSlnidReferencedLineSlnidAndLineCategoryFromCurrentWhenUpdating() {
    //given
    LineVersionV3 current = LineVersionV3TestData.referencingLine();
    UpdateLineVersionModelV3 model = updateModelBuilder().build();

    //when
    LineVersionV3 result = LineVersionV3Mapper.toEntityFromUpdate(model, current);

    //then
    assertThat(result.getSlnid()).isEqualTo(current.getSlnid());
    assertThat(result.getReferencedLineSlnid()).isEqualTo(LineVersionV3TestData.PARENT_SLNID);
    assertThat(result.getLineCategory()).isEqualTo(current.getLineCategory());
  }

  @Test
  void shouldMapBusinessFieldsWhenUpdating() {
    //given
    LineVersionV3 current = LineVersionV3TestData.line();
    UpdateLineVersionModelV3 model = updateModelBuilder()
        .description("Neu")
        .longName("Neuer Name")
        .comment("Kommentar")
        .meansOfTransport(Set.of(LineMeanOfTransport.TRAIN))
        .financing(Financing.RPV)
        .build();

    //when
    LineVersionV3 result = LineVersionV3Mapper.toEntityFromUpdate(model, current);

    //then
    assertThat(result.getDescription()).isEqualTo("Neu");
    assertThat(result.getLongName()).isEqualTo("Neuer Name");
    assertThat(result.getComment()).isEqualTo("Kommentar");
    assertThat(result.getMeansOfTransport()).containsExactly(LineMeanOfTransport.TRAIN);
    assertThat(result.getFinancing()).isEqualTo(Financing.RPV);
  }

  @Test
  void shouldMapEtagVersionFromModelWhenUpdating() {
    //given
    LineVersionV3 current = LineVersionV3TestData.line();
    UpdateLineVersionModelV3 model = updateModelBuilder().etagVersion(7).build();

    //when
    LineVersionV3 result = LineVersionV3Mapper.toEntityFromUpdate(model, current);

    //then
    assertThat(result.getVersion()).isEqualTo(7);
  }

  @Test
  void shouldPassParentResolvedFieldsOfAReferencingLineThroughUnchangedWhenUpdating() {
    //given
    LineVersionV3 current = LineVersionV3TestData.referencingLine();
    UpdateLineVersionModelV3 model = updateModelBuilder()
        .number("90.583")
        .swissLineNumber("90.583.1")
        .offerCategory(OfferCategory.RE)
        .transportRight(TransportRight.CANTONALLY_APPROVED_LINE)
        .build();

    //when
    LineVersionV3 result = LineVersionV3Mapper.toEntityFromUpdate(model, current);

    //then
    assertThat(result.getNumber()).isEqualTo("90.583");
    assertThat(result.getSwissLineNumber()).isEqualTo("90.583.1");
    assertThat(result.getOfferCategory()).isEqualTo(OfferCategory.RE);
    assertThat(result.getTransportRight()).isEqualTo(TransportRight.CANTONALLY_APPROVED_LINE);
  }

  @Test
  void shouldKeepTransportRightWhenUpdatingZoneLine() {
    // Given
    LineVersionV3 current = LineVersionV3TestData.zone();
    UpdateLineVersionModelV3 model = updateModelBuilder()
        .transportRight(TransportRight.CANTONALLY_APPROVED_LINE)
        .build();

    // When
    LineVersionV3 result = LineVersionV3Mapper.toEntityFromUpdate(model, current);

    // Then
    assertThat(result.getTransportRight()).isEqualTo(TransportRight.CANTONALLY_APPROVED_LINE);
  }

  @Test
  void shouldKeepParentResolvedFieldsWhenUpdatingLine() {
    //given
    LineVersionV3 current = LineVersionV3TestData.line();
    UpdateLineVersionModelV3 model = updateModelBuilder()
        .number("90.584")
        .offerCategory(OfferCategory.RE)
        .build();

    //when
    LineVersionV3 result = LineVersionV3Mapper.toEntityFromUpdate(model, current);

    //then
    assertThat(result.getNumber()).isEqualTo("90.584");
    assertThat(result.getOfferCategory()).isEqualTo(OfferCategory.RE);
  }

  @Test
  void shouldMapShortNumberInBothDirections() {
    //given
    LineVersionV3 current = LineVersionV3TestData.line();

    //when
    LineVersionModelV3 model = LineVersionV3Mapper.toModel(current, null);
    LineVersionV3 updated = LineVersionV3Mapper.toEntityFromUpdate(updateModelBuilder().shortNumber("584").build(), current);

    //then
    assertThat(model.getShortNumber()).isEqualTo("583");
    assertThat(updated.getShortNumber()).isEqualTo("584");
  }

  @Test
  void shouldMapFotCommentToEntityWhenCreatingAndUpdating() {
    //given
    LineVersionV3 current = LineVersionV3TestData.lineBuilder().fotComment("old").build();

    //when
    LineVersionV3 created = LineVersionV3Mapper.toEntity(createModelBuilder().fotComment("BAV comment").build());
    LineVersionV3 updated = LineVersionV3Mapper.toEntityFromUpdate(updateModelBuilder().fotComment("new").build(), current);

    //then
    assertThat(created.getFotComment()).isEqualTo("BAV comment");
    assertThat(updated.getFotComment()).isEqualTo("new");
  }

  private static CreateLineVersionModelV3.CreateLineVersionModelV3Builder<?, ?> createModelBuilder() {
    return CreateLineVersionModelV3.builder()
        .description("Val-Surses-Bus")
        .longName("Savognin - Pensa")
        .businessOrganisation("ch:1:sboid:100001")
        .validFrom(LocalDate.of(2024, 1, 1))
        .validTo(LocalDate.of(2030, 12, 31));
  }

  private static UpdateLineVersionModelV3.UpdateLineVersionModelV3Builder<?, ?> updateModelBuilder() {
    return UpdateLineVersionModelV3.builder()
        .description("Val-Surses-Bus")
        .longName("Savognin - Pensa")
        .businessOrganisation("ch:1:sboid:100001")
        .validFrom(LocalDate.of(2024, 1, 1))
        .validTo(LocalDate.of(2030, 12, 31))
        .etagVersion(1);
  }

}
