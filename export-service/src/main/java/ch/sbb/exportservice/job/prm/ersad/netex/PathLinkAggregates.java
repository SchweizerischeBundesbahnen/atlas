package ch.sbb.exportservice.job.prm.ersad.netex;

import ch.sbb.exportservice.job.prm.ersad.model.ErsadPathLink;
import java.util.List;
import java.util.Objects;
import java.util.Optional;
import lombok.experimental.UtilityClass;

@UtilityClass
class PathLinkAggregates {

  static Optional<String> stepFreeAccess(List<ErsadPathLink> pathLinks) {
    return NetexValueMapper.aggregate(pathLinks.stream()
        .map(pathLink -> NetexValueMapper.limitation(pathLink.stepFreeAccess()))
        .toList());
  }

  static Optional<String> tactileGuidance(List<ErsadPathLink> pathLinks) {
    return NetexValueMapper.aggregate(pathLinks.stream()
        .map(pathLink -> NetexValueMapper.limitation(pathLink.tactileVisualMarks()))
        .toList());
  }

  static List<ErsadPathLink> to(List<ErsadPathLink> pathLinks, String targetSloid) {
    return pathLinks.stream().filter(pathLink -> Objects.equals(targetSloid, pathLink.targetSloid())).toList();
  }

  static List<ErsadPathLink> from(List<ErsadPathLink> pathLinks, String referencePointSloid) {
    return pathLinks.stream().filter(pathLink -> Objects.equals(referencePointSloid, pathLink.referencePointSloid())).toList();
  }
}
