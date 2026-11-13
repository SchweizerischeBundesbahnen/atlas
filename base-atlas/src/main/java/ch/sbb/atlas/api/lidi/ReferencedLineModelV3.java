package ch.sbb.atlas.api.lidi;

import ch.sbb.atlas.api.AtlasFieldLengths;
import ch.sbb.atlas.api.lidi.enumaration.v3.TransportRight;
import io.swagger.v3.oas.annotations.media.Schema;
import io.swagger.v3.oas.annotations.media.Schema.AccessMode;
import jakarta.validation.constraints.Size;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import lombok.experimental.FieldNameConstants;

@AllArgsConstructor
@NoArgsConstructor
@Data
@Builder
@FieldNameConstants
@Schema(name = "ReferencedLineV3")
public class ReferencedLineModelV3 {

  @Schema(description = "SLNID of the referenced line", accessMode = AccessMode.READ_ONLY, example = "ch:1:slnid:1028629")
  @Size(max = AtlasFieldLengths.LENGTH_500)
  private String lineSlnid;

  @Schema(description = "TransportRight inherited from the referenced line", accessMode = AccessMode.READ_ONLY)
  private TransportRight transportRight;

}
