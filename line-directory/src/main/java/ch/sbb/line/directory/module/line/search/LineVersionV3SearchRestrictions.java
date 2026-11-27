package ch.sbb.line.directory.module.line.search;

import ch.sbb.atlas.api.lidi.LineVersionV3RequestParams;
import ch.sbb.atlas.searching.specification.EnumSpecification;
import ch.sbb.atlas.searching.specification.SearchCriteriaSpecification;
import ch.sbb.atlas.searching.specification.SingleStringSpecification;
import ch.sbb.atlas.searching.specification.ValidOnSpecification;
import ch.sbb.atlas.searching.specification.ValidOrEditionTimerangeSpecification;
import ch.sbb.line.directory.module.line.entity.LineOverviewV3;
import ch.sbb.line.directory.module.line.entity.LineOverviewV3_;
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
      LineOverviewV3.Fields.slnid,
      LineOverviewV3.Fields.swissLineNumber,
      LineOverviewV3.Fields.number,
      LineOverviewV3.Fields.description);

  private final Pageable pageable;
  private final LineVersionV3RequestParams lineVersionRequestParams;

  public Specification<LineOverviewV3> getSpecification() {
    return new SearchCriteriaSpecification<LineOverviewV3>(lineVersionRequestParams.getSearchCriteria(), SEARCH_PATHS)
        .and(new ValidOnSpecification<>(lineVersionRequestParams.getValidOn(), LineOverviewV3_.validFrom,
            LineOverviewV3_.validTo))
        .and(new EnumSpecification<>(lineVersionRequestParams.getStatusRestrictions(), LineOverviewV3_.status))
        .and(new LineObjectTypeSpecification(lineVersionRequestParams.getTypeRestrictions()))
        .and(new EnumSpecification<>(lineVersionRequestParams.getLineCategoryRestrictions(), LineOverviewV3_.lineCategory))
        .and(new SingleStringSpecification<>(lineVersionRequestParams.getSwissLineNumber(),
            LineOverviewV3.Fields.swissLineNumber))
        .and(new SingleStringSpecification<>(lineVersionRequestParams.getBusinessOrganisation(),
            LineOverviewV3.Fields.businessOrganisation))
        .and(new ValidOrEditionTimerangeSpecification<>(lineVersionRequestParams));
  }

}
