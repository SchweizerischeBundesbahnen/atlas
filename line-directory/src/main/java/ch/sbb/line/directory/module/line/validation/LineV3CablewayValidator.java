package ch.sbb.line.directory.module.line.validation;

import ch.sbb.atlas.api.lidi.enumaration.v3.LineMeanOfTransport;
import ch.sbb.line.directory.module.line.entity.LineVersionV3;
import ch.sbb.line.directory.module.line.entity.LineVersionV3.Fields;
import ch.sbb.line.directory.module.line.exception.LineV3CablewayFieldNotAllowedException;
import java.util.Set;
import java.util.TreeSet;
import org.apache.commons.lang3.StringUtils;
import org.springframework.stereotype.Service;

/**
 * The cableway fields (Anlagennummer, Anlage-Typ, Anlage-Name) describe a Seilbahn installation. They may only be set if the
 * version carries at least one Seilbahn mean of transport. Applies to lines and referencing lines alike, since meansOfTransport is never
 * inherited from the referenced line.
 */
@Service
public class LineV3CablewayValidator {

  private static final Set<LineMeanOfTransport> CABLEWAY_MEANS_OF_TRANSPORT = Set.of(LineMeanOfTransport.CABLE_RAILWAY,
      LineMeanOfTransport.AERIAL_TRAMWAY, LineMeanOfTransport.GONDOLA_LIFT, LineMeanOfTransport.CHAIRLIFT);

  public void validateCablewayFields(LineVersionV3 version) {
    if (hasCablewayMeanOfTransport(version)) {
      return;
    }
    Set<String> forbiddenFields = new TreeSet<>();
    if (StringUtils.isNotBlank(version.getCablewayInstallationNumber())) {
      forbiddenFields.add(Fields.cablewayInstallationNumber);
    }
    if (StringUtils.isNotBlank(version.getCablewayInstallationType())) {
      forbiddenFields.add(Fields.cablewayInstallationType);
    }
    if (StringUtils.isNotBlank(version.getCablewayInstallationName())) {
      forbiddenFields.add(Fields.cablewayInstallationName);
    }
    if (!forbiddenFields.isEmpty()) {
      throw new LineV3CablewayFieldNotAllowedException(forbiddenFields);
    }
  }

  private static boolean hasCablewayMeanOfTransport(LineVersionV3 version) {
    Set<LineMeanOfTransport> meansOfTransport = version.getMeansOfTransport();
    return meansOfTransport != null && meansOfTransport.stream().anyMatch(CABLEWAY_MEANS_OF_TRANSPORT::contains);
  }

}
