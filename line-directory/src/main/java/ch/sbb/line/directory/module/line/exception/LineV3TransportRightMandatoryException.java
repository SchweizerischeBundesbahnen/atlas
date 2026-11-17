package ch.sbb.line.directory.module.line.exception;

import static ch.sbb.atlas.api.model.ErrorResponse.DisplayInfo.builder;

import ch.sbb.atlas.api.model.ErrorResponse;
import ch.sbb.atlas.api.model.ErrorResponse.Detail;
import ch.sbb.atlas.model.exception.AtlasException;
import ch.sbb.line.directory.module.line.entity.LineVersionV3.Fields;
import java.util.Set;
import java.util.TreeSet;
import org.springframework.http.HttpStatus;

/**
 * Every line without a referenced line carries its own TransportRight. Lines with a referenced line inherit it and expose it
 * read-only in the referencedLine object.
 */
public class LineV3TransportRightMandatoryException extends AtlasException {

  private static final String ERROR_CODE = "LIDI.LINE.ERROR.MANDATORY.TRANSPORT_RIGHT";
  private static final String MESSAGE = "Field {0} is mandatory for a line without referencedLineSlnid";

  @Override
  public ErrorResponse getErrorResponse() {
    return ErrorResponse.builder()
        .status(HttpStatus.BAD_REQUEST.value())
        .message("TransportRight is mandatory for a line without referencedLineSlnid")
        .error("Mandatory field missing on line without referencedLineSlnid")
        .details(new TreeSet<>(getErrorDetails()))
        .build();
  }

  private Set<Detail> getErrorDetails() {
    return Set.of(Detail.builder()
        .field(Fields.transportRight)
        .message(MESSAGE)
        .displayInfo(builder()
            .code(ERROR_CODE)
            .with("field", Fields.transportRight)
            .build()).build());
  }

}
