package ch.sbb.line.directory.module.line.service;

import ch.sbb.atlas.model.DateRange;
import ch.sbb.line.directory.module.line.entity.LineVersionV3;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Set;
import java.util.stream.Collectors;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

/**
 * Shortens the referencing lines of a line when the line itself is shortened.
 *
 * A referencing line must only be valid within the validity of the line it references (ATLAS-1372). Because that validity is
 * editable, shortening a line can leave its referencing lines hanging outside of it. Instead of making the user fix every referencing line by
 * hand, referencing lines that can absorb the cut are shortened together with the line.
 *
 * Only a pure validity change triggers this; editing any business field in the same request disables it.
 *
 * A referencing line can absorb the cut only if the new date still falls inside the referencing line version that would be trimmed, because
 * deleting whole referencing line versions is not supported. If a line has several versions, only its oldest may move validFrom and
 * only its latest may move validTo. If a single line version moves both dates, a referencing line with several versions is only
 * shortened when both sides are possible.
 *
 * {@link #checkAffectedReferencingLines} reports which referencing lines can and cannot be shortened. {@link #checkAndPrepareToShortReferencingLines}
 * returns detached before/after pairs for the normal versioning update; nothing is persisted here. Referencing lines that cannot be
 * shortened stay untouched and let the update fail in
 * {@link ch.sbb.line.directory.module.line.validation.LineV3ValidityValidator#validateReferencingLinesWithinLineValidity}.
 */
@RequiredArgsConstructor
@Service
public class LineV3ShorteningService {

  private final LineVersionV3ReadService lineVersionV3ReadService;

  public AffectedLineV3ReferencingLines checkAffectedReferencingLines(LineVersionV3 lineVersion, LineVersionV3 editedVersion) {
    List<String> allowedReferencingLines = new ArrayList<>();
    List<String> notAllowedReferencingLines = new ArrayList<>();

    if (isOnlyValidityChanged(lineVersion, editedVersion) && isShortening(lineVersion, editedVersion)) {
      List<LineVersionV3> lineVersions = findAllVersionsBySlnid(lineVersion.getSlnid());
      Map<String, List<LineVersionV3>> referencingLineVersions = getAllReferencingLinesByParentSlnid(lineVersion.getSlnid());

      AffectedReferencingLinesData data = new AffectedReferencingLinesData(lineVersion, editedVersion, VersionRange.of(lineVersions),
          referencingLineVersions, allowedReferencingLines, notAllowedReferencingLines);

      if (!referencingLineVersions.isEmpty()) {
        if (lineVersions.size() > 1) {
          processLineVersion(data);
        } else if (lineVersions.size() == 1) {
          processSingleLineVersion(data);
        }
      }
    }
    return new AffectedLineV3ReferencingLines(allowedReferencingLines, notAllowedReferencingLines);
  }

  public List<LineV3ReferencingLineShortening> checkAndPrepareToShortReferencingLines(LineVersionV3 currentVersion,
      LineVersionV3 editedVersion) {
    if (!isOnlyValidityChanged(currentVersion, editedVersion)) {
      return new ArrayList<>();
    }
    AffectedLineV3ReferencingLines affectedReferencingLines = checkAffectedReferencingLines(currentVersion, editedVersion);
    if (!affectedReferencingLines.hasAllowedReferencingLines()) {
      return new ArrayList<>();
    }
    return prepareReferencingLinesToShort(currentVersion, editedVersion, affectedReferencingLines.allowedReferencingLines());
  }

  public boolean isShortening(LineVersionV3 currentVersion, LineVersionV3 editedVersion) {
    return isShorteningValidFrom(currentVersion, editedVersion) || isShorteningValidTo(currentVersion, editedVersion);
  }

  public boolean isOnlyValidityChanged(LineVersionV3 current, LineVersionV3 edited) {
    return (isValidFromChanged(current, edited) || isValidToChanged(current, edited))
        && areNonValidityFieldsEqual(current, edited);
  }

  public Map<String, List<LineVersionV3>> getAllReferencingLinesByParentSlnid(String parentSlnid) {
    return lineVersionV3ReadService.findAllByReferencedLineSlnid(parentSlnid).stream()
        .collect(Collectors.groupingBy(LineVersionV3::getSlnid, LinkedHashMap::new, Collectors.toList()));
  }

  private void processLineVersion(AffectedReferencingLinesData data) {
    boolean isOnlyValidToChanged = isOnlyValidToChanged(data.lineVersion(), data.editedVersion());
    boolean isOnlyValidFromChanged = isOnlyValidFromChanged(data.lineVersion(), data.editedVersion());

    if (isOnlyValidFromChanged && isMatchingVersion(data.lineVersion(), data.lineVersionRange().oldestVersion())) {
      processReferencingLines(data, (edited, range, versionCount) -> isShorteningAllowedValidFrom(edited, range));
    } else if (isOnlyValidToChanged && isMatchingVersion(data.lineVersion(), data.lineVersionRange().latestVersion())) {
      processReferencingLines(data, (edited, range, versionCount) -> isShorteningAllowedValidTo(edited, range));
    }
  }

  private void processSingleLineVersion(AffectedReferencingLinesData data) {
    processReferencingLines(data, this::isReferencingLineShorteningAllowed);
  }

  private void processReferencingLines(AffectedReferencingLinesData data, ShorteningAllowedRule shorteningAllowedRule) {
    LineVersionV3 editedVersion = data.editedVersion();
    for (List<LineVersionV3> referencingLineVersions : data.referencingLineVersions().values()) {
      String referencingLineSlnid = referencingLineVersions.getFirst().getSlnid();
      VersionRange range = VersionRange.of(referencingLineVersions);
      if (isReferencingLineValidityAffectedByUpdatedParent(editedVersion.getValidFrom(), editedVersion.getValidTo(), range)) {
        if (shorteningAllowedRule.isAllowed(editedVersion, range, referencingLineVersions.size())) {
          data.allowedReferencingLines().add(referencingLineSlnid);
        } else {
          data.notAllowedReferencingLines().add(referencingLineSlnid);
        }
      }
    }
  }

  private boolean isReferencingLineShorteningAllowed(LineVersionV3 editedVersion, VersionRange range, int versionCount) {
    if (versionCount == 1) {
      return true;
    }
    return isShorteningAllowedValidFrom(editedVersion, range) && isShorteningAllowedValidTo(editedVersion, range);
  }

  private List<LineV3ReferencingLineShortening> prepareReferencingLinesToShort(LineVersionV3 lineVersion, LineVersionV3 editedVersion,
      List<String> referencingLinesToShort) {
    List<LineV3ReferencingLineShortening> referencingLinesToUpdate = new ArrayList<>();
    List<LineVersionV3> lineVersions = findAllVersionsBySlnid(lineVersion.getSlnid());
    VersionRange lineVersionRange = VersionRange.of(lineVersions);

    if (lineVersions.size() == 1 && isBothValidityChanged(lineVersion, editedVersion)) {
      referencingLinesToShort.forEach(referencingLineSlnid -> processBothValidityChanged(referencingLineSlnid, lineVersion, editedVersion,
          referencingLinesToUpdate));
    }

    if (isMatchingVersion(lineVersion, lineVersionRange.oldestVersion()) && isOnlyValidFromChanged(lineVersion,
        editedVersion)) {
      referencingLinesToShort.forEach(referencingLineSlnid -> processOnlyValidFromChanged(referencingLineSlnid, editedVersion, referencingLinesToUpdate));
    }

    if (isMatchingVersion(lineVersion, lineVersionRange.latestVersion()) && isOnlyValidToChanged(lineVersion,
        editedVersion)) {
      referencingLinesToShort.forEach(referencingLineSlnid -> processOnlyValidToChanged(referencingLineSlnid, editedVersion, referencingLinesToUpdate));
    }

    return referencingLinesToUpdate;
  }

  private void processBothValidityChanged(String referencingLineSlnid, LineVersionV3 lineVersion, LineVersionV3 editedVersion,
      List<LineV3ReferencingLineShortening> referencingLinesToUpdate) {
    List<LineVersionV3> referencingLineVersions = findAllVersionsBySlnid(referencingLineSlnid);
    VersionRange range = VersionRange.of(referencingLineVersions);

    if (referencingLineVersions.size() > 1) {
      if (isShorteningValidFrom(lineVersion, editedVersion)) {
        LineVersionV3 editedReferencingLine = cloneVersion(range.oldestVersion());
        editedReferencingLine.setValidFrom(editedVersion.getValidFrom());
        referencingLinesToUpdate.add(new LineV3ReferencingLineShortening(cloneVersion(range.oldestVersion()), editedReferencingLine));
      }
      if (isShorteningValidTo(lineVersion, editedVersion)) {
        LineVersionV3 editedReferencingLine = cloneVersion(range.latestVersion());
        editedReferencingLine.setValidTo(editedVersion.getValidTo());
        referencingLinesToUpdate.add(new LineV3ReferencingLineShortening(cloneVersion(range.latestVersion()), editedReferencingLine));
      }
    } else {
      LineVersionV3 editedReferencingLine = cloneVersion(range.oldestVersion());
      if (isShorteningValidFrom(lineVersion, editedVersion)) {
        editedReferencingLine.setValidFrom(editedVersion.getValidFrom());
      }
      if (isShorteningValidTo(lineVersion, editedVersion)) {
        editedReferencingLine.setValidTo(editedVersion.getValidTo());
      }
      referencingLinesToUpdate.add(new LineV3ReferencingLineShortening(cloneVersion(range.oldestVersion()), editedReferencingLine));
    }
  }

  private void processOnlyValidFromChanged(String referencingLineSlnid, LineVersionV3 editedVersion,
      List<LineV3ReferencingLineShortening> referencingLinesToUpdate) {
    LineVersionV3 oldestVersion = getOldestAndLatestVersion(referencingLineSlnid).oldestVersion();
    LineVersionV3 editedReferencingLine = cloneVersion(oldestVersion);
    editedReferencingLine.setValidFrom(editedVersion.getValidFrom());
    referencingLinesToUpdate.add(new LineV3ReferencingLineShortening(cloneVersion(oldestVersion), editedReferencingLine));
  }

  private void processOnlyValidToChanged(String referencingLineSlnid, LineVersionV3 editedVersion,
      List<LineV3ReferencingLineShortening> referencingLinesToUpdate) {
    LineVersionV3 latestVersion = getOldestAndLatestVersion(referencingLineSlnid).latestVersion();
    LineVersionV3 editedReferencingLine = cloneVersion(latestVersion);
    editedReferencingLine.setValidTo(editedVersion.getValidTo());
    referencingLinesToUpdate.add(new LineV3ReferencingLineShortening(cloneVersion(latestVersion), editedReferencingLine));
  }

  private static boolean isMatchingVersion(LineVersionV3 currentVersion, LineVersionV3 versionFromRange) {
    return Objects.equals(currentVersion.getId(), versionFromRange.getId());
  }

  private static boolean isShorteningValidFrom(LineVersionV3 currentVersion, LineVersionV3 editedVersion) {
    return editedVersion.getValidFrom().isAfter(currentVersion.getValidFrom());
  }

  private static boolean isShorteningValidTo(LineVersionV3 currentVersion, LineVersionV3 editedVersion) {
    return editedVersion.getValidTo().isBefore(currentVersion.getValidTo());
  }

  private static boolean isShorteningAllowedValidTo(LineVersionV3 editedVersion, VersionRange referencingLineRange) {
    return !editedVersion.getValidTo().isBefore(referencingLineRange.latestVersion().getValidFrom());
  }

  private static boolean isShorteningAllowedValidFrom(LineVersionV3 editedVersion, VersionRange referencingLineRange) {
    return !editedVersion.getValidFrom().isAfter(referencingLineRange.oldestVersion().getValidTo());
  }

  private static boolean isReferencingLineValidityAffectedByUpdatedParent(LocalDate validFrom, LocalDate validTo,
      VersionRange referencingLineRange) {
    DateRange referencingLineDateRange = new DateRange(referencingLineRange.oldestVersion().getValidFrom(),
        referencingLineRange.latestVersion().getValidTo());
    return !referencingLineDateRange.isDateRangeContainedIn(new DateRange(validFrom, validTo));
  }

  /**
   * Compares two versions by {@link LineVersionV3#equals(Object)} after blanking out everything that must not count as
   * a business change, so a newly added field of the entity is covered automatically.
   */
  static boolean areNonValidityFieldsEqual(LineVersionV3 current, LineVersionV3 edited) {
    return businessContentOf(current).equals(businessContentOf(edited));
  }

  /**
   * Blanks out the validity itself, the technical key and the fields that {@code LineVersionV3Service#updateVersion}
   * copies from the current version only after this comparison has run. An empty and a missing means of transport set
   * are treated as equal.
   */
  private static LineVersionV3 businessContentOf(LineVersionV3 version) {
    return version.toBuilder()
        .id(null)
        .slnid(null)
        .referencedLineSlnid(null)
        .lineCategory(null)
        .validFrom(null)
        .validTo(null)
        .meansOfTransport(version.getMeansOfTransport() == null ? Set.of() : new HashSet<>(version.getMeansOfTransport()))
        .build();
  }

  private static boolean isValidFromChanged(LineVersionV3 current, LineVersionV3 edited) {
    return !Objects.equals(edited.getValidFrom(), current.getValidFrom());
  }

  private static boolean isValidToChanged(LineVersionV3 current, LineVersionV3 edited) {
    return !Objects.equals(edited.getValidTo(), current.getValidTo());
  }

  private static boolean isBothValidityChanged(LineVersionV3 current, LineVersionV3 edited) {
    return isValidFromChanged(current, edited) && isValidToChanged(current, edited)
        && areNonValidityFieldsEqual(current, edited);
  }

  private static boolean isOnlyValidToChanged(LineVersionV3 current, LineVersionV3 edited) {
    return isValidToChanged(current, edited) && !isValidFromChanged(current, edited)
        && areNonValidityFieldsEqual(current, edited);
  }

  private static boolean isOnlyValidFromChanged(LineVersionV3 current, LineVersionV3 edited) {
    return isValidFromChanged(current, edited) && !isValidToChanged(current, edited)
        && areNonValidityFieldsEqual(current, edited);
  }

  private VersionRange getOldestAndLatestVersion(String slnid) {
    return VersionRange.of(findAllVersionsBySlnid(slnid));
  }

  private List<LineVersionV3> findAllVersionsBySlnid(String slnid) {
    return lineVersionV3ReadService.findAllBySlnidOrderByValidFrom(slnid);
  }

  private static LineVersionV3 cloneVersion(LineVersionV3 version) {
    return version.toBuilder()
        .meansOfTransport(version.getMeansOfTransport() == null ? null : new HashSet<>(version.getMeansOfTransport()))
        .build();
  }

  private record VersionRange(LineVersionV3 oldestVersion, LineVersionV3 latestVersion) {

    static VersionRange of(List<LineVersionV3> versionsOrderedByValidFrom) {
      return new VersionRange(versionsOrderedByValidFrom.getFirst(), versionsOrderedByValidFrom.getLast());
    }
  }

  private record AffectedReferencingLinesData(LineVersionV3 lineVersion, LineVersionV3 editedVersion, VersionRange lineVersionRange,
                                     Map<String, List<LineVersionV3>> referencingLineVersions, List<String> allowedReferencingLines,
                                     List<String> notAllowedReferencingLines) {

  }

  @FunctionalInterface
  private interface ShorteningAllowedRule {

    boolean isAllowed(LineVersionV3 editedVersion, VersionRange referencingLineRange, int referencingLineVersionCount);
  }
}
