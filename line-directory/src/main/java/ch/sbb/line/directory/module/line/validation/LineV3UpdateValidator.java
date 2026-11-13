package ch.sbb.line.directory.module.line.validation;

import ch.sbb.atlas.model.Status;
import ch.sbb.line.directory.exception.RevokedException;
import ch.sbb.line.directory.module.line.entity.LineVersionV3;
import ch.sbb.line.directory.module.line.entity.LineVersionV3.Fields;
import ch.sbb.line.directory.module.line.exception.LineV3FieldNotUpdatableException;
import ch.sbb.line.directory.module.line.exception.LineV3ReferencingLineFieldNotAllowedException;
import ch.sbb.line.directory.module.line.exception.LineV3TransportRightMandatoryException;
import java.util.Set;
import org.springframework.stereotype.Service;

@Service
public class LineV3UpdateValidator {

  public void validateNotRevoked(LineVersionV3 current) {
    if (current.getStatus() == Status.REVOKED) {
      throw new RevokedException(current.getSlnid());
    }
  }

  public void validateTransportRightFieldsUpdatable(LineVersionV3 current, LineVersionV3 edited) {
    if (edited.getSwissLineNumber() != null
        && !LineV3TypeValidator.SWISS_LINE_NUMBER_CATEGORIES.contains(current.getLineCategory())) {
      throw new LineV3FieldNotUpdatableException(edited.getSwissLineNumber(), Fields.swissLineNumber,
          current.getLineCategory());
    }
    boolean isReferencingLine = current.getReferencedLineSlnid() != null;
    if (isReferencingLine && edited.getTransportRight() != null) {
      throw new LineV3ReferencingLineFieldNotAllowedException(Set.of(Fields.transportRight));
    }
    if (!isReferencingLine && edited.getTransportRight() == null) {
      throw new LineV3TransportRightMandatoryException();
    }
  }

}
