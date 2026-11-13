package ch.sbb.line.directory.module.line.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.when;

import ch.sbb.atlas.api.lidi.enumaration.OfferCategory;
import ch.sbb.atlas.api.lidi.enumaration.v3.TransportRight;
import ch.sbb.atlas.api.lidi.enumaration.v3.Financing;
import ch.sbb.atlas.api.lidi.enumaration.v3.LineMeanOfTransport;
import ch.sbb.atlas.api.lidi.enumaration.v3.LineCategory;
import ch.sbb.line.directory.module.line.LineVersionV3TestData;
import ch.sbb.line.directory.module.line.entity.LineVersionV3;
import ch.sbb.line.directory.module.line.entity.LineVersionV3.LineVersionV3Builder;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Set;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.mockito.Mock;
import org.mockito.MockitoAnnotations;

class LineV3ShorteningServiceTest {

  private static final String PARENT = "mainline";

  @Mock
  private LineVersionV3ReadService lineVersionV3ReadService;

  private LineV3ShorteningService lineV3ShorteningService;

  @BeforeEach
  void setUp() {
    MockitoAnnotations.openMocks(this);
    lineV3ShorteningService = new LineV3ShorteningService(lineVersionV3ReadService);
  }

  @Test
  void shouldReturnAllowedReferencingLinesWhenReferencingLineHasOnlyOneVersion() {
    // Given
    LineVersionV3 lineVersion = parent(1000L, date(1999, 1, 1), date(2017, 12, 31), "desc");
    LineVersionV3 editedVersion = parent(1000L, date(2000, 1, 1), date(2015, 12, 31), "desc");
    LineVersionV3 referencingLine = referencingLine("12345", date(1999, 1, 1), date(2017, 12, 31), "oldestVersion");

    stubParentVersions(lineVersion);
    stubReferencingLines(referencingLine);
    stubReferencingLineVersions("12345", referencingLine);

    // When
    AffectedLineV3ReferencingLines result = lineV3ShorteningService.checkAffectedReferencingLines(lineVersion, editedVersion);

    // Then
    assertThat(result.allowedReferencingLines()).containsExactly("12345");
    assertThat(result.notAllowedReferencingLines()).isEmpty();
  }

  @Test
  void shouldReturnAllowedReferencingLinesWhenReferencingLineHasMultipleVersions() {
    // Given
    LineVersionV3 lineVersion = parent(1000L, date(1999, 1, 1), date(2017, 12, 31), "desc");
    LineVersionV3 editedVersion = parent(1000L, date(2000, 1, 1), date(2015, 12, 31), "desc");
    LineVersionV3 referencingLine1 = referencingLine("12345", date(2001, 1, 1), date(2008, 12, 31), "oldestVersion");
    LineVersionV3 referencingLine2 = referencingLine("12345", date(2009, 1, 1), date(2016, 12, 31), "latestVersion");

    stubParentVersions(lineVersion);
    stubReferencingLines(referencingLine1, referencingLine2);
    stubReferencingLineVersions("12345", referencingLine1, referencingLine2);

    // When
    AffectedLineV3ReferencingLines result = lineV3ShorteningService.checkAffectedReferencingLines(lineVersion, editedVersion);

    // Then
    assertThat(result.allowedReferencingLines()).containsExactly("12345");
    assertThat(result.hasAllowedReferencingLines()).isTrue();
    assertThat(result.hasNotAllowedReferencingLines()).isFalse();
    assertThat(result.isEmpty()).isFalse();
  }

  @Test
  void shouldReturnAllowedAndNotAllowedReferencingLines() {
    // Given
    LineVersionV3 lineVersion = parent(1000L, date(2004, 1, 1), date(2015, 12, 31), "desc");
    LineVersionV3 editedVersion = parent(1000L, date(2004, 1, 31), date(2016, 1, 1), "desc");
    LineVersionV3 allowed1 = referencingLine("12345", date(2000, 1, 1), date(2008, 12, 31), "oldestVersion");
    LineVersionV3 allowed2 = referencingLine("12345", date(2009, 1, 1), date(2016, 12, 31), "latestVersion");
    LineVersionV3 notAllowed1 = referencingLine("4321", date(2002, 1, 1), date(2003, 12, 31), "oldestVersion");
    LineVersionV3 notAllowed2 = referencingLine("4321", date(2016, 1, 1), date(2019, 12, 31), "latestVersion");

    stubParentVersions(lineVersion);
    stubReferencingLines(allowed1, allowed2, notAllowed1, notAllowed2);
    stubReferencingLineVersions("12345", allowed1, allowed2);
    stubReferencingLineVersions("4321", notAllowed1, notAllowed2);

    // When
    AffectedLineV3ReferencingLines result = lineV3ShorteningService.checkAffectedReferencingLines(lineVersion, editedVersion);

    // Then
    assertThat(result.allowedReferencingLines()).containsExactly("12345");
    assertThat(result.notAllowedReferencingLines()).containsExactly("4321");
  }

  @Test
  void shouldReturnNotAllowedReferencingLines() {
    // Given
    LineVersionV3 lineVersion = parent(1000L, date(1999, 1, 1), date(2017, 12, 31), "desc");
    LineVersionV3 editedVersion = parent(1000L, date(2004, 1, 1), date(2015, 12, 31), "desc");
    LineVersionV3 notAllowed1 = referencingLine("12345", date(2001, 1, 1), date(2002, 12, 31), "oldestVersion");
    LineVersionV3 notAllowed2 = referencingLine("12345", date(2003, 1, 1), date(2016, 12, 31), "latestVersion");

    stubParentVersions(lineVersion);
    stubReferencingLines(notAllowed1, notAllowed2);
    stubReferencingLineVersions("12345", notAllowed1, notAllowed2);

    // When
    AffectedLineV3ReferencingLines result = lineV3ShorteningService.checkAffectedReferencingLines(lineVersion, editedVersion);

    // Then
    assertThat(result.notAllowedReferencingLines()).containsExactly("12345");
    assertThat(result.allowedReferencingLines()).isEmpty();
    assertThat(result.hasNotAllowedReferencingLines()).isTrue();
  }

  @Test
  void shouldPrepareLatestReferencingLineVersionToShortWhenOnlyValidToIsShortened() {
    // Given
    LineVersionV3 lineVersion = parent(1000L, date(1999, 1, 1), date(2017, 1, 1), "desc");
    LineVersionV3 editedVersion = parent(null, date(1999, 1, 1), date(2015, 1, 1), "desc");
    LineVersionV3 referencingLine1 = referencingLine("1234", date(1999, 1, 1), date(2008, 1, 1), "version 1");
    LineVersionV3 referencingLine2 = referencingLine("1234", date(2008, 1, 2), date(2016, 1, 1), "version 2");

    stubParentVersions(lineVersion);
    stubReferencingLines(referencingLine1, referencingLine2);
    stubReferencingLineVersions("1234", referencingLine1, referencingLine2);

    // When
    List<LineV3ReferencingLineShortening> result = lineV3ShorteningService.checkAndPrepareToShortReferencingLines(lineVersion, editedVersion);

    // Then
    assertThat(result).hasSize(1);
    assertShortening(result.getFirst(), "version 2", date(2008, 1, 2), date(2016, 1, 1), date(2008, 1, 2), date(2015, 1, 1));
  }

  @Test
  void shouldReturnAllowedReferencingLinesWhenLatestOfMultipleLineVersionsShortensValidTo() {
    // Given
    LineVersionV3 lineVersion1 = parent(1000L, date(1999, 1, 1), date(2010, 12, 31), "desc");
    LineVersionV3 lineVersion2 = parent(1001L, date(2011, 1, 1), date(2017, 12, 31), "desc2");
    LineVersionV3 editedVersion = parent(1001L, date(2011, 1, 1), date(2016, 1, 1), "desc2");
    LineVersionV3 referencingLine1 = referencingLine("12345", date(2001, 1, 1), date(2002, 12, 31), "oldestVersion");
    LineVersionV3 referencingLine2 = referencingLine("12345", date(2003, 1, 1), date(2016, 12, 31), "latestVersion");

    stubParentVersions(lineVersion1, lineVersion2);
    stubReferencingLines(referencingLine1, referencingLine2);
    stubReferencingLineVersions("12345", referencingLine1, referencingLine2);

    // When
    AffectedLineV3ReferencingLines result = lineV3ShorteningService.checkAffectedReferencingLines(lineVersion2, editedVersion);

    // Then
    assertThat(result.allowedReferencingLines()).containsExactly("12345");
    assertThat(result.notAllowedReferencingLines()).isEmpty();
  }

  @Test
  void shouldReturnAllowedReferencingLinesWhenOldestOfMultipleLineVersionsShortensValidFrom() {
    // Given
    LineVersionV3 lineVersion1 = parent(1000L, date(1999, 1, 1), date(2010, 12, 31), "desc");
    LineVersionV3 editedVersion = parent(1000L, date(2003, 12, 31), date(2010, 12, 31), "desc");
    LineVersionV3 lineVersion2 = parent(1001L, date(2011, 1, 1), date(2017, 12, 31), "desc2");
    LineVersionV3 referencingLine1 = referencingLine("12345", date(2001, 1, 1), date(2004, 12, 31), "oldestVersion");
    LineVersionV3 referencingLine2 = referencingLine("12345", date(2005, 1, 1), date(2016, 12, 31), "latestVersion");

    stubParentVersions(lineVersion1, lineVersion2);
    stubReferencingLines(referencingLine1, referencingLine2);
    stubReferencingLineVersions("12345", referencingLine1, referencingLine2);

    // When
    AffectedLineV3ReferencingLines result = lineV3ShorteningService.checkAffectedReferencingLines(lineVersion1, editedVersion);

    // Then
    assertThat(result.allowedReferencingLines()).containsExactly("12345");
    assertThat(result.notAllowedReferencingLines()).isEmpty();
  }

  @Test
  void shouldReturnEmptyWhenValidityOfEditedMiddleVersionDoesNotAffectReferencingLines() {
    // Given
    LineVersionV3 lineVersion1 = parent(1000L, date(1999, 1, 1), date(2010, 12, 31), "desc");
    LineVersionV3 lineVersion2 = parent(1001L, date(2011, 1, 1), date(2017, 12, 31), "desc2");
    LineVersionV3 editedVersion = parent(1001L, date(2011, 1, 1), date(2016, 12, 31), "desc2");
    LineVersionV3 lineVersion3 = parent(1002L, date(2017, 1, 1), date(2027, 12, 31), "desc2");

    stubParentVersions(lineVersion1, lineVersion2, lineVersion3);
    stubReferencingLines(twoReferencingLinesWithTwoVersions());

    // When
    AffectedLineV3ReferencingLines result = lineV3ShorteningService.checkAffectedReferencingLines(lineVersion2, editedVersion);

    // Then
    assertThat(result.allowedReferencingLines()).isEmpty();
    assertThat(result.notAllowedReferencingLines()).isEmpty();
    assertThat(result.isEmpty()).isTrue();
  }

  @Test
  void shouldReturnEmptyWhenOldestLineVersionShortensValidTo() {
    // Given
    LineVersionV3 lineVersion1 = parent(1000L, date(1999, 1, 1), date(2010, 12, 31), "desc");
    LineVersionV3 editedVersion = parent(1000L, date(1999, 1, 1), date(2009, 12, 31), "desc");
    LineVersionV3 lineVersion2 = parent(1001L, date(2011, 1, 1), date(2017, 12, 31), "desc2");

    stubParentVersions(lineVersion1, lineVersion2);
    stubReferencingLines(twoReferencingLinesWithTwoVersions());

    // When
    AffectedLineV3ReferencingLines result = lineV3ShorteningService.checkAffectedReferencingLines(lineVersion1, editedVersion);

    // Then
    assertThat(result.allowedReferencingLines()).isEmpty();
    assertThat(result.notAllowedReferencingLines()).isEmpty();
  }

  @Test
  void shouldReturnEmptyWhenLatestLineVersionShortensValidFrom() {
    // Given
    LineVersionV3 lineVersion1 = parent(1000L, date(1999, 1, 1), date(2010, 12, 31), "desc");
    LineVersionV3 lineVersion2 = parent(1001L, date(2011, 1, 1), date(2017, 12, 31), "desc2");
    LineVersionV3 editedVersion = parent(1001L, date(2013, 1, 1), date(2017, 12, 31), "desc2");

    stubParentVersions(lineVersion1, lineVersion2);
    stubReferencingLines(twoReferencingLinesWithTwoVersions());

    // When
    AffectedLineV3ReferencingLines result = lineV3ShorteningService.checkAffectedReferencingLines(lineVersion2, editedVersion);

    // Then
    assertThat(result.allowedReferencingLines()).isEmpty();
    assertThat(result.notAllowedReferencingLines()).isEmpty();
  }

  @Test
  void shouldPrepareAllReferencingLinesToShortWhenValidToIsShortened() {
    // Given
    LineVersionV3 lineVersion = parent(1000L, date(1999, 1, 1), date(2015, 12, 31), "desc");
    LineVersionV3 editedVersion = parent(1000L, date(1999, 1, 1), date(2010, 12, 31), "desc");
    LineVersionV3[] referencingLines = twoReferencingLinesWithTwoVersions();

    stubParentVersions(lineVersion);
    stubReferencingLines(referencingLines);
    stubReferencingLineVersions("12345", referencingLines[0], referencingLines[1]);
    stubReferencingLineVersions("4321", referencingLines[2], referencingLines[3]);

    // When
    List<LineV3ReferencingLineShortening> result = lineV3ShorteningService.checkAndPrepareToShortReferencingLines(lineVersion, editedVersion);

    // Then
    assertThat(result).hasSize(2);
    assertShortening(result.get(0), "latestVersion", date(2005, 1, 1), date(2016, 12, 31), date(2005, 1, 1),
        date(2010, 12, 31));
    assertThat(result.get(0).currentVersion().getSlnid()).isEqualTo("12345");
    assertShortening(result.get(1), "latestVersion", date(2007, 1, 1), date(2019, 12, 31), date(2007, 1, 1),
        date(2010, 12, 31));
    assertThat(result.get(1).currentVersion().getSlnid()).isEqualTo("4321");
  }

  @Test
  void shouldPrepareOnlyAllowedReferencingLineToShortWhenValidToIsShortened() {
    // Given
    LineVersionV3 lineVersion = parent(1000L, date(1999, 1, 1), date(2015, 12, 31), "desc");
    LineVersionV3 editedVersion = parent(1000L, date(1999, 1, 1), date(2010, 12, 31), "desc");
    LineVersionV3 referencingLine1 = referencingLine("12345", date(2001, 1, 1), date(2011, 12, 31), "oldestVersion");
    LineVersionV3 referencingLine2 = referencingLine("12345", date(2012, 1, 1), date(2016, 12, 31), "latestVersion");
    LineVersionV3 referencingLine3 = referencingLine("4321", date(2002, 1, 1), date(2006, 12, 31), "oldestVersion");
    LineVersionV3 referencingLine4 = referencingLine("4321", date(2007, 1, 1), date(2019, 12, 31), "latestVersion");

    stubParentVersions(lineVersion);
    stubReferencingLines(referencingLine1, referencingLine2, referencingLine3, referencingLine4);
    stubReferencingLineVersions("12345", referencingLine1, referencingLine2);
    stubReferencingLineVersions("4321", referencingLine3, referencingLine4);

    // When
    List<LineV3ReferencingLineShortening> result = lineV3ShorteningService.checkAndPrepareToShortReferencingLines(lineVersion, editedVersion);

    // Then
    assertThat(result).hasSize(1);
    assertThat(result.getFirst().editedVersion().getSlnid()).isEqualTo("4321");
    assertShortening(result.getFirst(), "latestVersion", date(2007, 1, 1), date(2019, 12, 31), date(2007, 1, 1),
        date(2010, 12, 31));
  }

  @Test
  void shouldPrepareOldestReferencingLineVersionsToShortWhenOnlyValidFromIsShortened() {
    // Given
    LineVersionV3 lineVersion = parent(1000L, date(1999, 1, 1), date(2015, 12, 31), "desc");
    LineVersionV3 editedVersion = parent(1000L, date(2005, 1, 1), date(2015, 12, 31), "desc");
    LineVersionV3 referencingLine1 = referencingLine("12345", date(2001, 1, 1), date(2011, 12, 31), "oldestVersion");
    LineVersionV3 referencingLine2 = referencingLine("12345", date(2012, 1, 1), date(2016, 12, 31), "latestVersion");
    LineVersionV3 referencingLine3 = referencingLine("4321", date(2002, 1, 1), date(2006, 12, 31), "oldestVersion");
    LineVersionV3 referencingLine4 = referencingLine("4321", date(2007, 1, 1), date(2019, 12, 31), "latestVersion");

    stubParentVersions(lineVersion);
    stubReferencingLines(referencingLine1, referencingLine2, referencingLine3, referencingLine4);
    stubReferencingLineVersions("12345", referencingLine1, referencingLine2);
    stubReferencingLineVersions("4321", referencingLine3, referencingLine4);

    // When
    List<LineV3ReferencingLineShortening> result = lineV3ShorteningService.checkAndPrepareToShortReferencingLines(lineVersion, editedVersion);

    // Then
    assertThat(result).hasSize(2);
    assertShortening(result.get(0), "oldestVersion", date(2001, 1, 1), date(2011, 12, 31), date(2005, 1, 1),
        date(2011, 12, 31));
    assertShortening(result.get(1), "oldestVersion", date(2002, 1, 1), date(2006, 12, 31), date(2005, 1, 1),
        date(2006, 12, 31));
  }

  @Test
  void shouldPrepareNothingWhenNotOnlyValidityHasChanged() {
    // Given
    LineVersionV3 lineVersion = parent(1000L, date(1999, 1, 1), date(2015, 12, 31), "desc");
    LineVersionV3 editedVersion = parent(1000L, date(2005, 1, 1), date(2015, 12, 31), "desc 2");
    LineVersionV3 referencingLine1 = referencingLine("12345", date(2001, 1, 1), date(2011, 12, 31), "oldestVersion");
    LineVersionV3 referencingLine2 = referencingLine("12345", date(2012, 1, 1), date(2016, 12, 31), "latestVersion");

    stubParentVersions(lineVersion);
    stubReferencingLines(referencingLine1, referencingLine2);
    stubReferencingLineVersions("12345", referencingLine1, referencingLine2);

    // When
    List<LineV3ReferencingLineShortening> result = lineV3ShorteningService.checkAndPrepareToShortReferencingLines(lineVersion, editedVersion);

    // Then
    assertThat(result).isEmpty();
  }

  @Test
  void shouldPrepareOldestAndLatestReferencingLineVersionWhenBothValiditiesAreShortened() {
    // Given
    LineVersionV3 lineVersion = parent(1000L, date(1999, 1, 1), date(2017, 1, 1), "desc");
    LineVersionV3 editedVersion = parent(null, date(2003, 1, 1), date(2015, 1, 1), "desc");
    LineVersionV3 referencingLine1 = referencingLine("1234", date(1999, 1, 1), date(2008, 1, 1), "version 1");
    LineVersionV3 referencingLine2 = referencingLine("1234", date(2008, 1, 2), date(2017, 1, 1), "version 2");

    stubParentVersions(lineVersion);
    stubReferencingLines(referencingLine1, referencingLine2);
    stubReferencingLineVersions("1234", referencingLine1, referencingLine2);

    // When
    List<LineV3ReferencingLineShortening> result = lineV3ShorteningService.checkAndPrepareToShortReferencingLines(lineVersion, editedVersion);

    // Then
    assertThat(result).hasSize(2);
    assertShortening(result.get(0), "version 1", date(1999, 1, 1), date(2008, 1, 1), date(2003, 1, 1), date(2008, 1, 1));
    assertShortening(result.get(1), "version 2", date(2008, 1, 2), date(2017, 1, 1), date(2008, 1, 2), date(2015, 1, 1));
  }

  @Test
  void shouldPrepareSingleReferencingLineVersionWhenBothValiditiesAreShortened() {
    // Given
    LineVersionV3 lineVersion = parent(1000L, date(1999, 1, 1), date(2017, 1, 1), "desc");
    LineVersionV3 editedVersion = parent(null, date(2003, 1, 1), date(2015, 1, 1), "desc");
    LineVersionV3 referencingLine = referencingLine("1234", date(1999, 1, 1), date(2017, 1, 1), "version 1");

    stubParentVersions(lineVersion);
    stubReferencingLines(referencingLine);
    stubReferencingLineVersions("1234", referencingLine);

    // When
    List<LineV3ReferencingLineShortening> result = lineV3ShorteningService.checkAndPrepareToShortReferencingLines(lineVersion, editedVersion);

    // Then
    assertThat(result).hasSize(1);
    assertShortening(result.getFirst(), "version 1", date(1999, 1, 1), date(2017, 1, 1), date(2003, 1, 1), date(2015, 1, 1));
  }

  @Test
  void shouldNotAffectReferencingLineOfDifferentParent() {
    // Given
    LineVersionV3 lineVersion = parent(1000L, date(1999, 1, 1), date(2015, 12, 31), "desc");
    LineVersionV3 editedVersion = parent(1000L, date(1999, 1, 1), date(2010, 12, 31), "desc");
    LineVersionV3 ownReferencingLine = referencingLine("12345", date(2001, 1, 1), date(2016, 12, 31), "own");
    LineVersionV3 foreignReferencingLine = referencingLine("9999", date(2001, 1, 1), date(2016, 12, 31), "foreign");
    foreignReferencingLine.setReferencedLineSlnid("otherline");

    stubParentVersions(lineVersion);
    stubReferencingLines(ownReferencingLine);
    when(lineVersionV3ReadService.findAllByReferencedLineSlnid("otherline")).thenReturn(new ArrayList<>(List.of(foreignReferencingLine)));
    stubReferencingLineVersions("12345", ownReferencingLine);
    stubReferencingLineVersions("9999", foreignReferencingLine);

    // When
    AffectedLineV3ReferencingLines affected = lineV3ShorteningService.checkAffectedReferencingLines(lineVersion, editedVersion);
    List<LineV3ReferencingLineShortening> result = lineV3ShorteningService.checkAndPrepareToShortReferencingLines(lineVersion, editedVersion);

    // Then
    assertThat(affected.allowedReferencingLines()).containsExactly("12345");
    assertThat(result).extracting(shortening -> shortening.editedVersion().getSlnid()).containsExactly("12345");
  }

  @Test
  void shouldNotTouchRepositoryEntitiesWhenPreparingShortening() {
    // Given
    LineVersionV3 lineVersion = parent(1000L, date(1999, 1, 1), date(2017, 1, 1), "desc");
    LineVersionV3 editedVersion = parent(null, date(1999, 1, 1), date(2015, 1, 1), "desc");
    LineVersionV3 referencingLine = referencingLine("1234", date(1999, 1, 1), date(2017, 1, 1), "version 1");

    stubParentVersions(lineVersion);
    stubReferencingLines(referencingLine);
    stubReferencingLineVersions("1234", referencingLine);

    // When
    List<LineV3ReferencingLineShortening> result = lineV3ShorteningService.checkAndPrepareToShortReferencingLines(lineVersion, editedVersion);

    // Then
    assertThat(result.getFirst().currentVersion()).isNotSameAs(referencingLine);
    assertThat(result.getFirst().editedVersion()).isNotSameAs(referencingLine);
    assertThat(referencingLine.getValidTo()).isEqualTo(date(2017, 1, 1));
    assertThat(result.getFirst().editedVersion().getReferencedLineSlnid()).isEqualTo(PARENT);
    assertThat(result.getFirst().editedVersion().getId()).isEqualTo(referencingLine.getId());
    assertThat(result.getFirst().editedVersion().getVersion()).isEqualTo(referencingLine.getVersion());
    assertThat(result.getFirst().editedVersion().getMeansOfTransport()).containsExactly(LineMeanOfTransport.BUS);
  }

  @Test
  void shouldDetectShorteningOfValidFrom() {
    // Given
    LineVersionV3 current = parent(1000L, date(2000, 1, 1), date(2010, 12, 31), "desc");
    LineVersionV3 edited = parent(1000L, date(2001, 1, 1), date(2010, 12, 31), "desc");

    // When
    boolean result = lineV3ShorteningService.isShortening(current, edited);

    // Then
    assertThat(result).isTrue();
  }

  @Test
  void shouldNotDetectShorteningWhenValidityIsExtended() {
    // Given
    LineVersionV3 current = parent(1000L, date(2000, 1, 1), date(2010, 12, 31), "desc");
    LineVersionV3 edited = parent(1000L, date(1999, 1, 1), date(2011, 12, 31), "desc");

    // When
    boolean result = lineV3ShorteningService.isShortening(current, edited);

    // Then
    assertThat(result).isFalse();
  }

  @Test
  void shouldDetectOnlyValidityChanged() {
    // Given
    LineVersionV3 current = parent(1000L, date(2000, 1, 1), date(2010, 12, 31), "desc");
    LineVersionV3 edited = parent(1000L, date(2000, 1, 1), date(2009, 12, 31), "desc");

    // When
    boolean result = lineV3ShorteningService.isOnlyValidityChanged(current, edited);

    // Then
    assertThat(result).isTrue();
  }

  @Test
  void shouldNotDetectOnlyValidityChangedWhenValidityIsUnchanged() {
    // Given
    LineVersionV3 current = parent(1000L, date(2000, 1, 1), date(2010, 12, 31), "desc");
    LineVersionV3 edited = parent(1000L, date(2000, 1, 1), date(2010, 12, 31), "desc");

    // When
    boolean result = lineV3ShorteningService.isOnlyValidityChanged(current, edited);

    // Then
    assertThat(result).isFalse();
  }

  @Test
  void shouldNotDetectOnlyValidityChangedWhenV3FieldChanged() {
    // Given
    LineVersionV3 current = parent(1000L, date(2000, 1, 1), date(2010, 12, 31), "desc");
    LineVersionV3 edited = parent(1000L, date(2000, 1, 1), date(2009, 12, 31), "desc");
    edited.setFinancing(Financing.WBV);

    // When
    boolean result = lineV3ShorteningService.isOnlyValidityChanged(current, edited);

    // Then
    assertThat(result).isFalse();
  }

  @Test
  void shouldNotDetectOnlyValidityChangedWhenFotCommentChanged() {
    // Given
    LineVersionV3 current = parent(1000L, date(2000, 1, 1), date(2010, 12, 31), "desc");
    LineVersionV3 edited = parent(1000L, date(2000, 1, 1), date(2009, 12, 31), "desc");
    edited.setFotComment("BAV comment");

    // When
    boolean result = lineV3ShorteningService.isOnlyValidityChanged(current, edited);

    // Then
    assertThat(result).isFalse();
  }

  @Test
  void shouldNotDetectOnlyValidityChangedWhenMeansOfTransportChanged() {
    // Given
    LineVersionV3 current = parent(1000L, date(2000, 1, 1), date(2010, 12, 31), "desc");
    LineVersionV3 edited = parent(1000L, date(2000, 1, 1), date(2009, 12, 31), "desc");
    edited.setMeansOfTransport(Set.of(LineMeanOfTransport.BUS));

    // When
    boolean result = lineV3ShorteningService.isOnlyValidityChanged(current, edited);

    // Then
    assertThat(result).isFalse();
  }

  @Test
  void shouldTreatNullAndEmptyMeansOfTransportAsEqual() {
    // Given
    LineVersionV3 current = parent(1000L, date(2000, 1, 1), date(2010, 12, 31), "desc");
    current.setMeansOfTransport(new HashSet<>());
    LineVersionV3 edited = parent(1000L, date(2000, 1, 1), date(2009, 12, 31), "desc");
    edited.setMeansOfTransport(null);

    // When
    boolean result = lineV3ShorteningService.isOnlyValidityChanged(current, edited);

    // Then
    assertThat(result).isTrue();
  }

  @Test
  void shouldNotDetectBusinessChangeWhenAllFieldsAreIdentical() {
    // Given
    LineVersionV3 current = allBusinessFieldsSet().build();
    LineVersionV3 edited = allBusinessFieldsSet().build();

    // When
    boolean result = LineV3ShorteningService.areNonValidityFieldsEqual(current, edited);

    // Then
    assertThat(result).isTrue();
  }

  @Test
  void shouldDetectBusinessChangeWhenOneFieldDiffers() {
    // Given
    LineVersionV3 current = allBusinessFieldsSet().build();
    LineVersionV3 edited = allBusinessFieldsSet().longName("otherLongName").build();

    // When
    boolean result = LineV3ShorteningService.areNonValidityFieldsEqual(current, edited);

    // Then
    assertThat(result).isFalse();
  }

  private static LineVersionV3Builder<?, ?> allBusinessFieldsSet() {
    return LineVersionV3.builder()
        .id(1000L)
        .slnid(PARENT)
        .referencedLineSlnid("parentSlnid")
        .lineCategory(LineCategory.ORDERLY)
        .transportRight(TransportRight.RIGHT_FREE_LINE)
        .number("number")
        .swissLineNumber("swissLineNumber")
        .offerCategory(OfferCategory.IC)
        .longName("longName")
        .description("description")
        .linienId("linienId")
        .comment("comment")
        .businessOrganisation("businessOrganisation")
        .financing(Financing.RPV)
        .cablewayInstallationNumber("cablewayInstallationNumber")
        .cablewayInstallationType("cablewayInstallationType")
        .cablewayInstallationName("cablewayInstallationName")
        .meansOfTransport(Set.of(LineMeanOfTransport.BUS))
        .validFrom(date(2000, 1, 1))
        .validTo(date(2010, 12, 31));
  }

  private static void assertShortening(LineV3ReferencingLineShortening shortening, String description, LocalDate currentFrom,
      LocalDate currentTo, LocalDate editedFrom, LocalDate editedTo) {
    assertThat(shortening.currentVersion().getDescription()).isEqualTo(description);
    assertThat(shortening.currentVersion().getValidFrom()).isEqualTo(currentFrom);
    assertThat(shortening.currentVersion().getValidTo()).isEqualTo(currentTo);
    assertThat(shortening.editedVersion().getDescription()).isEqualTo(description);
    assertThat(shortening.editedVersion().getValidFrom()).isEqualTo(editedFrom);
    assertThat(shortening.editedVersion().getValidTo()).isEqualTo(editedTo);
  }

  private LineVersionV3[] twoReferencingLinesWithTwoVersions() {
    return new LineVersionV3[]{
        referencingLine("12345", date(2001, 1, 1), date(2004, 12, 31), "oldestVersion"),
        referencingLine("12345", date(2005, 1, 1), date(2016, 12, 31), "latestVersion"),
        referencingLine("4321", date(2002, 1, 1), date(2006, 12, 31), "oldestVersion"),
        referencingLine("4321", date(2007, 1, 1), date(2019, 12, 31), "latestVersion")
    };
  }

  private void stubParentVersions(LineVersionV3... versions) {
    when(lineVersionV3ReadService.findAllBySlnidOrderByValidFrom(PARENT)).thenReturn(new ArrayList<>(List.of(versions)));
  }

  private void stubReferencingLines(LineVersionV3... versions) {
    when(lineVersionV3ReadService.findAllByReferencedLineSlnid(PARENT)).thenReturn(new ArrayList<>(List.of(versions)));
  }

  private void stubReferencingLineVersions(String slnid, LineVersionV3... versions) {
    when(lineVersionV3ReadService.findAllBySlnidOrderByValidFrom(slnid)).thenReturn(new ArrayList<>(List.of(versions)));
  }

  private static LineVersionV3 parent(Long id, LocalDate validFrom, LocalDate validTo, String description) {
    return LineVersionV3TestData.lineBuilder()
        .id(id)
        .slnid(PARENT)
        .validFrom(validFrom)
        .validTo(validTo)
        .description(description)
        .build();
  }

  private static LineVersionV3 referencingLine(String slnid, LocalDate validFrom, LocalDate validTo, String description) {
    return LineVersionV3TestData.referencingLineBuilder()
        .id((long) (slnid + description).hashCode())
        .version(3)
        .slnid(slnid)
        .referencedLineSlnid(PARENT)
        .meansOfTransport(new HashSet<>(Set.of(LineMeanOfTransport.BUS)))
        .validFrom(validFrom)
        .validTo(validTo)
        .description(description)
        .build();
  }

  private static LocalDate date(int year, int month, int day) {
    return LocalDate.of(year, month, day);
  }
}
