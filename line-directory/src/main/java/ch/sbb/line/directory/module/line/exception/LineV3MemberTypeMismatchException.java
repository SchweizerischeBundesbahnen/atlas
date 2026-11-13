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
public class LineV3MemberTypeMismatchException extends AtlasException {

  private static final String CODE = "LIDI.LINE.ERROR.MEMBER_CATEGORY_MISMATCH";
  private static final String MESSAGE = "LineCategory {0} does not match LineCategory {1} of the referenced line";

  private final LineCategory memberType;
  private final LineCategory referencedLineCategory;

  @Override
  public ErrorResponse getErrorResponse() {
    return ErrorResponse.builder()
        .status(HttpStatus.BAD_REQUEST.value())
        .message("LineCategory does not correspond to LineCategory of the referenced line")
        .error("LineCategory does not correspond to LineCategory of the referenced line")
        .details(new TreeSet<>(getErrorDetails()))
        .build();
  }

  private Set<Detail> getErrorDetails() {
    return Set.of(Detail.builder()
        .field(Fields.lineCategory)
        .message(MESSAGE)
        .displayInfo(builder()
            .code(CODE)
            .with(Fields.lineCategory, memberType.name())
            .with("referencedLineCategory", referencedLineCategory.name())
            .build()).build());
  }

}
