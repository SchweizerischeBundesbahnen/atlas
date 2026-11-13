package ch.sbb.line.directory.module.line.service;

import ch.sbb.line.directory.module.line.entity.LineVersionV3;

/**
 * Detached copies of a referencing line version before ({@code currentVersion}) and after ({@code editedVersion}) shortening, to be
 * passed to the referencing line versioning update.
 */
public record LineV3ReferencingLineShortening(LineVersionV3 currentVersion, LineVersionV3 editedVersion) {

}
