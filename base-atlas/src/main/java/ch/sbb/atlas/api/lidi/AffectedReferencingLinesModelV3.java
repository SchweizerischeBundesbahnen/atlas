package ch.sbb.atlas.api.lidi;

import io.swagger.v3.oas.annotations.media.Schema;
import io.swagger.v3.oas.annotations.media.Schema.AccessMode;
import java.util.ArrayList;
import java.util.List;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@AllArgsConstructor
@NoArgsConstructor
@Data
@Builder
@Schema(name = "AffectedReferencingLinesV3")
public class AffectedReferencingLinesModelV3 {

  @Schema(description = "SLNIDs of referencing lines whose validity would be shortened along with the line",
      accessMode = AccessMode.READ_ONLY, example = "[\"ch:1:slnid:1028629:4\"]")
  @Builder.Default
  private List<String> allowedReferencingLines = new ArrayList<>();

  @Schema(description = "SLNIDs of referencing lines that cannot be shortened, so the update would be rejected",
      accessMode = AccessMode.READ_ONLY, example = "[\"ch:1:slnid:1028630\"]")
  @Builder.Default
  private List<String> notAllowedReferencingLines = new ArrayList<>();

}
