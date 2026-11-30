package ch.sbb.line.directory.module.line.mapper;

import ch.sbb.atlas.api.lidi.CreateLineVersionModelV3;
import ch.sbb.atlas.api.lidi.LineVersionModelV3;
import ch.sbb.atlas.api.lidi.ReferencedLineModelV3;
import ch.sbb.atlas.api.lidi.UpdateLineVersionModelV3;
import ch.sbb.line.directory.module.line.entity.LineOverviewV3;
import ch.sbb.line.directory.module.line.entity.LineVersionV3;
import lombok.experimental.UtilityClass;

@UtilityClass
public class LineVersionV3Mapper {

  public static LineVersionModelV3 toModel(LineVersionV3 version, LineVersionV3 parent) {
    return LineVersionModelV3.builder()
        .id(version.getId())
        .slnid(version.getSlnid())
        .number(version.getNumber())
        .shortNumber(version.getShortNumber())
        .description(version.getDescription())
        .longName(version.getLongName())
        .swissLineNumber(version.getSwissLineNumber())
        .linienId(version.getLinienId())
        .lineCategory(version.getLineCategory())
        .businessOrganisation(version.getBusinessOrganisation())
        .meansOfTransport(version.getMeansOfTransport())
        .transportRight(version.getTransportRight())
        .offerCategory(version.getOfferCategory())
        .financing(version.getFinancing())
        .cablewayInstallationNumber(version.getCablewayInstallationNumber())
        .cablewayInstallationType(version.getCablewayInstallationType())
        .cablewayInstallationName(version.getCablewayInstallationName())
        .comment(version.getComment())
        .fotComment(version.getFotComment())
        .referencedLine(toReferencedLine(parent))
        .validFrom(version.getValidFrom())
        .validTo(version.getValidTo())
        .status(version.getStatus())
        .creationDate(version.getCreationDate())
        .creator(version.getCreator())
        .editionDate(version.getEditionDate())
        .editor(version.getEditor())
        .etagVersion(version.getVersion())
        .build();
  }

  public static LineVersionModelV3 toModel(LineOverviewV3 line, LineVersionV3 parent) {
    return LineVersionModelV3.builder()
        .id(line.getId())
        .slnid(line.getSlnid())
        .number(line.getNumber())
        .shortNumber(line.getShortNumber())
        .description(line.getDescription())
        .longName(line.getLongName())
        .swissLineNumber(line.getSwissLineNumber())
        .linienId(line.getLinienId())
        .lineCategory(line.getLineCategory())
        .businessOrganisation(line.getBusinessOrganisation())
        .meansOfTransport(line.getMeansOfTransport())
        .transportRight(line.getTransportRight())
        .offerCategory(line.getOfferCategory())
        .financing(line.getFinancing())
        .cablewayInstallationNumber(line.getCablewayInstallationNumber())
        .cablewayInstallationType(line.getCablewayInstallationType())
        .cablewayInstallationName(line.getCablewayInstallationName())
        .comment(line.getComment())
        .fotComment(line.getFotComment())
        .referencedLine(toReferencedLine(parent))
        .validFrom(line.getValidFrom())
        .validTo(line.getValidTo())
        .status(line.getStatus())
        .creationDate(line.getCreationDate())
        .creator(line.getCreator())
        .editionDate(line.getEditionDate())
        .editor(line.getEditor())
        .etagVersion(line.getVersion())
        .build();
  }

  public static LineVersionV3 toEntity(CreateLineVersionModelV3 model) {
    return LineVersionV3.builder()
        .referencedLineSlnid(model.getReferencedLineSlnid())
        .lineCategory(model.getLineCategory())
        .transportRight(model.getTransportRight())
        .number(model.getNumber())
        .shortNumber(model.getShortNumber())
        .offerCategory(model.getOfferCategory())
        .description(model.getDescription())
        .longName(model.getLongName())
        .swissLineNumber(model.getSwissLineNumber())
        .linienId(model.getLinienId())
        .businessOrganisation(model.getBusinessOrganisation())
        .meansOfTransport(model.getMeansOfTransport())
        .financing(model.getFinancing())
        .cablewayInstallationNumber(model.getCablewayInstallationNumber())
        .cablewayInstallationType(model.getCablewayInstallationType())
        .cablewayInstallationName(model.getCablewayInstallationName())
        .comment(model.getComment())
        .fotComment(model.getFotComment())
        .validFrom(model.getValidFrom())
        .validTo(model.getValidTo())
        .build();
  }

  public static LineVersionV3 toEntityFromUpdate(UpdateLineVersionModelV3 model, LineVersionV3 current) {
    return LineVersionV3.builder()
        .id(current.getId())
        .slnid(current.getSlnid())
        .referencedLineSlnid(current.getReferencedLineSlnid())
        .lineCategory(current.getLineCategory())
        .transportRight(model.getTransportRight())
        .number(model.getNumber())
        .shortNumber(model.getShortNumber())
        .offerCategory(model.getOfferCategory())
        .description(model.getDescription())
        .longName(model.getLongName())
        .swissLineNumber(model.getSwissLineNumber())
        .linienId(model.getLinienId())
        .businessOrganisation(model.getBusinessOrganisation())
        .meansOfTransport(model.getMeansOfTransport())
        .financing(model.getFinancing())
        .cablewayInstallationNumber(model.getCablewayInstallationNumber())
        .cablewayInstallationType(model.getCablewayInstallationType())
        .cablewayInstallationName(model.getCablewayInstallationName())
        .comment(model.getComment())
        .fotComment(model.getFotComment())
        .validFrom(model.getValidFrom())
        .validTo(model.getValidTo())
        .version(model.getEtagVersion())
        .build();
  }

  private static ReferencedLineModelV3 toReferencedLine(LineVersionV3 parent) {
    if (parent == null) {
      return null;
    }
    return ReferencedLineModelV3.builder()
        .lineSlnid(parent.getSlnid())
        .transportRight(parent.getTransportRight())
        .build();
  }

}
