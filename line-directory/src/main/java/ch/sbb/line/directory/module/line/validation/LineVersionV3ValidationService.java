package ch.sbb.line.directory.module.line.validation;

import ch.sbb.atlas.business.organisation.service.SharedBusinessOrganisationService;
import ch.sbb.line.directory.module.line.entity.LineVersionV3;
import java.util.List;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

@Service
@RequiredArgsConstructor
public class LineVersionV3ValidationService {

  private final LineV3TypeValidator typeValidator;
  private final LineV3ValidityValidator validityValidator;
  private final LineV3UpdateValidator updateValidator;
  private final LineV3CablewayValidator cablewayValidator;
  private final SharedBusinessOrganisationService sharedBusinessOrganisationService;

  public void validatePreconditionBusinessRules(LineVersionV3 version) {
    if (isReferencingLine(version)) {
      typeValidator.validateReferencingLineCategory(version);
    } else {
      typeValidator.validateLineCategory(version);
    }
    typeValidator.validateSwissLineNumberUniqueness(version);
    cablewayValidator.validateCablewayFields(version);
    sharedBusinessOrganisationService.validateSboidExists(version.getBusinessOrganisation());
  }

  public void validateValidityConstraints(List<LineVersionV3> versionsOfSlnid) {
    validityValidator.validateLineCategoryDurationLimits(versionsOfSlnid);
    if (isReferencingLine(versionsOfSlnid.getFirst())) {
      validityValidator.validateReferencingLineWithinReferencedLineValidity(versionsOfSlnid);
    }
  }

  public void validateReferencingLinesWithinParentValidity(List<LineVersionV3> parentVersions) {
    validityValidator.validateReferencingLinesWithinLineValidity(parentVersions);
  }

  public void validateNotRevoked(LineVersionV3 current) {
    updateValidator.validateNotRevoked(current);
  }

  public void validateUpdate(LineVersionV3 current, LineVersionV3 edited) {
    updateValidator.validateTransportRightFieldsUpdatable(current, edited);
  }

  private static boolean isReferencingLine(LineVersionV3 version) {
    return version.getReferencedLineSlnid() != null;
  }

}
