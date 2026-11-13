package ch.sbb.atlas.api.lidi;

import ch.sbb.atlas.api.AtlasCharacterSetsRegex;
import ch.sbb.atlas.api.AtlasFieldLengths;
import ch.sbb.atlas.api.lidi.enumaration.OfferCategory;
import ch.sbb.atlas.api.lidi.enumaration.v3.TransportRight;
import ch.sbb.atlas.api.lidi.enumaration.v3.Financing;
import ch.sbb.atlas.api.lidi.enumaration.v3.LineMeanOfTransport;
import ch.sbb.atlas.validation.DatesValidator;
import ch.sbb.atlas.validation.TrimmedNotBlank;
import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import java.time.LocalDate;
import java.util.Set;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;
import lombok.experimental.FieldNameConstants;
import lombok.experimental.SuperBuilder;

@AllArgsConstructor
@NoArgsConstructor
@Data
@SuperBuilder
@FieldNameConstants
public abstract class BaseLineVersionModelV3 implements DatesValidator {

  @Schema(description = "Description", example = "Val-Surses-Bus")
  @NotBlank
  @Size(min = 2, max = AtlasFieldLengths.LENGTH_255)
  @Pattern(regexp = AtlasCharacterSetsRegex.ISO_8859_1)
  private String description;

  @Schema(description = "LongName", example = "Savognin - Pensa / Plang la Curvanera")
  @Size(min = 1, max = AtlasFieldLengths.LENGTH_255)
  @Pattern(regexp = AtlasCharacterSetsRegex.ISO_8859_1)
  private String longName;

  @Schema(description = "Number - mandatory for every line, also for lines with a referencedLineSlnid", example = "L1")
  @Size(max = AtlasFieldLengths.LENGTH_8)
  @Pattern(regexp = AtlasCharacterSetsRegex.ISO_8859_1)
  private String number;

  @Schema(description = "Linienkurznummer - optional transitional field for the Info+ successor system", example = "61")
  @Size(min = 1, max = AtlasFieldLengths.LENGTH_10)
  @Pattern(regexp = AtlasCharacterSetsRegex.ISO_8859_1)
  private String shortNumber;

  @Schema(description = "OfferCategory - mandatory for every line, also for lines with a referencedLineSlnid")
  private OfferCategory offerCategory;

  @Schema(description = "SwissLineNumber - always optional, allowed only for lineCategory ORDERLY, ZONE and CONCESSION. "
      + "Unique across all categories within an overlapping validity", example = "b1.L1")
  @Size(min = 1, max = AtlasFieldLengths.LENGTH_50)
  @Pattern(regexp = AtlasCharacterSetsRegex.SID4PT)
  private String swissLineNumber;

  @Schema(description = "TransportRight - mandatory for every line without referencedLineSlnid, forbidden for lines with one. "
      + "Lines with a referencedLineSlnid inherit it and expose it in referencedLine")
  private TransportRight transportRight;

  @Schema(description = "LinienID / LineRef - Only available temporarily until SLNID Migration is complete", example = "583d")
  @Size(max = AtlasFieldLengths.LENGTH_20)
  @Pattern(regexp = AtlasCharacterSetsRegex.ALPHA_NUMERIC_WITH_COLON)
  private String linienId;

  @Schema(description = "BusinessOrganisation SBOID", example = "ch:1:sboid:100001")
  @NotBlank
  @Size(min = 1, max = AtlasFieldLengths.LENGTH_50)
  @Pattern(regexp = AtlasCharacterSetsRegex.ISO_8859_1)
  private String businessOrganisation;

  @Schema(description = "MeansOfTransport of this version - never inherited from the referenced line")
  private Set<LineMeanOfTransport> meansOfTransport;

  @Schema(description = "Financing of this version - never inherited from the referenced line. May only be set or changed by "
      + "users with at least SUPERVISOR role")
  private Financing financing;

  @Schema(description = "Anlagennummer - only allowed if meansOfTransport contains a cableway mean of transport "
      + "(CABLE_RAILWAY, AERIAL_TRAMWAY, GONDOLA_LIFT, CHAIRLIFT). May only be set or changed by users with at least "
      + "SUPERVISOR role", example = "3521")
  @Size(max = AtlasFieldLengths.LENGTH_50)
  private String cablewayInstallationNumber;

  @Schema(description = "Anlage-Typ - only allowed if meansOfTransport contains a cableway mean of transport "
      + "(CABLE_RAILWAY, AERIAL_TRAMWAY, GONDOLA_LIFT, CHAIRLIFT). May only be set or changed by users with at least "
      + "SUPERVISOR role", example = "Pendelbahn")
  @Size(max = AtlasFieldLengths.LENGTH_50)
  private String cablewayInstallationType;

  @Schema(description = "Anlage-Name - only allowed if meansOfTransport contains a cableway mean of transport "
      + "(CABLE_RAILWAY, AERIAL_TRAMWAY, GONDOLA_LIFT, CHAIRLIFT). May only be set or changed by users with at least "
      + "SUPERVISOR role", example = "Luftseilbahn Wengen - Maennlichen")
  @Size(max = AtlasFieldLengths.LENGTH_255)
  @Pattern(regexp = AtlasCharacterSetsRegex.ISO_8859_1)
  private String cablewayInstallationName;

  @Schema(description = "Comment", example = "Die Linie wird von einem Bus bedient.")
  @Size(max = AtlasFieldLengths.LENGTH_1500)
  @Pattern(regexp = AtlasCharacterSetsRegex.ISO_8859_1)
  private String comment;

  @Schema(description = "Comment of the Federal Office of Transport (BAV) - only a Supervisor may set or change it. Either "
      + "null or a trimmed, non-blank value", example = "Kommentar des BAV zur Linie.")
  @TrimmedNotBlank
  @Size(max = AtlasFieldLengths.LENGTH_1500)
  @Pattern(regexp = AtlasCharacterSetsRegex.ISO_8859_1)
  private String fotComment;

  @Schema(description = "Valid from")
  @NotNull
  private LocalDate validFrom;

  @Schema(description = "Valid to")
  @NotNull
  private LocalDate validTo;

}
