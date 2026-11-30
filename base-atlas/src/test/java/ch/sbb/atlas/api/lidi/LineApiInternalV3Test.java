package ch.sbb.atlas.api.lidi;

import static org.assertj.core.api.Assertions.assertThat;

import ch.sbb.atlas.annotation.AuthorizedOnly;
import ch.sbb.atlas.annotation.UnauthorizedAllowed;
import ch.sbb.atlas.annotation.UnauthorizedAllowed.FurtherLimitations;
import io.swagger.v3.oas.annotations.Operation;
import java.lang.reflect.Method;
import org.junit.jupiter.api.Test;
import org.springframework.data.domain.Pageable;
import org.springframework.web.bind.annotation.GetMapping;

class LineApiInternalV3Test {

  @Test
  void shouldAllowUnauthorizedClientsWithoutLimitationsOnPagedLineVersions() throws Exception {
    // Given
    Method paged = LineApiInternalV3.class.getMethod("getLineVersions", Pageable.class, LineVersionV3RequestParams.class);

    // When / Then
    assertThat(paged.getAnnotation(UnauthorizedAllowed.class).limitations()).isEqualTo(FurtherLimitations.NONE);
    assertThat(paged.getAnnotation(AuthorizedOnly.class)).isNull();
  }

  @Test
  void shouldExposePagedLineVersionsOnInternalLinesRoot() throws Exception {
    // Given
    Method paged = LineApiInternalV3.class.getMethod("getLineVersions", Pageable.class, LineVersionV3RequestParams.class);

    // When / Then
    assertThat(paged.getAnnotation(GetMapping.class).value()).isEmpty();
    assertThat(paged.getAnnotation(Operation.class).operationId()).isEqualTo("getLineVersionsV3Paged");
  }

}
