package ch.sbb.atlas.api.lidi;

import ch.sbb.atlas.api.lidi.enumaration.v3.LineCategory;
import ch.sbb.atlas.api.lidi.enumaration.v3.LineObjectType;
import ch.sbb.atlas.api.model.VersionedObjectDateRequestParams;
import ch.sbb.atlas.model.Status;
import io.swagger.v3.oas.annotations.Parameter;
import java.util.ArrayList;
import java.util.List;
import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import lombok.Singular;
import lombok.ToString;
import lombok.experimental.SuperBuilder;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@SuperBuilder
@ToString
public class LineVersionV3RequestParams extends VersionedObjectDateRequestParams {

  @Parameter(description = "Filter for a swiss line number.")
  private String swissLineNumber;

  @Parameter(description = "Search for a string in line overview attributes.")
  @Singular(ignoreNullCollections = true, value = "searchCriteria")
  private List<String> searchCriteria = new ArrayList<>();

  @Parameter(description = "Filter on the Status of a line.")
  @Singular(ignoreNullCollections = true)
  private List<Status> statusRestrictions = new ArrayList<>();

  @Parameter(description = "Filter on the LineObjectType.")
  @Singular(ignoreNullCollections = true)
  private List<LineObjectType> typeRestrictions = new ArrayList<>();

  @Parameter(description = "Filter on the LineCategory.")
  @Singular(ignoreNullCollections = true)
  private List<LineCategory> lineCategoryRestrictions = new ArrayList<>();

  @Parameter(description = "Filter for a business organisation.")
  private String businessOrganisation;

}
