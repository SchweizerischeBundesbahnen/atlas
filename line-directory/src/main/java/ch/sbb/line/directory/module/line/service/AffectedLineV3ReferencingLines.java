package ch.sbb.line.directory.module.line.service;

import java.util.List;

/**
 * Referencing lines (slnids) of a V3 line whose validity would be affected by shortening the line.
 */
public record AffectedLineV3ReferencingLines(List<String> allowedReferencingLines, List<String> notAllowedReferencingLines) {

  public boolean isEmpty() {
    return allowedReferencingLines.isEmpty() && notAllowedReferencingLines.isEmpty();
  }

  public boolean hasAllowedReferencingLines() {
    return !allowedReferencingLines.isEmpty();
  }

  public boolean hasNotAllowedReferencingLines() {
    return !notAllowedReferencingLines.isEmpty();
  }
}
