package ch.sbb.line.directory.module.line.controller;

import ch.sbb.atlas.api.lidi.AffectedReferencingLinesModelV3;
import ch.sbb.atlas.api.lidi.LineApiInternalV3;
import ch.sbb.atlas.api.lidi.LineVersionModelV3;
import ch.sbb.atlas.api.lidi.LineVersionV3RequestParams;
import ch.sbb.atlas.api.lidi.UpdateLineVersionModelV3;
import ch.sbb.atlas.api.model.Container;
import ch.sbb.line.directory.module.line.entity.LineVersionV3;
import ch.sbb.line.directory.module.line.mapper.LineVersionV3Mapper;
import ch.sbb.line.directory.module.line.search.LineVersionV3SearchRestrictions;
import ch.sbb.line.directory.module.line.service.AffectedLineV3ReferencingLines;
import ch.sbb.line.directory.module.line.service.LineV3ShorteningService;
import ch.sbb.line.directory.module.line.service.LineVersionV3Service;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Pageable;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequiredArgsConstructor
public class LineControllerInternalV3 implements LineApiInternalV3 {

  private final LineVersionV3Service lineVersionV3Service;
  private final LineV3ShorteningService lineV3ShorteningService;

  @Override
  public Container<LineVersionModelV3> getLineVersions(Pageable pageable, LineVersionV3RequestParams params) {
    return lineVersionV3Service.findAll(LineVersionV3SearchRestrictions.builder()
        .pageable(pageable)
        .lineVersionRequestParams(params)
        .build());
  }

  @Override
  public void revokeLine(String slnid) {
    lineVersionV3Service.revokeLine(slnid);
  }

  @Override
  public AffectedReferencingLinesModelV3 checkAffectedReferencedBy(Long id, UpdateLineVersionModelV3 updateRequest) {
    LineVersionV3 lineVersion = lineVersionV3Service.getLineVersionById(id);
    LineVersionV3 editedVersion = LineVersionV3Mapper.toEntityFromUpdate(updateRequest, lineVersion);
    AffectedLineV3ReferencingLines affected = lineV3ShorteningService.checkAffectedReferencingLines(lineVersion, editedVersion);
    return AffectedReferencingLinesModelV3.builder()
        .allowedReferencingLines(affected.allowedReferencingLines())
        .notAllowedReferencingLines(affected.notAllowedReferencingLines())
        .build();
  }

}
