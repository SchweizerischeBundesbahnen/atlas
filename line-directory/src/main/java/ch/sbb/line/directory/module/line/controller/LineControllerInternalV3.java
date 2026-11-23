package ch.sbb.line.directory.module.line.controller;

import ch.sbb.atlas.api.lidi.LineApiInternalV3;
import ch.sbb.atlas.api.lidi.LineVersionModelV3;
import ch.sbb.atlas.api.lidi.LineVersionV3RequestParams;
import ch.sbb.atlas.api.lidi.UpdateLineVersionModelV3;
import ch.sbb.atlas.api.model.Container;
import ch.sbb.line.directory.module.line.search.LineVersionV3SearchRestrictions;
import ch.sbb.line.directory.module.line.service.LineVersionV3Service;
import java.util.List;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Pageable;
import org.springframework.web.bind.annotation.RestController;

@RestController
@Slf4j
@RequiredArgsConstructor
public class LineControllerInternalV3 implements LineApiInternalV3 {

  private final LineVersionV3Service lineVersionV3Service;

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
  public List<LineVersionModelV3> checkAffectedReferencedBy(Long id, UpdateLineVersionModelV3 updateRequest) {
    log.info("Check affected referenced lines for id={}", id);
    return List.of();
  }

}
