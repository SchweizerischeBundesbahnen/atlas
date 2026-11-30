package ch.sbb.atlas.api.lidi;

import ch.sbb.atlas.annotation.UnauthorizedAllowed;
import ch.sbb.atlas.annotation.UnauthorizedAllowed.FurtherLimitations;
import ch.sbb.atlas.api.AtlasApiConstants;
import ch.sbb.atlas.api.model.Container;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.Parameter;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springdoc.core.annotations.ParameterObject;
import org.springdoc.core.converters.models.PageableAsQueryParam;
import org.springframework.data.domain.Pageable;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;

@Tag(name = AtlasApiConstants.INTERNAL_API_TAG_PREFIX + "Lines V3")
@RequestMapping("v3/internal/lines")
public interface LineApiInternalV3 {

  @UnauthorizedAllowed(limitations = FurtherLimitations.NONE)
  @GetMapping
  @PageableAsQueryParam
  @Operation(operationId = "getLineVersionsV3Paged", description = "Returns one entry per line (slnid): the version valid "
      + "today, else the next future, else the latest past version, with the validity of all its versions.")
  Container<LineVersionModelV3> getLineVersions(@Parameter(hidden = true) Pageable pageable,
      @Valid @ParameterObject LineVersionV3RequestParams params);

  @PostMapping("{slnid}/revoke")
  @Operation(operationId = "revokeLineV3", description = "Revokes all versions of the line and its direct referencing lines.")
  @PreAuthorize("@businessOrganisationBasedUserAdministrationService.isAtLeastSupervisor(T(ch.sbb.atlas.kafka.model.user.admin"
      + ".ApplicationType).LIDI)")
  void revokeLine(@PathVariable String slnid);

  @UnauthorizedAllowed(limitations = FurtherLimitations.NONE)
  @PostMapping("affectedReferencedBy/{id}")
  @Operation(operationId = "checkAffectedReferencedByV3", description = "Returns the referencing lines whose validity would be "
      + "affected by the given update of a line version, split into those that can be shortened along with it and those that cannot.")
  AffectedReferencingLinesModelV3 checkAffectedReferencedBy(
      @PathVariable Long id,
      @RequestBody @Valid UpdateLineVersionModelV3 updateRequest
  );

}
