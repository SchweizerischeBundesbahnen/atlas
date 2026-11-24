package ch.sbb.line.directory.module.line.search;

import ch.sbb.atlas.api.lidi.LineVersionV3RequestParams;
import ch.sbb.atlas.model.entity.BaseVersion_;
import ch.sbb.atlas.searching.specification.EnumSpecification;
import ch.sbb.atlas.searching.specification.SearchCriteriaSpecification;
import ch.sbb.atlas.searching.specification.SingleStringSpecification;
import ch.sbb.atlas.searching.specification.ValidOnSpecification;
import ch.sbb.atlas.searching.specification.ValidOrEditionTimerangeSpecification;
import ch.sbb.line.directory.module.line.entity.LineVersionV3;
import ch.sbb.line.directory.module.line.entity.LineVersionV3_;
import java.util.List;
import lombok.Getter;
import lombok.ToString;
import lombok.experimental.SuperBuilder;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.domain.Specification;

@Getter
@ToString
@SuperBuilder
public class LineVersionV3SearchRestrictions {

  private static final List<String> SEARCH_PATHS = List.of(
      LineVersionV3.Fields.slnid,
      LineVersionV3.Fields.swissLineNumber,
      LineVersionV3.Fields.number,
      LineVersionV3.Fields.description);

  private final Pageable pageable;
  private final LineVersionV3RequestParams lineVersionRequestParams;

  public Specification<LineVersionV3> getSpecification() {
    return new SearchCriteriaSpecification<LineVersionV3>(lineVersionRequestParams.getSearchCriteria(), SEARCH_PATHS)
        .and(new ValidOnSpecification<>(lineVersionRequestParams.getValidOn(), LineVersionV3_.validFrom,
            LineVersionV3_.validTo))
        .and(new EnumSpecification<>(lineVersionRequestParams.getStatusRestrictions(), BaseVersion_.status))
        .and(new LineObjectTypeSpecification(lineVersionRequestParams.getTypeRestrictions()))
        .and(new EnumSpecification<>(lineVersionRequestParams.getLineCategoryRestrictions(), LineVersionV3_.lineCategory))
        .and(new SingleStringSpecification<>(lineVersionRequestParams.getSwissLineNumber(),
            LineVersionV3.Fields.swissLineNumber))
        .and(new SingleStringSpecification<>(lineVersionRequestParams.getBusinessOrganisation(),
            LineVersionV3.Fields.businessOrganisation))
        .and(new ValidOrEditionTimerangeSpecification<>(lineVersionRequestParams));
  }

}
