package ch.sbb.line.directory.module.line.controller;

import static org.hamcrest.Matchers.contains;
import static org.hamcrest.Matchers.containsInAnyOrder;
import static org.hamcrest.Matchers.hasSize;
import static org.assertj.core.api.Assertions.assertThat;
import static ch.sbb.line.directory.module.line.LineVersionV3TestData.CHILD_SLNID;
import static ch.sbb.line.directory.module.line.LineVersionV3TestData.PARENT_SLNID;
import static ch.sbb.line.directory.module.line.LineVersionV3TestData.updateModelOf;
import static org.hamcrest.Matchers.is;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import ch.sbb.atlas.api.lidi.UpdateLineVersionModelV3;
import ch.sbb.atlas.business.organisation.service.SharedBusinessOrganisationService;
import ch.sbb.atlas.model.Status;
import ch.sbb.atlas.model.controller.BaseControllerApiTest;
import ch.sbb.atlas.model.controller.WithMockJwtAuthentication;
import ch.sbb.atlas.model.controller.WithMockJwtAuthentication.MockRole;
import ch.sbb.line.directory.module.line.LineVersionV3TestData;
import ch.sbb.line.directory.module.line.entity.LineVersionV3;
import ch.sbb.line.directory.module.line.repository.LineVersionV3Repository;
import java.time.LocalDate;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.test.context.bean.override.mockito.MockitoBean;

@MockitoBean(types = SharedBusinessOrganisationService.class)
class LineControllerInternalV3ApiTest extends BaseControllerApiTest {

  private static final String OVERVIEW_URL = "/v3/internal/lines";
  private static final String AFFECTED_REFERENCED_BY_URL = "/v3/internal/lines/affectedReferencedBy";

  private final LineVersionV3Repository lineVersionV3Repository;

  @Autowired
  LineControllerInternalV3ApiTest(LineVersionV3Repository lineVersionV3Repository) {
    this.lineVersionV3Repository = lineVersionV3Repository;
  }

  @AfterEach
  void tearDown() {
    lineVersionV3Repository.deleteAll();
  }

  @Test
  void shouldRevokeParentAndAllDirectChildren() throws Exception {
    LocalDate split = LocalDate.of(2028, 1, 1);
    lineVersionV3Repository.saveAndFlush(LineVersionV3TestData.line());
    lineVersionV3Repository.saveAndFlush(LineVersionV3TestData.referencingLineBuilder().validTo(split.minusDays(1)).build());
    lineVersionV3Repository.saveAndFlush(LineVersionV3TestData.referencingLineBuilder().validFrom(split).build());
    lineVersionV3Repository.saveAndFlush(LineVersionV3TestData.concessionReferencingLineBuilder().build());
    lineVersionV3Repository.saveAndFlush(LineVersionV3TestData.zone());

    mvc.perform(post(OVERVIEW_URL + "/{slnid}/revoke", PARENT_SLNID)).andExpect(status().isOk());

    assertThat(lineVersionV3Repository.findAllByReferencedLineSlnid(PARENT_SLNID))
        .hasSize(3).extracting(LineVersionV3::getStatus).containsOnly(Status.REVOKED);
    assertThat(lineVersionV3Repository.findAllBySlnidOrderByValidFrom(CHILD_SLNID))
        .extracting(LineVersionV3::getValidTo).containsExactly(split.minusDays(1), split);
    assertThat(lineVersionV3Repository.findAllBySlnidOrderByValidFrom(PARENT_SLNID))
        .singleElement().satisfies(parent -> {
          assertThat(parent.getStatus()).isEqualTo(Status.REVOKED);
          assertThat(parent.getValidTo()).isEqualTo(parent.getValidFrom());
        });
    assertThat(lineVersionV3Repository.findAllBySlnidOrderByValidFrom(LineVersionV3TestData.ZONE_SLNID))
        .extracting(LineVersionV3::getStatus).containsExactly(Status.VALIDATED);
  }

  @Test
  void shouldLeaveParentAndSiblingUnchangedWhenRevokingChild() throws Exception {
    lineVersionV3Repository.saveAndFlush(LineVersionV3TestData.line());
    lineVersionV3Repository.saveAndFlush(LineVersionV3TestData.referencingLine());
    lineVersionV3Repository.saveAndFlush(LineVersionV3TestData.concessionReferencingLineBuilder().build());

    mvc.perform(post(OVERVIEW_URL + "/{slnid}/revoke", CHILD_SLNID)).andExpect(status().isOk());

    assertThat(lineVersionV3Repository.findAllBySlnidOrderByValidFrom(CHILD_SLNID))
        .extracting(LineVersionV3::getStatus).containsExactly(Status.REVOKED);
    assertThat(lineVersionV3Repository.findAll().stream().filter(v -> !CHILD_SLNID.equals(v.getSlnid())))
        .extracting(LineVersionV3::getStatus).containsExactly(Status.VALIDATED, Status.VALIDATED);
  }

  @Test
  void shouldRollBackEntireRevokeWhenChildInReview() throws Exception {
    LineVersionV3 parent = lineVersionV3Repository.saveAndFlush(LineVersionV3TestData.line());
    lineVersionV3Repository.saveAndFlush(LineVersionV3TestData.referencingLineBuilder().status(Status.IN_REVIEW).build());

    mvc.perform(post(OVERVIEW_URL + "/{slnid}/revoke", PARENT_SLNID)).andExpect(status().isForbidden());

    assertThat(lineVersionV3Repository.findById(parent.getId())).get().satisfies(unchanged -> {
      assertThat(unchanged.getStatus()).isEqualTo(Status.VALIDATED);
      assertThat(unchanged.getValidTo()).isEqualTo(parent.getValidTo());
    });
  }

  @Test
  void shouldRejectRevokeOfUnknownLine() throws Exception {
    mvc.perform(post(OVERVIEW_URL + "/{slnid}/revoke", LineVersionV3TestData.UNKNOWN_SLNID))
        .andExpect(status().isNotFound());
  }

  @Test
  @WithMockJwtAuthentication(role = MockRole.UNAUTHORIZED)
  void shouldRejectUnauthorizedRevoke() throws Exception {
    lineVersionV3Repository.saveAndFlush(LineVersionV3TestData.line());
    mvc.perform(post(OVERVIEW_URL + "/{slnid}/revoke", PARENT_SLNID)).andExpect(status().isForbidden());
    assertThat(lineVersionV3Repository.findAll()).extracting(LineVersionV3::getStatus).containsExactly(Status.VALIDATED);
  }

  @Test
  void shouldReturnAllowedAndNotAllowedReferencingLinesWhenShorteningValidTo() throws Exception {
    //given
    LineVersionV3 parent = lineVersionV3Repository.saveAndFlush(LineVersionV3TestData.line());
    lineVersionV3Repository.saveAndFlush(LineVersionV3TestData.referencingLine());
    lineVersionV3Repository.saveAndFlush(LineVersionV3TestData.concessionReferencingLineBuilder()
        .validTo(LocalDate.of(2027, 12, 31)).build());
    lineVersionV3Repository.saveAndFlush(LineVersionV3TestData.concessionReferencingLineBuilder()
        .validFrom(LocalDate.of(2028, 1, 1)).build());
    UpdateLineVersionModelV3 updateRequest = updateModelOf(parent).validTo(LocalDate.of(2027, 6, 30)).build();

    //when && then
    mvc.perform(post(AFFECTED_REFERENCED_BY_URL + "/{id}", parent.getId())
            .contentType(MediaType.APPLICATION_JSON)
            .content(mapper.writeValueAsString(updateRequest)))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.allowedReferencingLines", contains(CHILD_SLNID)))
        .andExpect(jsonPath("$.notAllowedReferencingLines",
            contains(LineVersionV3TestData.CONCESSION_REFERENCING_LINE_SLNID)));

    assertThat(lineVersionV3Repository.findAllBySlnidOrderByValidFrom(CHILD_SLNID))
        .extracting(LineVersionV3::getValidTo).containsExactly(LocalDate.of(9999, 12, 31));
  }

  @Test
  void shouldReturnNoAffectedReferencingLinesWhenNotOnlyValidityChanged() throws Exception {
    //given
    LineVersionV3 parent = lineVersionV3Repository.saveAndFlush(LineVersionV3TestData.line());
    lineVersionV3Repository.saveAndFlush(LineVersionV3TestData.referencingLine());
    UpdateLineVersionModelV3 updateRequest = updateModelOf(parent)
        .description("Updated description")
        .validTo(LocalDate.of(2027, 6, 30))
        .build();

    //when && then
    mvc.perform(post(AFFECTED_REFERENCED_BY_URL + "/{id}", parent.getId())
            .contentType(MediaType.APPLICATION_JSON)
            .content(mapper.writeValueAsString(updateRequest)))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.allowedReferencingLines", hasSize(0)))
        .andExpect(jsonPath("$.notAllowedReferencingLines", hasSize(0)));
  }

  @Test
  void shouldReturnNotFoundWhenCheckingAffectedReferencedByOfUnknownId() throws Exception {
    UpdateLineVersionModelV3 updateRequest = updateModelOf(LineVersionV3TestData.line()).etagVersion(0).build();

    mvc.perform(post(AFFECTED_REFERENCED_BY_URL + "/99999")
            .contentType(MediaType.APPLICATION_JSON)
            .content(mapper.writeValueAsString(updateRequest)))
        .andExpect(status().isNotFound());
  }

  @Test
  void shouldCheckAffectedReferencedByRejectInvalidRequest() throws Exception {
    UpdateLineVersionModelV3 updateRequest = UpdateLineVersionModelV3.builder()
        // Missing required description field
        .etagVersion(1)
        .build();

    mvc.perform(post(AFFECTED_REFERENCED_BY_URL + "/999")
            .contentType(MediaType.APPLICATION_JSON)
            .content(mapper.writeValueAsString(updateRequest)))
        .andExpect(status().isBadRequest());
  }

  @Test
  @WithMockJwtAuthentication(role = MockRole.UNAUTHORIZED)
  void shouldCheckAffectedReferencedByAsUnauthorized() throws Exception {
    LineVersionV3 parent = lineVersionV3Repository.saveAndFlush(LineVersionV3TestData.line());
    lineVersionV3Repository.saveAndFlush(LineVersionV3TestData.referencingLine());
    UpdateLineVersionModelV3 updateRequest = updateModelOf(parent).validTo(LocalDate.of(2027, 6, 30)).build();

    mvc.perform(post(AFFECTED_REFERENCED_BY_URL + "/{id}", parent.getId())
            .contentType(MediaType.APPLICATION_JSON)
            .content(mapper.writeValueAsString(updateRequest)))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.allowedReferencingLines", contains(CHILD_SLNID)));
  }

  @Test
  void shouldReturnContainerShapeWithoutAuthentication() throws Exception {
    //given
    lineVersionV3Repository.saveAndFlush(LineVersionV3TestData.line());

    //when && then
    mvc.perform(get(OVERVIEW_URL))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.objects", hasSize(1)))
        .andExpect(jsonPath("$.totalCount", is(1)));
  }

  @Test
  void shouldReturnEmptyContainerWhenTableIsEmpty() throws Exception {
    mvc.perform(get(OVERVIEW_URL))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.objects", hasSize(0)))
        .andExpect(jsonPath("$.totalCount", is(0)));
  }

  @Test
  void shouldReturnFirstPageOfThreeRows() throws Exception {
    //given
    saveThreeLineVersions();

    //when && then
    mvc.perform(get(OVERVIEW_URL + "?page=0&size=2"))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.objects", hasSize(2)))
        .andExpect(jsonPath("$.totalCount", is(3)));
  }

  @Test
  void shouldReturnEmptyObjectsOnOutOfRangePage() throws Exception {
    //given
    saveThreeLineVersions();

    //when && then
    mvc.perform(get(OVERVIEW_URL + "?page=5&size=2"))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.objects", hasSize(0)))
        .andExpect(jsonPath("$.totalCount", is(3)));
  }

  @Test
  void shouldFilterBySwissLineNumber() throws Exception {
    //given
    lineVersionV3Repository.saveAndFlush(LineVersionV3TestData.lineBuilder().swissLineNumber("90.583").build());
    lineVersionV3Repository.saveAndFlush(LineVersionV3TestData.lineBuilder()
        .slnid("ch:1:slnid:2000001")
        .swissLineNumber("IC61")
        .build());

    //when && then
    mvc.perform(get(OVERVIEW_URL + "?swissLineNumber=90.583"))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.totalCount", is(1)))
        .andExpect(jsonPath("$.objects[0].swissLineNumber", is("90.583")));
  }

  @Test
  void shouldFilterByStatusRestrictions() throws Exception {
    //given
    lineVersionV3Repository.saveAndFlush(LineVersionV3TestData.lineBuilder().status(Status.VALIDATED).build());
    lineVersionV3Repository.saveAndFlush(LineVersionV3TestData.lineBuilder()
        .slnid("ch:1:slnid:2000001")
        .status(Status.REVOKED)
        .build());

    //when && then
    mvc.perform(get(OVERVIEW_URL + "?statusRestrictions=VALIDATED"))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.totalCount", is(1)))
        .andExpect(jsonPath("$.objects[0].status", is(Status.VALIDATED.name())));
  }

  @Test
  void shouldFilterByTypeRestrictions() throws Exception {
    //given
    lineVersionV3Repository.saveAndFlush(LineVersionV3TestData.line());
    lineVersionV3Repository.saveAndFlush(LineVersionV3TestData.referencingLine());

    //when && then
    mvc.perform(get(OVERVIEW_URL + "?typeRestrictions=REFERENCING_LINE"))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.totalCount", is(1)))
        .andExpect(jsonPath("$.objects[0].referencedLine.lineSlnid", is(LineVersionV3TestData.PARENT_SLNID)));
  }

  @Test
  void shouldFilterByLineCategoryRestrictions() throws Exception {
    //given
    lineVersionV3Repository.saveAndFlush(LineVersionV3TestData.line());
    lineVersionV3Repository.saveAndFlush(LineVersionV3TestData.referencingLine());
    lineVersionV3Repository.saveAndFlush(LineVersionV3TestData.zone());

    //when && then
    mvc.perform(get(OVERVIEW_URL + "?lineCategoryRestrictions=ORDERLY&lineCategoryRestrictions=ZONE"))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.totalCount", is(2)))
        .andExpect(jsonPath("$.objects[*].lineCategory", containsInAnyOrder("ORDERLY", "ZONE")));
  }

  @Test
  void shouldFilterBySearchCriteria() throws Exception {
    //given
    lineVersionV3Repository.saveAndFlush(LineVersionV3TestData.line());
    lineVersionV3Repository.saveAndFlush(LineVersionV3TestData.cableway());

    //when && then
    mvc.perform(get(OVERVIEW_URL + "?searchCriteria=wengen"))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.totalCount", is(1)))
        .andExpect(jsonPath("$.objects[0].slnid", is(LineVersionV3TestData.CABLEWAY_SLNID)));
  }

  @Test
  void shouldCombineMultipleSearchCriteriaWithAnd() throws Exception {
    //given
    lineVersionV3Repository.saveAndFlush(LineVersionV3TestData.line());
    lineVersionV3Repository.saveAndFlush(LineVersionV3TestData.cableway());

    //when && then
    mvc.perform(get(OVERVIEW_URL + "?searchCriteria=90.583&searchCriteria=Surses"))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.totalCount", is(1)))
        .andExpect(jsonPath("$.objects[0].slnid", is(LineVersionV3TestData.PARENT_SLNID)));
    mvc.perform(get(OVERVIEW_URL + "?searchCriteria=90.583&searchCriteria=Wengen"))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.totalCount", is(0)));
  }

  @Test
  void shouldRejectUnknownEnumRequestParam() throws Exception {
    mvc.perform(get(OVERVIEW_URL + "?statusRestrictions=NOT_AN_ENUM"))
        .andExpect(status().isBadRequest())
        .andExpect(jsonPath("$.status", is(HttpStatus.BAD_REQUEST.value())));
  }

  @Test
  void shouldRejectMalformedDateRequestParam() throws Exception {
    mvc.perform(get(OVERVIEW_URL + "?validOn=31-12-2026"))
        .andExpect(status().isBadRequest())
        .andExpect(jsonPath("$.status", is(HttpStatus.BAD_REQUEST.value())));
  }

  @Test
  @WithMockJwtAuthentication(role = MockRole.UNAUTHORIZED)
  void shouldGetLineVersionsAsUnauthorized() throws Exception {
    //given
    lineVersionV3Repository.saveAndFlush(LineVersionV3TestData.line());

    //when && then
    mvc.perform(get(OVERVIEW_URL))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.objects", hasSize(1)));
  }

  @Test
  @WithMockJwtAuthentication(role = MockRole.STANDARD)
  void shouldGetLineVersionsAsStandardUser() throws Exception {
    //given
    lineVersionV3Repository.saveAndFlush(LineVersionV3TestData.line());

    //when && then
    mvc.perform(get(OVERVIEW_URL))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.objects", hasSize(1)));
  }

  @Test
  void shouldMergeVersionsOfSameSlnidAndShowVersionValidToday() throws Exception {
    //given
    LocalDate today = LocalDate.now();
    lineVersionV3Repository.saveAndFlush(LineVersionV3TestData.lineBuilder()
        .validFrom(today.minusYears(2)).validTo(today.minusYears(1)).description("past").build());
    lineVersionV3Repository.saveAndFlush(LineVersionV3TestData.lineBuilder()
        .validFrom(today.minusYears(1).plusDays(1)).validTo(today.plusYears(1)).description("current").build());
    lineVersionV3Repository.saveAndFlush(LineVersionV3TestData.lineBuilder()
        .validFrom(today.plusYears(1).plusDays(1)).validTo(today.plusYears(2)).description("future").build());

    //when && then
    mvc.perform(get(OVERVIEW_URL))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.totalCount", is(1)))
        .andExpect(jsonPath("$.objects", hasSize(1)))
        .andExpect(jsonPath("$.objects[0].slnid", is(PARENT_SLNID)))
        .andExpect(jsonPath("$.objects[0].description", is("current")))
        .andExpect(jsonPath("$.objects[0].validFrom", is(today.minusYears(2).toString())))
        .andExpect(jsonPath("$.objects[0].validTo", is(today.plusYears(2).toString())));
  }

  @Test
  void shouldShowEarliestFutureVersionWhenNoVersionIsValidToday() throws Exception {
    //given
    LocalDate today = LocalDate.now();
    lineVersionV3Repository.saveAndFlush(LineVersionV3TestData.lineBuilder()
        .validFrom(today.plusDays(20)).validTo(today.plusDays(30)).description("later future").build());
    lineVersionV3Repository.saveAndFlush(LineVersionV3TestData.lineBuilder()
        .validFrom(today.plusDays(2)).validTo(today.plusDays(19)).description("next future").build());

    //when && then
    mvc.perform(get(OVERVIEW_URL))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.totalCount", is(1)))
        .andExpect(jsonPath("$.objects[0].description", is("next future")))
        .andExpect(jsonPath("$.objects[0].validFrom", is(today.plusDays(2).toString())))
        .andExpect(jsonPath("$.objects[0].validTo", is(today.plusDays(30).toString())));
  }

  @Test
  void shouldShowLatestVersionWhenAllVersionsAreInThePast() throws Exception {
    //given
    LocalDate today = LocalDate.now();
    lineVersionV3Repository.saveAndFlush(LineVersionV3TestData.lineBuilder()
        .validFrom(today.minusDays(30)).validTo(today.minusDays(11)).description("older past").build());
    lineVersionV3Repository.saveAndFlush(LineVersionV3TestData.lineBuilder()
        .validFrom(today.minusDays(10)).validTo(today.minusDays(1)).description("latest past").build());

    //when && then
    mvc.perform(get(OVERVIEW_URL))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.totalCount", is(1)))
        .andExpect(jsonPath("$.objects[0].description", is("latest past")))
        .andExpect(jsonPath("$.objects[0].validFrom", is(today.minusDays(30).toString())))
        .andExpect(jsonPath("$.objects[0].validTo", is(today.minusDays(1).toString())));
  }

  @Test
  void shouldPageAndCountLinesInsteadOfVersions() throws Exception {
    //given
    LocalDate today = LocalDate.now();
    lineVersionV3Repository.saveAndFlush(LineVersionV3TestData.lineBuilder()
        .slnid("ch:1:slnid:3000001").validFrom(today.minusYears(1)).validTo(today).build());
    lineVersionV3Repository.saveAndFlush(LineVersionV3TestData.lineBuilder()
        .slnid("ch:1:slnid:3000001").validFrom(today.plusDays(1)).validTo(today.plusYears(1)).build());
    lineVersionV3Repository.saveAndFlush(LineVersionV3TestData.lineBuilder().slnid("ch:1:slnid:3000002").build());
    lineVersionV3Repository.saveAndFlush(LineVersionV3TestData.lineBuilder().slnid("ch:1:slnid:3000003").build());

    //when && then
    mvc.perform(get(OVERVIEW_URL + "?page=0&size=2"))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.objects", hasSize(2)))
        .andExpect(jsonPath("$.totalCount", is(3)));
    mvc.perform(get(OVERVIEW_URL + "?page=1&size=2"))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.objects", hasSize(1)))
        .andExpect(jsonPath("$.totalCount", is(3)));
  }

  @Test
  void shouldResolveReferencedLineInOverview() throws Exception {
    //given
    lineVersionV3Repository.saveAndFlush(LineVersionV3TestData.line());
    lineVersionV3Repository.saveAndFlush(LineVersionV3TestData.referencingLine());

    //when && then
    mvc.perform(get(OVERVIEW_URL + "?typeRestrictions=REFERENCING_LINE"))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.totalCount", is(1)))
        .andExpect(jsonPath("$.objects[0].slnid", is(CHILD_SLNID)))
        .andExpect(jsonPath("$.objects[0].referencedLine.lineSlnid", is(PARENT_SLNID)));
  }

  private void saveThreeLineVersions() {
    lineVersionV3Repository.saveAndFlush(LineVersionV3TestData.lineBuilder().slnid("ch:1:slnid:3000001").build());
    lineVersionV3Repository.saveAndFlush(LineVersionV3TestData.lineBuilder().slnid("ch:1:slnid:3000002").build());
    lineVersionV3Repository.saveAndFlush(LineVersionV3TestData.lineBuilder().slnid("ch:1:slnid:3000003").build());
  }

}
