package ch.sbb.line.directory.module.line.validation;

import ch.sbb.atlas.api.lidi.enumaration.v3.LineCategory;
import ch.sbb.atlas.model.DateRange;
import ch.sbb.line.directory.exception.SlnidNotFoundException;
import ch.sbb.line.directory.module.line.entity.LineVersionV3;
import ch.sbb.line.directory.module.line.exception.LineV3ReferencingLineValidityException;
import ch.sbb.line.directory.module.line.exception.LineV3ReferencingLinesOutsideValidityException;
import ch.sbb.line.directory.module.line.exception.OrderlyLineValidityException;
import ch.sbb.line.directory.module.line.exception.TemporaryLineValidationException;
import ch.sbb.line.directory.module.line.service.LineVersionV3ReadService;
import java.time.LocalDate;
import java.util.Comparator;
import java.util.List;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

@Service
@RequiredArgsConstructor
public class LineV3ValidityValidator {

  private static final int TEMPORARY_LINE_MAX_VALIDITY_IN_DAYS = 14;
  private static final int ORDERLY_LINE_MIN_VALIDITY_IN_DAYS = 15;

  private final LineVersionV3ReadService lineVersionV3ReadService;

  public void validateLineCategoryDurationLimits(List<LineVersionV3> lineVersions) {
    LineCategory lineCategory = lineVersions.getFirst().getLineCategory();
    DateRange totalRange = totalValidity(lineVersions);
    long validityInDays = totalRange.getValidityInDays();

    if (lineCategory == LineCategory.TEMPORARY && validityInDays > TEMPORARY_LINE_MAX_VALIDITY_IN_DAYS) {
      throw new TemporaryLineValidationException(totalRange.getFrom(), totalRange.getTo());
    }
    if (lineCategory == LineCategory.ORDERLY && validityInDays < ORDERLY_LINE_MIN_VALIDITY_IN_DAYS) {
      throw new OrderlyLineValidityException(totalRange.getFrom(), totalRange.getTo());
    }
  }

  public void validateReferencingLineWithinReferencedLineValidity(List<LineVersionV3> referencingLineVersions) {
    String referencedLineSlnid = referencingLineVersions.getFirst().getReferencedLineSlnid();
    List<LineVersionV3> referencedLineVersions = lineVersionV3ReadService.findAllBySlnidOrderByValidFrom(referencedLineSlnid);
    if (referencedLineVersions.isEmpty()) {
      throw new SlnidNotFoundException(referencedLineSlnid);
    }
    DateRange referencedLineRange = totalValidity(referencedLineVersions);
    boolean isOutside = referencingLineVersions.stream()
        .anyMatch(referencingLine -> !DateRange.fromVersionable(referencingLine).isDateRangeContainedIn(referencedLineRange));
    if (isOutside) {
      throw new LineV3ReferencingLineValidityException(referencedLineRange);
    }
  }

  public void validateReferencingLinesWithinLineValidity(List<LineVersionV3> lineVersions) {
    String lineSlnid = lineVersions.getFirst().getSlnid();
    DateRange lineRange = totalValidity(lineVersions);
    List<String> referencingLineSlnidsOutside = lineVersionV3ReadService.findAllByReferencedLineSlnid(lineSlnid).stream()
        .filter(referencingLine -> !DateRange.fromVersionable(referencingLine).isDateRangeContainedIn(lineRange))
        .map(LineVersionV3::getSlnid)
        .distinct()
        .toList();
    if (!referencingLineSlnidsOutside.isEmpty()) {
      throw new LineV3ReferencingLinesOutsideValidityException(lineSlnid, lineRange, referencingLineSlnidsOutside);
    }
  }

  private static DateRange totalValidity(List<LineVersionV3> versions) {
    LocalDate minValidFrom = versions.stream().map(LineVersionV3::getValidFrom).min(Comparator.naturalOrder()).orElseThrow();
    LocalDate maxValidTo = versions.stream().map(LineVersionV3::getValidTo).max(Comparator.naturalOrder()).orElseThrow();
    return new DateRange(minValidFrom, maxValidTo);
  }

}
