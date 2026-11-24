package ch.sbb.line.directory.module.line;

import ch.sbb.atlas.api.lidi.UpdateLineVersionModelV3;
import ch.sbb.atlas.api.lidi.enumaration.OfferCategory;
import ch.sbb.atlas.api.lidi.enumaration.v3.TransportRight;
import ch.sbb.atlas.api.lidi.enumaration.v3.Financing;
import ch.sbb.atlas.api.lidi.enumaration.v3.LineMeanOfTransport;
import ch.sbb.atlas.api.lidi.enumaration.v3.LineCategory;
import ch.sbb.atlas.model.Status;
import ch.sbb.line.directory.module.line.entity.LineVersionV3;
import ch.sbb.line.directory.module.line.entity.LineVersionV3.LineVersionV3Builder;
import java.time.LocalDate;
import java.util.Set;
import lombok.experimental.UtilityClass;

@UtilityClass
public class LineVersionV3TestData {

  public static final String PARENT_SLNID = "ch:1:slnid:1028629";
  public static final String CHILD_SLNID = "ch:1:slnid:1028629:4";
  public static final String UNKNOWN_SLNID = "ch:1:slnid:9999999";
  public static final String CABLEWAY_SLNID = "ch:1:slnid:6000001";
  public static final String CONCESSION_REFERENCING_LINE_SLNID = "ch:1:slnid:1028630";
  public static final String ZONE_SLNID = "ch:1:slnid:1028631";

  public static LineVersionV3Builder<?, ?> lineBuilder() {
    return LineVersionV3.builder()
        .status(Status.VALIDATED)
        .slnid(PARENT_SLNID)
        .lineCategory(LineCategory.ORDERLY)
        .transportRight(TransportRight.CANTONALLY_APPROVED_LINE)
        .number("90.583")
        .shortNumber("583")
        .swissLineNumber("90.583")
        .offerCategory(OfferCategory.B)
        .longName("Savognin - Pensa")
        .description("Val-Surses-Bus")
        .businessOrganisation("ch:1:sboid:1100048")
        .financing(Financing.SELF_FINANCED)
        .meansOfTransport(Set.of(LineMeanOfTransport.TRAIN))
        .validFrom(LocalDate.of(2026, 1, 1))
        .validTo(LocalDate.of(9999, 12, 31));
  }

  public static LineVersionV3Builder<?, ?> referencingLineBuilder() {
    return LineVersionV3.builder()
        .status(Status.VALIDATED)
        .slnid(CHILD_SLNID)
        .referencedLineSlnid(PARENT_SLNID)
        .lineCategory(LineCategory.TECHNICAL)
        .number("90.583")
        .offerCategory(OfferCategory.B)
        .description("Savognin - Cre digl Lai")
        .longName("Savognin, posta - Cre digl Lai")
        .linienId("583d")
        .businessOrganisation("ch:1:sboid:1100048")
        .financing(Financing.WBV)
        .meansOfTransport(Set.of(LineMeanOfTransport.BUS))
        .validFrom(LocalDate.of(2026, 1, 1))
        .validTo(LocalDate.of(9999, 12, 31));
  }

  public static LineVersionV3 line() {
    return lineBuilder().build();
  }

  public static LineVersionV3Builder<?, ?> cablewayBuilder() {
    return lineBuilder()
        .slnid(CABLEWAY_SLNID)
        .lineCategory(LineCategory.ORDERLY)
        .number("LSMS")
        .swissLineNumber("LSMS")
        .description("Luftseilbahn Wengen - Maennlichen")
        .meansOfTransport(Set.of(LineMeanOfTransport.CABLE_RAILWAY))
        .cablewayInstallationNumber("3521")
        .cablewayInstallationType("Pendelbahn")
        .cablewayInstallationName("Luftseilbahn Wengen - Maennlichen");
  }

  public static LineVersionV3 cableway() {
    return cablewayBuilder().build();
  }

  public static LineVersionV3 referencingLine() {
    return referencingLineBuilder().build();
  }

  public static LineVersionV3Builder<?, ?> concessionReferencingLineBuilder() {
    return referencingLineBuilder()
        .slnid(CONCESSION_REFERENCING_LINE_SLNID)
        .lineCategory(LineCategory.CONCESSION);
  }

  public static LineVersionV3Builder<?, ?> zoneBuilder() {
    return lineBuilder()
        .slnid(ZONE_SLNID)
        .lineCategory(LineCategory.ZONE)
        .number("Z90")
        .swissLineNumber("Z90.583");
  }

  public static LineVersionV3 zone() {
    return zoneBuilder().build();
  }

  public static UpdateLineVersionModelV3.UpdateLineVersionModelV3Builder<?, ?> updateModelOf(LineVersionV3 version) {
    return UpdateLineVersionModelV3.builder()
        .etagVersion(version.getVersion())
        .description(version.getDescription())
        .longName(version.getLongName())
        .number(version.getNumber())
        .offerCategory(version.getOfferCategory())
        .shortNumber(version.getShortNumber())
        .swissLineNumber(version.getSwissLineNumber())
        .transportRight(version.getTransportRight())
        .linienId(version.getLinienId())
        .businessOrganisation(version.getBusinessOrganisation())
        .meansOfTransport(version.getMeansOfTransport())
        .financing(version.getFinancing())
        .cablewayInstallationNumber(version.getCablewayInstallationNumber())
        .cablewayInstallationType(version.getCablewayInstallationType())
        .cablewayInstallationName(version.getCablewayInstallationName())
        .validFrom(version.getValidFrom())
        .validTo(version.getValidTo());
  }

}
