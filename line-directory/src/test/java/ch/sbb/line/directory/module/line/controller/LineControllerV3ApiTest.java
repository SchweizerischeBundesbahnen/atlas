package ch.sbb.line.directory.module.line.controller;

import static org.hamcrest.Matchers.hasSize;
import static org.hamcrest.Matchers.is;
import static org.hamcrest.Matchers.nullValue;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import ch.sbb.atlas.api.lidi.enumaration.OfferCategory;
import ch.sbb.atlas.api.lidi.enumaration.v3.TransportRight;
import ch.sbb.atlas.api.lidi.enumaration.v3.LineMeanOfTransport;
import ch.sbb.atlas.business.organisation.service.SharedBusinessOrganisationService;
import ch.sbb.atlas.model.Status;
import ch.sbb.atlas.model.controller.BaseControllerApiTest;
import ch.sbb.atlas.model.controller.WithMockJwtAuthentication;
import ch.sbb.atlas.model.controller.WithMockJwtAuthentication.MockRole;
import ch.sbb.line.directory.module.line.LineVersionV3TestData;
import ch.sbb.line.directory.module.line.repository.LineVersionV3Repository;
import java.time.LocalDate;
import java.util.Set;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.test.context.bean.override.mockito.MockitoBean;

@MockitoBean(types = SharedBusinessOrganisationService.class)
class LineControllerV3ApiTest extends BaseControllerApiTest {

  private static final String VERSIONS_URL = "/v3/lines/versions";

  private final LineVersionV3Repository lineVersionV3Repository;

  @Autowired
  LineControllerV3ApiTest(LineVersionV3Repository lineVersionV3Repository) {
    this.lineVersionV3Repository = lineVersionV3Repository;
  }

  @AfterEach
  void tearDown() {
    lineVersionV3Repository.deleteAll();
  }

  @Test
  void shouldReturnContainerShapeWithoutAuthentication() throws Exception {
    //given
    lineVersionV3Repository.saveAndFlush(LineVersionV3TestData.line());

    //when && then
    mvc.perform(get(VERSIONS_URL))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.objects", hasSize(1)))
        .andExpect(jsonPath("$.totalCount", is(1)));
  }

  @Test
  void shouldNotExposeTypeNorReferencedLineWhenReferencedLineSlnidIsNull() throws Exception {
    //given
    lineVersionV3Repository.saveAndFlush(LineVersionV3TestData.line());

    //when && then
    mvc.perform(get(VERSIONS_URL))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.objects[0].type").doesNotExist())
        .andExpect(jsonPath("$.objects[0].referencedLine", is(nullValue())));
  }

  @Test
  void shouldResolveReferencedLineForReferencingLine() throws Exception {
    //given
    lineVersionV3Repository.saveAndFlush(LineVersionV3TestData.line());
    lineVersionV3Repository.saveAndFlush(LineVersionV3TestData.referencingLine());

    //when && then
    mvc.perform(get(VERSIONS_URL + "/" + LineVersionV3TestData.CHILD_SLNID))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$[0].type").doesNotExist())
        .andExpect(jsonPath("$[0].referencedLine.lineSlnid", is(LineVersionV3TestData.PARENT_SLNID)));
  }

  @Test
  void shouldExposeFotCommentIndependentOfComment() throws Exception {
    //given
    lineVersionV3Repository.saveAndFlush(LineVersionV3TestData.lineBuilder().comment("TU comment").fotComment("BAV comment").build());

    //when && then
    mvc.perform(get(VERSIONS_URL))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.objects[0].comment", is("TU comment")))
        .andExpect(jsonPath("$.objects[0].fotComment", is("BAV comment")));
    mvc.perform(get(VERSIONS_URL + "/" + LineVersionV3TestData.PARENT_SLNID))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$[0].fotComment", is("BAV comment")));
  }

  @Test
  void shouldReturnEmptyContainerWhenTableIsEmpty() throws Exception {
    mvc.perform(get(VERSIONS_URL))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.objects", hasSize(0)))
        .andExpect(jsonPath("$.totalCount", is(0)));
  }

  @Test
  void shouldReturnFirstPageOfThreeRows() throws Exception {
    //given
    saveThreeLineVersions();

    //when && then
    mvc.perform(get(VERSIONS_URL + "?page=0&size=2"))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.objects", hasSize(2)))
        .andExpect(jsonPath("$.totalCount", is(3)));
  }

  @Test
  void shouldReturnEmptyObjectsOnOutOfRangePage() throws Exception {
    //given
    saveThreeLineVersions();

    //when && then
    mvc.perform(get(VERSIONS_URL + "?page=5&size=2"))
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
    mvc.perform(get(VERSIONS_URL + "?swissLineNumber=90.583"))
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
    mvc.perform(get(VERSIONS_URL + "?statusRestrictions=VALIDATED"))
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
    mvc.perform(get(VERSIONS_URL + "?typeRestrictions=REFERENCING_LINE"))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.totalCount", is(1)))
        .andExpect(jsonPath("$.objects[0].referencedLine.lineSlnid", is(LineVersionV3TestData.PARENT_SLNID)));
  }

  @Test
  void shouldRejectUnknownEnumRequestParam() throws Exception {
    mvc.perform(get(VERSIONS_URL + "?statusRestrictions=NOT_AN_ENUM"))
        .andExpect(status().isBadRequest())
        .andExpect(jsonPath("$.status", is(HttpStatus.BAD_REQUEST.value())));
  }

  @Test
  void shouldRejectMalformedDateRequestParam() throws Exception {
    mvc.perform(get(VERSIONS_URL + "?validOn=31-12-2026"))
        .andExpect(status().isBadRequest())
        .andExpect(jsonPath("$.status", is(HttpStatus.BAD_REQUEST.value())));
  }

  @Test
  void shouldReturnVersionsOrderedByValidFromAscending() throws Exception {
    //given
    lineVersionV3Repository.saveAndFlush(LineVersionV3TestData.lineBuilder()
        .validFrom(LocalDate.of(2026, 5, 7))
        .build());
    lineVersionV3Repository.saveAndFlush(LineVersionV3TestData.lineBuilder()
        .validFrom(LocalDate.of(2026, 1, 1))
        .validTo(LocalDate.of(2026, 5, 6))
        .build());

    //when && then
    mvc.perform(get(VERSIONS_URL + "/" + LineVersionV3TestData.PARENT_SLNID))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$", hasSize(2)))
        .andExpect(jsonPath("$[0].validFrom", is("2026-01-01")))
        .andExpect(jsonPath("$[1].validFrom", is("2026-05-07")));
  }

  @Test
  void shouldReturnNotFoundForUnknownSlnid() throws Exception {
    mvc.perform(get(VERSIONS_URL + "/" + LineVersionV3TestData.UNKNOWN_SLNID))
        .andExpect(status().isNotFound())
        .andExpect(jsonPath("$.status", is(HttpStatus.NOT_FOUND.value())))
        .andExpect(jsonPath("$.details[0].field", is("slnid")));
  }

  @Test
  void shouldReturnNullReferencedLineWhenParentIsMissing() throws Exception {
    //given
    lineVersionV3Repository.saveAndFlush(LineVersionV3TestData.referencingLine());

    //when && then
    mvc.perform(get(VERSIONS_URL + "/" + LineVersionV3TestData.CHILD_SLNID))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$[0].referencedLine", is(nullValue())));
  }

  @Test
  void shouldResolveReferencedLineFromRevokedParent() throws Exception {
    //given
    lineVersionV3Repository.saveAndFlush(LineVersionV3TestData.lineBuilder().status(Status.REVOKED).build());
    lineVersionV3Repository.saveAndFlush(LineVersionV3TestData.referencingLine());

    //when && then
    mvc.perform(get(VERSIONS_URL + "/" + LineVersionV3TestData.CHILD_SLNID))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$[0].referencedLine.lineSlnid", is(LineVersionV3TestData.PARENT_SLNID)))
        .andExpect(jsonPath("$[0].referencedLine.transportRight", is(TransportRight.CANTONALLY_APPROVED_LINE.name())));
  }

  @Test
  void shouldExposeTransportRightOfReferencedLineOnlyInsideReferencedLine() throws Exception {
    //given
    lineVersionV3Repository.saveAndFlush(LineVersionV3TestData.line());
    lineVersionV3Repository.saveAndFlush(LineVersionV3TestData.referencingLine());

    //when && then
    mvc.perform(get(VERSIONS_URL + "/" + LineVersionV3TestData.CHILD_SLNID))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$[0].transportRight").doesNotExist())
        .andExpect(jsonPath("$[0].offerCategory", is(OfferCategory.B.name())))
        .andExpect(jsonPath("$[0].referencedLine.transportRight", is(TransportRight.CANTONALLY_APPROVED_LINE.name())))
        .andExpect(jsonPath("$[0].referencedLine.offerCategory").doesNotExist());
  }

  @Test
  void shouldNotExposeWorkflowsButExposeShortNumber() throws Exception {
    //given
    lineVersionV3Repository.saveAndFlush(LineVersionV3TestData.line());

    //when && then
    mvc.perform(get(VERSIONS_URL))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.objects[0].lineVersionWorkflows").doesNotExist())
        .andExpect(jsonPath("$.objects[0].shortNumber", is("583")));
  }

  @Test
  void shouldExposeOwnMeansOfTransportAndFinancingOnReferencingLine() throws Exception {
    //given
    lineVersionV3Repository.saveAndFlush(LineVersionV3TestData.lineBuilder()
        .meansOfTransport(Set.of(LineMeanOfTransport.TRAIN))
        .build());
    lineVersionV3Repository.saveAndFlush(LineVersionV3TestData.referencingLineBuilder()
        .meansOfTransport(Set.of(LineMeanOfTransport.BUS))
        .build());

    //when && then
    mvc.perform(get(VERSIONS_URL + "/" + LineVersionV3TestData.CHILD_SLNID))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$[0].meansOfTransport", hasSize(1)))
        .andExpect(jsonPath("$[0].meansOfTransport[0]", is(LineMeanOfTransport.BUS.name())))
        .andExpect(jsonPath("$[0].financing", is("WBV")));
  }

  @Test
  void shouldExposeCablewayAttributes() throws Exception {
    //given
    lineVersionV3Repository.saveAndFlush(LineVersionV3TestData.cableway());

    //when && then
    mvc.perform(get(VERSIONS_URL + "/" + LineVersionV3TestData.CABLEWAY_SLNID))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$[0].cablewayInstallationNumber", is("3521")))
        .andExpect(jsonPath("$[0].cablewayInstallationType", is("Pendelbahn")))
        .andExpect(jsonPath("$[0].cablewayInstallationName", is("Luftseilbahn Wengen - Maennlichen")));
  }

  @Test
  void shouldReturnNullCablewayAttributesForNonCablewayLine() throws Exception {
    //given
    lineVersionV3Repository.saveAndFlush(LineVersionV3TestData.line());

    //when && then
    mvc.perform(get(VERSIONS_URL + "/" + LineVersionV3TestData.PARENT_SLNID))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$[0].cablewayInstallationNumber", is(nullValue())))
        .andExpect(jsonPath("$[0].cablewayInstallationType", is(nullValue())))
        .andExpect(jsonPath("$[0].cablewayInstallationName", is(nullValue())));
  }

  @Test
  @WithMockJwtAuthentication(role = MockRole.UNAUTHORIZED)
  void shouldGetLineVersionsAsUnauthorized() throws Exception {
    //given
    lineVersionV3Repository.saveAndFlush(LineVersionV3TestData.line());

    //when && then
    mvc.perform(get(VERSIONS_URL))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.objects", hasSize(1)));
  }

  @Test
  @WithMockJwtAuthentication(role = MockRole.UNAUTHORIZED)
  void shouldGetLineVersionsBySlnidAsUnauthorized() throws Exception {
    //given
    lineVersionV3Repository.saveAndFlush(LineVersionV3TestData.line());

    //when && then
    mvc.perform(get(VERSIONS_URL + "/" + LineVersionV3TestData.PARENT_SLNID))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$", hasSize(1)));
  }

  @Test
  @WithMockJwtAuthentication(role = MockRole.STANDARD)
  void shouldGetLineVersionsAsStandardUser() throws Exception {
    //given
    lineVersionV3Repository.saveAndFlush(LineVersionV3TestData.line());

    //when && then
    mvc.perform(get(VERSIONS_URL))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.objects", hasSize(1)));
  }

  private void saveThreeLineVersions() {
    lineVersionV3Repository.saveAndFlush(LineVersionV3TestData.lineBuilder().slnid("ch:1:slnid:3000001").build());
    lineVersionV3Repository.saveAndFlush(LineVersionV3TestData.lineBuilder().slnid("ch:1:slnid:3000002").build());
    lineVersionV3Repository.saveAndFlush(LineVersionV3TestData.lineBuilder().slnid("ch:1:slnid:3000003").build());
  }

}
