package ch.sbb.exportservice.job.prm.ersad.netex;

import static ch.sbb.exportservice.job.prm.ersad.model.NetexConstants.AUDIBLE_SIGNALS_AVAILABLE;
import static ch.sbb.exportservice.job.prm.ersad.model.NetexConstants.ID_SUFFIX_ACCESSIBILITY_ASSESSMENT;
import static ch.sbb.exportservice.job.prm.ersad.model.NetexConstants.ID_SUFFIX_FACILITIES;
import static ch.sbb.exportservice.job.prm.ersad.model.NetexConstants.LEVEL_ACCESS_INTO_VEHICLE;
import static ch.sbb.exportservice.job.prm.ersad.model.NetexConstants.MOBILITY_FACILITY_LIST;
import static ch.sbb.exportservice.job.prm.ersad.model.NetexConstants.PUBLIC_CODE;
import static ch.sbb.exportservice.job.prm.ersad.model.NetexConstants.QUAY;
import static ch.sbb.exportservice.job.prm.ersad.model.NetexConstants.STEP_FREE_ACCESS;
import static ch.sbb.exportservice.job.prm.ersad.model.NetexConstants.STEP_FREE_ACCESS_FACILITY;
import static ch.sbb.exportservice.job.prm.ersad.model.NetexConstants.TACTILE_GUIDANCE_AVAILABLE;
import static ch.sbb.exportservice.job.prm.ersad.model.NetexConstants.TACTILE_PLATFORM_EDGES;
import static ch.sbb.exportservice.job.prm.ersad.model.NetexConstants.VISUAL_SIGNS_AVAILABLE;
import static ch.sbb.exportservice.job.prm.ersad.model.NetexConstants.WHEELCHAIR_ACCESS;

import ch.sbb.atlas.api.prm.enumeration.BooleanOptionalAttributeType;
import ch.sbb.atlas.api.prm.enumeration.LevelAccessWheelchairAttributeType;
import ch.sbb.exportservice.job.prm.ersad.model.ErsadPathLink;
import ch.sbb.exportservice.job.prm.ersad.model.ErsadQuay;
import ch.sbb.exportservice.job.prm.ersad.netex.XmlWriterSupport.FacilityList;
import ch.sbb.exportservice.job.prm.ersad.netex.XmlWriterSupport.Limitation;
import java.util.ArrayList;
import java.util.List;
import lombok.RequiredArgsConstructor;

@RequiredArgsConstructor
public class QuayXmlWriter {

  private final XmlWriterSupport xml;

  public void write(ErsadQuay quay, List<ErsadPathLink> pathLinks) {
    List<ErsadPathLink> relations = PathLinkAggregates.to(pathLinks, quay.sloid());
    xml.startElement(QUAY, quay.sloid(), quay.version());
    xml.uc09AccessibilityAssessment(quay.sloid() + ID_SUFFIX_ACCESSIBILITY_ASSESSMENT, quay.version(),
        List.of(
            new Limitation(WHEELCHAIR_ACCESS, NetexValueMapper.triState(quay.wheelchairAccess())),
            new Limitation(STEP_FREE_ACCESS, PathLinkAggregates.stepFreeAccess(relations)),
            new Limitation(LEVEL_ACCESS_INTO_VEHICLE, NetexValueMapper.limitation(quay.levelAccessWheelchair())),
            new Limitation(AUDIBLE_SIGNALS_AVAILABLE, NetexValueMapper.limitation(quay.dynamicAudio())),
            new Limitation(VISUAL_SIGNS_AVAILABLE, NetexValueMapper.limitation(quay.dynamicVisual())),
            new Limitation(TACTILE_GUIDANCE_AVAILABLE, PathLinkAggregates.tactileGuidance(relations))),
        NetexValueMapper.text(quay.adviceAccessInfo()));
    xml.siteFacilitySet(quay.sloid() + ID_SUFFIX_FACILITIES, quay.version(),
        List.of(new FacilityList(MOBILITY_FACILITY_LIST, mobilityFacilities(quay))));
    xml.optionalElement(PUBLIC_CODE, NetexValueMapper.text(quay.designation()));
    xml.endElement();
  }

  static boolean hasStepFreeAccess(ErsadQuay quay) {
    return quay.levelAccessWheelchair() == LevelAccessWheelchairAttributeType.YES;
  }

  static boolean hasTactilePlatformEdges(ErsadQuay quay) {
    return quay.contrastingAreas() == BooleanOptionalAttributeType.YES;
  }

  private static List<String> mobilityFacilities(ErsadQuay quay) {
    List<String> facilities = new ArrayList<>();
    if (hasStepFreeAccess(quay)) {
      facilities.add(STEP_FREE_ACCESS_FACILITY);
    }
    if (hasTactilePlatformEdges(quay)) {
      facilities.add(TACTILE_PLATFORM_EDGES);
    }
    return facilities;
  }
}
