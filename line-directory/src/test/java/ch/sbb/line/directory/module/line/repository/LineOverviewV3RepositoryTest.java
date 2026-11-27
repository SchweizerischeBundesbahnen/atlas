package ch.sbb.line.directory.module.line.repository;

import static org.assertj.core.api.Assertions.assertThat;

import ch.sbb.atlas.api.lidi.enumaration.v3.LineMeanOfTransport;
import ch.sbb.atlas.model.controller.IntegrationTest;
import ch.sbb.line.directory.module.line.LineVersionV3TestData;
import ch.sbb.line.directory.module.line.entity.LineOverviewV3;
import ch.sbb.line.directory.module.line.entity.LineVersionV3;
import java.time.LocalDate;
import java.util.List;
import java.util.Set;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;

@IntegrationTest
class LineOverviewV3RepositoryTest {

  private static final LocalDate TODAY = LocalDate.now();

  private final LineOverviewV3Repository lineOverviewV3Repository;
  private final LineVersionV3Repository lineVersionV3Repository;

  @Autowired
  LineOverviewV3RepositoryTest(LineOverviewV3Repository lineOverviewV3Repository, LineVersionV3Repository lineVersionV3Repository) {
    this.lineOverviewV3Repository = lineOverviewV3Repository;
    this.lineVersionV3Repository = lineVersionV3Repository;
  }

  @AfterEach
  void tearDown() {
    lineVersionV3Repository.deleteAll();
  }

  @Test
  void shouldShowVersionValidTodayWithValidityOfAllVersions() {
    //given
    saveVersion(TODAY.minusYears(2), TODAY.minusYears(1), "past");
    LineVersionV3 current = saveVersion(TODAY.minusYears(1).plusDays(1), TODAY, "current");
    saveVersion(TODAY.plusDays(1), TODAY.plusYears(2), "future");

    //when
    List<LineOverviewV3> lines = lineOverviewV3Repository.findAll();

    //then
    assertThat(lines).hasSize(1);
    LineOverviewV3 line = lines.getFirst();
    assertThat(line.getId()).isEqualTo(current.getId());
    assertThat(line.getSlnid()).isEqualTo(LineVersionV3TestData.PARENT_SLNID);
    assertThat(line.getDescription()).isEqualTo("current");
    assertThat(line.getValidFrom()).isEqualTo(TODAY.minusYears(2));
    assertThat(line.getValidTo()).isEqualTo(TODAY.plusYears(2));
    assertThat(line.getVersion()).isEqualTo(current.getVersion());
  }

  @Test
  void shouldShowNextFutureVersionWhenNoVersionIsValidToday() {
    //given
    saveVersion(TODAY.minusDays(30), TODAY.minusDays(1), "past");
    saveVersion(TODAY.plusDays(20), TODAY.plusDays(30), "later future");
    saveVersion(TODAY.plusDays(2), TODAY.plusDays(19), "next future");

    //when
    List<LineOverviewV3> lines = lineOverviewV3Repository.findAll();

    //then
    assertThat(lines).hasSize(1);
    assertThat(lines.getFirst().getDescription()).isEqualTo("next future");
    assertThat(lines.getFirst().getValidFrom()).isEqualTo(TODAY.minusDays(30));
    assertThat(lines.getFirst().getValidTo()).isEqualTo(TODAY.plusDays(30));
  }

  @Test
  void shouldShowLatestVersionWhenAllVersionsAreInThePast() {
    //given
    saveVersion(TODAY.minusDays(30), TODAY.minusDays(11), "older past");
    saveVersion(TODAY.minusDays(10), TODAY.minusDays(1), "latest past");

    //when
    List<LineOverviewV3> lines = lineOverviewV3Repository.findAll();

    //then
    assertThat(lines).hasSize(1);
    assertThat(lines.getFirst().getDescription()).isEqualTo("latest past");
  }

  @Test
  void shouldLoadMeansOfTransportOfShownVersion() {
    //given
    lineVersionV3Repository.saveAndFlush(LineVersionV3TestData.lineBuilder()
        .validFrom(TODAY.minusDays(10)).validTo(TODAY.minusDays(1))
        .meansOfTransport(Set.of(LineMeanOfTransport.BUS)).build());
    lineVersionV3Repository.saveAndFlush(LineVersionV3TestData.lineBuilder()
        .validFrom(TODAY).validTo(TODAY.plusDays(10))
        .meansOfTransport(Set.of(LineMeanOfTransport.TRAIN, LineMeanOfTransport.TRAM)).build());

    //when
    List<LineOverviewV3> lines = lineOverviewV3Repository.findAll();

    //then
    assertThat(lines).hasSize(1);
    assertThat(lines.getFirst().getMeansOfTransport())
        .containsExactlyInAnyOrder(LineMeanOfTransport.TRAIN, LineMeanOfTransport.TRAM);
  }

  @Test
  void shouldPageAndSortLinesInsteadOfVersions() {
    //given
    lineVersionV3Repository.saveAndFlush(LineVersionV3TestData.lineBuilder()
        .slnid("ch:1:slnid:3000001").validFrom(TODAY.minusYears(1)).validTo(TODAY).build());
    lineVersionV3Repository.saveAndFlush(LineVersionV3TestData.lineBuilder()
        .slnid("ch:1:slnid:3000001").validFrom(TODAY.plusDays(1)).validTo(TODAY.plusYears(1)).build());
    lineVersionV3Repository.saveAndFlush(LineVersionV3TestData.lineBuilder().slnid("ch:1:slnid:3000002").build());
    lineVersionV3Repository.saveAndFlush(LineVersionV3TestData.lineBuilder().slnid("ch:1:slnid:3000003").build());

    //when
    Page<LineOverviewV3> secondPage = lineOverviewV3Repository.findAll(
        PageRequest.of(1, 2, Sort.by(Sort.Direction.DESC, LineOverviewV3.Fields.slnid)));

    //then
    assertThat(secondPage.getTotalElements()).isEqualTo(3);
    assertThat(secondPage.getContent()).extracting(LineOverviewV3::getSlnid).containsExactly("ch:1:slnid:3000001");
  }

  private LineVersionV3 saveVersion(LocalDate validFrom, LocalDate validTo, String description) {
    return lineVersionV3Repository.saveAndFlush(LineVersionV3TestData.lineBuilder()
        .validFrom(validFrom)
        .validTo(validTo)
        .description(description)
        .build());
  }

}
