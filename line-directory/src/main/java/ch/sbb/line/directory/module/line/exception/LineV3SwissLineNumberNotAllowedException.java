package ch.sbb.line.directory.module.line.exception;

import static ch.sbb.atlas.api.model.ErrorResponse.DisplayInfo.builder;

import ch.sbb.atlas.api.lidi.enumaration.v3.LineCategory;
import ch.sbb.atlas.api.model.ErrorResponse;
import ch.sbb.atlas.api.model.ErrorResponse.Detail;
import ch.sbb.atlas.model.exception.AtlasException;
import ch.sbb.line.directory.module.line.entity.LineVersionV3.Fields;
import java.util.Set;
import java.util.TreeSet;
import java.util.stream.Collectors;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;

/**
 * The SwissLineNumber (CHLNR) is bound to the LineCategory alone. It is always optional and allowed only for ORDERLY, ZONE and
 * CONCESSION, regardless of the presence of a referenced line.
 */
@RequiredArgsConstructor
public class LineV3SwissLineNumberNotAllowedException extends AtlasException {

  private static final String ERROR_CODE = "LIDI.LINE.ERROR.SWISS_LINE_NUMBER_NOT_ALLOWED";
  private static final String MESSAGE = "SwissLineNumber is not allowed for LineCategory {0}, allowed categories are {1}";

  private final LineCategory lineCategory;
  private final Set<LineCategory> allowedCategories;

  @Override
  public ErrorResponse getErrorResponse() {
    return ErrorResponse.builder()
        .status(HttpStatus.BAD_REQUEST.value())
        .message("SwissLineNumber is not allowed for LineCategory " + lineCategory + ", allowed categories are "
            + allowedCategoryNames())
        .error("SwissLineNumber not allowed for this LineCategory")
        .details(new TreeSet<>(getErrorDetails()))
        .build();
  }

  private Set<Detail> getErrorDetails() {
    return Set.of(Detail.builder()
        .field(Fields.swissLineNumber)
        .message(MESSAGE)
        .displayInfo(builder()
            .code(ERROR_CODE)
            .with(Fields.lineCategory, lineCategory.name())
            .with("allowedCategories", String.join(", ", allowedCategoryNames()))
            .build()).build());
  }

  private Set<String> allowedCategoryNames() {
    return allowedCategories.stream().map(Enum::name).collect(Collectors.toCollection(TreeSet::new));
  }

}
