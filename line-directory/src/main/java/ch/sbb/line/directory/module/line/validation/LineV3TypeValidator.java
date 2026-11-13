package ch.sbb.line.directory.module.line.validation;

import ch.sbb.atlas.api.lidi.enumaration.v3.LineCategory;
import ch.sbb.atlas.model.Status;
import ch.sbb.atlas.service.OverviewDisplayBuilder;
import ch.sbb.line.directory.exception.SlnidNotFoundException;
import ch.sbb.line.directory.module.line.entity.LineVersionV3;
import ch.sbb.line.directory.module.line.entity.LineVersionV3.Fields;
import ch.sbb.line.directory.module.line.exception.LineV3ConflictException;
import ch.sbb.line.directory.module.line.exception.LineV3MandatoryFieldException;
import ch.sbb.line.directory.module.line.exception.LineV3MemberFieldNotAllowedException;
import ch.sbb.line.directory.module.line.exception.LineV3MemberTypeMismatchException;
import ch.sbb.line.directory.module.line.exception.LineV3SwissLineNumberNotAllowedException;
import ch.sbb.line.directory.module.line.exception.LineV3TransportRightMandatoryException;
import ch.sbb.line.directory.module.line.exception.LineV3TypeNotAllowedException;
import ch.sbb.line.directory.module.line.exception.ReferencedLineHasParentException;
import ch.sbb.line.directory.module.line.exception.ReferencedLineRevokedException;
import ch.sbb.line.directory.module.line.service.LineVersionV3ReadService;
import java.util.List;
import java.util.Set;
import java.util.TreeSet;
import lombok.RequiredArgsConstructor;
import org.apache.commons.lang3.StringUtils;
import org.springframework.stereotype.Service;

@Service
@RequiredArgsConstructor
public class LineV3TypeValidator {

  static final Set<LineCategory> ALLOWED_LINE_CATEGORIES = Set.of(LineCategory.ORDERLY, LineCategory.ZONE);
  static final Set<LineCategory> ALLOWED_MEMBER_CATEGORIES = Set.of(LineCategory.ORDERLY, LineCategory.CONCESSION,
      LineCategory.TECHNICAL, LineCategory.DISPOSITION, LineCategory.TEMPORARY, LineCategory.OPERATIONAL);
  static final Set<LineCategory> SWISS_LINE_NUMBER_CATEGORIES = Set.of(LineCategory.ORDERLY, LineCategory.ZONE,
      LineCategory.CONCESSION);

  private final LineVersionV3ReadService lineVersionV3ReadService;

  public void validateLineCategory(LineVersionV3 line) {
    if (!ALLOWED_LINE_CATEGORIES.contains(line.getLineCategory())) {
      throw new LineV3TypeNotAllowedException(line.getLineCategory());
    }
    validateMandatoryLineFields(line);
    validateSwissLineNumberCategory(line);
    if (line.getTransportRight() == null) {
      throw new LineV3TransportRightMandatoryException();
    }
  }

  public void validateMemberCategory(LineVersionV3 member) {
    validateReferencedLine(member);
    validateMandatoryLineFields(member);
    validateSwissLineNumberCategory(member);
    validateMemberFieldsNotSet(member);
  }

  public void validateSwissLineNumberUniqueness(LineVersionV3 version) {
    if (version.getSwissLineNumber() == null) {
      return;
    }
    List<LineVersionV3> overlaps = lineVersionV3ReadService.findSwissLineNumberOverlaps(version);
    if (!overlaps.isEmpty()) {
      throw new LineV3ConflictException(version, overlaps);
    }
  }

  private void validateReferencedLine(LineVersionV3 member) {
    List<LineVersionV3> referencedLineVersions = lineVersionV3ReadService.findAllBySlnidOrderByValidFrom(
        member.getReferencedLineSlnid());
    if (referencedLineVersions.isEmpty()) {
      throw new SlnidNotFoundException(member.getReferencedLineSlnid());
    }
    LineVersionV3 referencedLine = OverviewDisplayBuilder.getPrioritizedVersion(referencedLineVersions);
    if (referencedLine.getReferencedLineSlnid() != null) {
      throw new ReferencedLineHasParentException(member.getReferencedLineSlnid());
    }
    if (referencedLine.getStatus() == Status.REVOKED) {
      throw new ReferencedLineRevokedException(member.getReferencedLineSlnid());
    }
    boolean isAllowedCombination = ALLOWED_LINE_CATEGORIES.contains(referencedLine.getLineCategory())
        && ALLOWED_MEMBER_CATEGORIES.contains(member.getLineCategory());
    if (!isAllowedCombination) {
      throw new LineV3MemberTypeMismatchException(member.getLineCategory(), referencedLine.getLineCategory());
    }
  }

  private static void validateSwissLineNumberCategory(LineVersionV3 version) {
    if (version.getSwissLineNumber() != null && !SWISS_LINE_NUMBER_CATEGORIES.contains(version.getLineCategory())) {
      throw new LineV3SwissLineNumberNotAllowedException(version.getLineCategory(), SWISS_LINE_NUMBER_CATEGORIES);
    }
  }

  private static void validateMandatoryLineFields(LineVersionV3 line) {
    Set<String> missingFields = new TreeSet<>();
    if (StringUtils.isBlank(line.getNumber())) {
      missingFields.add(Fields.number);
    }
    if (line.getOfferCategory() == null) {
      missingFields.add(Fields.offerCategory);
    }
    if (!missingFields.isEmpty()) {
      throw new LineV3MandatoryFieldException(missingFields);
    }
  }

  private static void validateMemberFieldsNotSet(LineVersionV3 member) {
    if (member.getTransportRight() != null) {
      throw new LineV3MemberFieldNotAllowedException(Set.of(Fields.transportRight));
    }
  }

}
