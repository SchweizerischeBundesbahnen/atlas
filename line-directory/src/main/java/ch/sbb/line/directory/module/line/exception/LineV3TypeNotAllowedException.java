package ch.sbb.line.directory.module.line.exception;

import static ch.sbb.atlas.api.model.ErrorResponse.DisplayInfo.builder;

import ch.sbb.atlas.api.lidi.enumaration.v3.LineCategory;
import ch.sbb.atlas.api.model.ErrorResponse;
import ch.sbb.atlas.api.model.ErrorResponse.Detail;
import ch.sbb.atlas.model.exception.AtlasException;
import ch.sbb.line.directory.module.line.entity.LineVersionV3.Fields;
import java.util.Set;
import java.util.TreeSet;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;

@RequiredArgsConstructor
public class LineV3TypeNotAllowedException extends AtlasException {

  private static final String CODE = "LIDI.LINE.ERROR.TYPE_NOT_ALLOWED";
  private static final String MESSAGE = "LineCategory {0} is only allowed for lines with a referencedLineSlnid";

  private final LineCategory lineCategory;

  @Override
  public ErrorResponse getErrorResponse() {
    return ErrorResponse.builder()
        .status(HttpStatus.BAD_REQUEST.value())
        .message("LineCategory " + lineCategory + " is only allowed for lines with a referencedLineSlnid")
        .error("LineCategory not allowed for a line without referencedLineSlnid")
        .details(new TreeSet<>(getErrorDetails()))
        .build();
  }

  private Set<Detail> getErrorDetails() {
    return Set.of(Detail.builder()
        .field(Fields.lineCategory)
        .message(MESSAGE)
        .displayInfo(builder()
            .code(CODE)
            .with(Fields.lineCategory, lineCategory.name())
            .build()).build());
  }

}
