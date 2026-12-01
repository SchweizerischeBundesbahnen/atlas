package ch.sbb.exportservice.job.prm.ersad.netex;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatCode;

import ch.sbb.atlas.api.prm.enumeration.BoardingDeviceAttributeType;
import ch.sbb.atlas.api.prm.enumeration.BooleanOptionalAttributeType;
import ch.sbb.atlas.api.prm.enumeration.ReferencePointElementType;
import ch.sbb.atlas.api.prm.enumeration.StandardAttributeType;
import ch.sbb.exportservice.job.prm.ersad.model.ErsadAssistance;
import ch.sbb.exportservice.job.prm.ersad.model.ErsadParking;
import ch.sbb.exportservice.job.prm.ersad.model.ErsadPathLink;
import ch.sbb.exportservice.job.prm.ersad.model.ErsadQuay;
import ch.sbb.exportservice.job.prm.ersad.model.ErsadStation;
import ch.sbb.exportservice.job.prm.ersad.model.ErsadStationEquipment;
import ch.sbb.exportservice.job.prm.ersad.model.NetexTriState;
import java.io.InputStream;
import java.io.StringWriter;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.ArrayList;
import java.util.List;
import java.util.Set;
import java.util.HashSet;
import javax.xml.parsers.DocumentBuilder;
import javax.xml.parsers.DocumentBuilderFactory;
import javax.xml.transform.OutputKeys;
import javax.xml.transform.Transformer;
import javax.xml.transform.TransformerFactory;
import javax.xml.transform.dom.DOMSource;
import javax.xml.transform.stream.StreamResult;
import javax.xml.transform.stream.StreamSource;
import org.entur.netex2.validation.NeTExValidator;
import org.entur.netex2.validation.NeTExValidator.NetexVersion;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;
import org.w3c.dom.Document;
import org.w3c.dom.Element;
import org.w3c.dom.Node;
import org.w3c.dom.NodeList;

class ErsadNetexFileWriterTest {

  @TempDir
  private Path tempDir;

  @Test
  void shouldMatchTavannesGoldenFile() throws Exception {
    // Given
    List<ErsadStation> stations = List.of(ErsadGoldenFixtures.tavannes());

    // When
    Path file = write(stations);

    // Then
    assertThat(normalize(parse(file))).isEqualTo(normalize(parseResource("/ersad/tavannes-8500100.xml")));
  }

  @Test
  void shouldMatchThreeStationGoldenFile() throws Exception {
    // Given
    List<ErsadStation> stations = ErsadGoldenFixtures.burgdorfYverdonBellinzona();

    // When
    Path file = write(stations);

    // Then
    assertThat(normalize(parse(file)))
        .isEqualTo(normalize(parseResource("/ersad/burgdorf-yverdon-bellinzona.xml")));
  }

  @Test
  void shouldProduceWellFormedXml() throws Exception {
    // Given
    List<ErsadStation> stations = new ArrayList<>(ErsadGoldenFixtures.burgdorfYverdonBellinzona());
    stations.add(ErsadGoldenFixtures.tavannes());

    // When
    Path file = write(stations);

    // Then
    assertThatCode(() -> parse(file)).doesNotThrowAnyException();
    Document document = parse(file);
    assertThat(document.getDocumentElement().getLocalName()).isEqualTo("PublicationDelivery");
    assertThat(document.getDocumentElement().getNamespaceURI()).isEqualTo("http://www.netex.org.uk/netex");
    assertThat(document.getElementsByTagNameNS("*", "StopPlace").getLength()).isEqualTo(4);
    assertThat(Files.readString(file, StandardCharsets.UTF_8)).startsWith("<?xml version=\"1.0\" encoding=\"UTF-8\"?>");
  }

  @Test
  void shouldBeValidAgainstNetexXsd() throws Exception {
    // Given
    List<ErsadStation> stations = new ArrayList<>(ErsadGoldenFixtures.burgdorfYverdonBellinzona());
    stations.add(ErsadGoldenFixtures.tavannes());

    // When
    Path file = write(stations);

    // Then
    NeTExValidator validator = NeTExValidator.getNeTExValidator(NetexVersion.v2_0);
    assertThatCode(() -> validator.validate(new StreamSource(file.toFile()))).doesNotThrowAnyException();
  }

  @Test
  void shouldProduceWellFormedXmlWhenNoStations() throws Exception {
    // Given
    List<ErsadStation> stations = List.of();

    // When
    Path file = write(stations);

    // Then
    Document document = parse(file);
    assertThat(document.getElementsByTagNameNS("*", "SiteFrame").getLength()).isEqualTo(1);
    assertThat(document.getElementsByTagNameNS("*", "stopPlaces").getLength()).isZero();
  }

  @Test
  void shouldOmitElementWhenValueToBeCompleted() throws Exception {
    // Given
    ErsadStation tavannes = ErsadGoldenFixtures.tavannes();
    ErsadStation station = withEquipment(tavannes, new ErsadStationEquipment(
        StandardAttributeType.TO_BE_COMPLETED, StandardAttributeType.TO_BE_COMPLETED,
        StandardAttributeType.NOT_APPLICABLE, BooleanOptionalAttributeType.TO_BE_COMPLETED,
        StandardAttributeType.TO_BE_COMPLETED, StandardAttributeType.TO_BE_COMPLETED));

    // When
    String xml = Files.readString(write(List.of(station)), StandardCharsets.UTF_8);

    // Then
    assertThat(xml)
        .doesNotContain("<TicketMachines>")
        .doesNotContain("TO_BE_COMPLETED")
        .doesNotContain("NOT_APPLICABLE")
        .doesNotContainPattern("<(\\w+)(\\s[^>]*)?></\\1>")
        .doesNotContainPattern("<(\\w+)(\\s[^>]*)?>\\s*</\\1>");
    assertThat(stationAccessibilityAssessment(flat(xml)))
        .doesNotContain("<AudibleSignalsAvailable>")
        .doesNotContain("<VisualSignsAvailable>");
  }

  @Test
  void shouldWriteStationLevelTicketMachinesFromStopPointWithoutTicketCounter() throws Exception {
    // Given
    ErsadStation tavannes = ErsadGoldenFixtures.tavannes();
    ErsadStation station = withEquipment(tavannes, new ErsadStationEquipment(
        StandardAttributeType.TO_BE_COMPLETED, StandardAttributeType.TO_BE_COMPLETED,
        StandardAttributeType.TO_BE_COMPLETED, BooleanOptionalAttributeType.YES,
        StandardAttributeType.TO_BE_COMPLETED, StandardAttributeType.TO_BE_COMPLETED));
    ErsadStation withoutContactPoints = new ErsadStation(station.sloid(), station.number(), station.name(),
        station.longitude(), station.latitude(), station.address(), station.url(), station.meansOfTransport(),
        station.accessibleStation(), station.assistance(), station.equipment(), station.quays(), List.of(),
        List.of(), station.parkings(), station.pathLinks(), station.version());

    // When
    String xml = Files.readString(write(List.of(withoutContactPoints)), StandardCharsets.UTF_8)
        .replaceAll(">\\s+<", "><");

    // Then
    assertThat(xml).contains("<TicketingEquipment id=\"" + station.sloid() + ":ticketing\" version=\""
        + station.version() + "\"><TicketMachines>true</TicketMachines></TicketingEquipment>");
  }

  @Test
  void shouldAggregateStationAccessibilityAssessmentOverQuaysAndRelations() throws Exception {
    // Given
    ErsadStation station = ErsadGoldenFixtures.tavannes();

    // When
    String xml = flat(Files.readString(write(List.of(station)), StandardCharsets.UTF_8));

    // Then
    assertThat(xml).contains("<AccessibilityAssessment id=\"ch:1:sloid:100:aa\" version=\"1\">"
        + "<MobilityImpairedAccess>partial</MobilityImpairedAccess><limitations><AccessibilityLimitation>"
        + "<WheelchairAccess>partial</WheelchairAccess>"
        + "<StepFreeAccess>partial</StepFreeAccess>"
        + "<LevelAccessIntoVehicle>partial</LevelAccessIntoVehicle>"
        + "<AudibleSignalsAvailable>true</AudibleSignalsAvailable>"
        + "<VisualSignsAvailable>true</VisualSignsAvailable>"
        + "<TactileGuidanceAvailable>partial</TactileGuidanceAvailable>"
        + "</AccessibilityLimitation></limitations></AccessibilityAssessment>");
  }

  @Test
  void shouldTakeStationWheelchairAccessFromAllQuaysByDr2() throws Exception {
    // Given
    ErsadStation tavannes = ErsadGoldenFixtures.tavannes();
    List<ErsadQuay> quays = tavannes.quays().stream()
        .map(quay -> withWheelchairAccess(quay, NetexTriState.TRUE))
        .toList();
    ErsadStation station = withQuays(tavannes, quays);

    // When
    String xml = flat(Files.readString(write(List.of(station)), StandardCharsets.UTF_8));

    // Then
    assertThat(stationAccessibilityAssessment(xml)).contains("<WheelchairAccess>true</WheelchairAccess>");
  }

  @Test
  void shouldWriteQuayAccessibilityAssessmentForEveryQuay() throws Exception {
    // Given
    ErsadStation station = ErsadGoldenFixtures.tavannes();

    // When
    String xml = flat(Files.readString(write(List.of(station)), StandardCharsets.UTF_8));

    // Then
    assertThat(xml)
        .contains("<Quay id=\"ch:1:sloid:100:0:3\" version=\"1\">"
            + "<AccessibilityAssessment id=\"ch:1:sloid:100:0:3:aa\" version=\"1\">"
            + "<MobilityImpairedAccess>true</MobilityImpairedAccess><limitations><AccessibilityLimitation>"
            + "<WheelchairAccess>true</WheelchairAccess>"
            + "<StepFreeAccess>true</StepFreeAccess>"
            + "<LevelAccessIntoVehicle>false</LevelAccessIntoVehicle>"
            + "<AudibleSignalsAvailable>true</AudibleSignalsAvailable>"
            + "<VisualSignsAvailable>true</VisualSignsAvailable>"
            + "<TactileGuidanceAvailable>true</TactileGuidanceAvailable>"
            + "</AccessibilityLimitation></limitations>"
            + "<Comment>Rampe beim Zugpersonal verlangen</Comment></AccessibilityAssessment>")
        .contains("<Quay id=\"ch:1:sloid:100:0:2\" version=\"1\">"
            + "<AccessibilityAssessment id=\"ch:1:sloid:100:0:2:aa\" version=\"1\">"
            + "<MobilityImpairedAccess>false</MobilityImpairedAccess><limitations><AccessibilityLimitation>"
            + "<WheelchairAccess>false</WheelchairAccess>"
            + "<StepFreeAccess>false</StepFreeAccess>"
            + "<AudibleSignalsAvailable>false</AudibleSignalsAvailable>"
            + "<VisualSignsAvailable>false</VisualSignsAvailable>"
            + "<TactileGuidanceAvailable>false</TactileGuidanceAvailable>"
            + "</AccessibilityLimitation></limitations></AccessibilityAssessment>")
        .contains("<AccessibilityAssessment id=\"ch:1:sloid:100:0:636655:aa\" version=\"1\">"
            + "<MobilityImpairedAccess>partial</MobilityImpairedAccess><limitations><AccessibilityLimitation>"
            + "<WheelchairAccess>unknown</WheelchairAccess>"
            + "<StepFreeAccess>true</StepFreeAccess>"
            + "<AudibleSignalsAvailable>false</AudibleSignalsAvailable>"
            + "<TactileGuidanceAvailable>false</TactileGuidanceAvailable>"
            + "</AccessibilityLimitation></limitations></AccessibilityAssessment>");
  }

  @Test
  void shouldWriteStationSiteFacilitySetBetweenAccessibilityAssessmentAndEntrances() throws Exception {
    // Given
    ErsadStation station = ErsadGoldenFixtures.tavannes();

    // When
    String xml = flat(Files.readString(write(List.of(station)), StandardCharsets.UTF_8));

    // Then
    assertThat(xml).contains("</AccessibilityAssessment><facilities>"
        + "<SiteFacilitySet id=\"ch:1:sloid:100:facilities\" version=\"1\">"
        + "<AccessibilityInfoFacilityList>visualDisplays audioInformation</AccessibilityInfoFacilityList>"
        + "<AssistanceFacilityList>boardingAssistance personalAssistance wheelchairAssistance</AssistanceFacilityList>"
        + "<MobilityFacilityList>suitableForWheelchairs boardingAssistance</MobilityFacilityList>"
        + "<SanitaryFacilityList>toilet wheelchairAccessToilet</SanitaryFacilityList>"
        + "<TicketingFacilityList>ticketMachines ticketOffice</TicketingFacilityList>"
        + "<ParkingFacilityList>carPark</ParkingFacilityList>"
        + "</SiteFacilitySet></facilities><entrances>");
  }

  @Test
  void shouldListStepFreeAndTactileOnStationOnlyWhenAllQuaysQualify() throws Exception {
    // Given
    ErsadStation tavannes = ErsadGoldenFixtures.tavannes();
    ErsadQuay quay = tavannes.quays().get(2);
    ErsadStation station = withQuays(tavannes, List.of(quay));

    // When
    String xml = flat(Files.readString(write(List.of(station)), StandardCharsets.UTF_8));

    // Then
    assertThat(xml).contains("<MobilityFacilityList>suitableForWheelchairs boardingAssistance stepFreeAccess "
        + "tactilePlatformEdges</MobilityFacilityList>");
  }

  @Test
  void shouldWriteQuaySiteFacilitySetOnlyWhenNotEmpty() throws Exception {
    // Given
    ErsadStation station = ErsadGoldenFixtures.tavannes();

    // When
    String xml = flat(Files.readString(write(List.of(station)), StandardCharsets.UTF_8));

    // Then
    assertThat(xml)
        .contains("</AccessibilityAssessment><facilities>"
            + "<SiteFacilitySet id=\"ch:1:sloid:100:0:3:facilities\" version=\"1\">"
            + "<MobilityFacilityList>tactilePlatformEdges</MobilityFacilityList></SiteFacilitySet></facilities>"
            + "<PublicCode>3</PublicCode>")
        .contains("<SiteFacilitySet id=\"ch:1:sloid:100:0:782050:facilities\" version=\"1\">"
            + "<MobilityFacilityList>stepFreeAccess tactilePlatformEdges</MobilityFacilityList>")
        .doesNotContain("ch:1:sloid:100:0:2:facilities")
        .doesNotContain("ch:1:sloid:100:0:636655:facilities");
  }

  @Test
  void shouldWriteTicketMachineAndTicketCounterAccessibility() throws Exception {
    // Given
    ErsadStation station = ErsadGoldenFixtures.tavannes();

    // When
    String xml = flat(Files.readString(write(List.of(station)), StandardCharsets.UTF_8));

    // Then
    assertThat(xml)
        .contains("<TicketingEquipment id=\"ch:1:sloid:100:ticketing\" version=\"1\">"
            + "<TicketMachines>true</TicketMachines>"
            + "<LowCounterAccess>true</LowCounterAccess>"
            + "<TactileInterfaceAvailable>false</TactileInterfaceAvailable>"
            + "<AudioInterfaceAvailable>false</AudioInterfaceAvailable>"
            + "<WheelchairSuitable>true</WheelchairSuitable></TicketingEquipment>")
        .contains("<TicketingEquipment id=\"ch:1:sloid:100:1234\" version=\"1\">"
            + "<TicketOffice>true</TicketOffice>"
            + "<TicketCounter>true</TicketCounter>"
            + "<LowCounterAccess>true</LowCounterAccess>"
            + "<InductionLoops>true</InductionLoops>"
            + "<WheelchairSuitable>true</WheelchairSuitable></TicketingEquipment>");
  }

  @Test
  void shouldWriteAccessVehicleEquipmentOnStopPlaceBeforeSanitaryEquipment() throws Exception {
    // Given
    ErsadStation tavannes = ErsadGoldenFixtures.tavannes();
    ErsadStation station = withQuays(tavannes, tavannes.quays().stream()
        .map(quay -> withWheelchairAccess(quay, NetexTriState.TRUE))
        .toList());

    // When
    String xml = flat(Files.readString(write(List.of(station)), StandardCharsets.UTF_8));

    // Then
    assertThat(xml)
        .contains("</TicketingEquipment>"
            + "<AccessVehicleEquipment id=\"ch:1:sloid:100:0:3:access\" version=\"1\"><Ramp>true</Ramp>"
            + "</AccessVehicleEquipment>"
            + "<AccessVehicleEquipment id=\"ch:1:sloid:100:0:782050:access\" version=\"1\"><Hoist>false</Hoist>"
            + "<Ramp>false</Ramp></AccessVehicleEquipment><SanitaryEquipment ")
        .doesNotContainPattern("<Quay [^>]*>(?:(?!</Quay>).)*<placeEquipments>");
  }

  @Test
  void shouldNotWriteRampOrHoistTrueWhenAQuayIsNotWheelchairAccessible() throws Exception {
    // Given quay :0:2 is not wheelchair accessible and quay :0:3 has a ramp
    ErsadStation tavannes = ErsadGoldenFixtures.tavannes();
    ErsadQuay liftQuay = new ErsadQuay("ch:1:sloid:100:0:9", "9", BoardingDeviceAttributeType.LIFTS, null,
        BooleanOptionalAttributeType.NO, null, null, null, NetexTriState.TRUE, null, null, "1");
    List<ErsadQuay> quays = new ArrayList<>(tavannes.quays());
    quays.add(liftQuay);
    ErsadStation station = withQuays(tavannes, quays);

    // When
    String xml = flat(Files.readString(write(List.of(station)), StandardCharsets.UTF_8));

    // Then
    assertThat(xml)
        .doesNotContain("<Ramp>true</Ramp>")
        .doesNotContain("<Hoist>true</Hoist>")
        .doesNotContain("ch:1:sloid:100:0:3:access")
        .doesNotContain("ch:1:sloid:100:0:9:access")
        .contains("<AccessVehicleEquipment id=\"ch:1:sloid:100:0:782050:access\" version=\"1\"><Hoist>false</Hoist>"
            + "<Ramp>false</Ramp></AccessVehicleEquipment>");
  }

  @Test
  void shouldWriteAssistanceServiceAndAssistanceBookingService() throws Exception {
    // Given
    ErsadStation station = ErsadGoldenFixtures.tavannes();

    // When
    String xml = flat(Files.readString(write(List.of(station)), StandardCharsets.UTF_8));

    // Then
    assertThat(xml).contains("<localServices>"
        + "<AssistanceService id=\"ch:1:sloid:100:assistance\" version=\"1\">"
        + "<Note>Bitte 1 Stunde vor Abfahrt anmelden.</Note>"
        + "<AssistanceFacilityList>boardingAssistance personalAssistance wheelchairAssistance</AssistanceFacilityList>"
        + "<AssistanceAvailability>availableIfBooked</AssistanceAvailability></AssistanceService>"
        + "<AssistanceBookingService id=\"ch:1:sloid:100:assistancebooking\" version=\"1\">"
        + "<WheelchairBookingRequired>true</WheelchairBookingRequired><VehicleMode>rail</VehicleMode>"
        + "</AssistanceBookingService><TicketingService ");
  }

  @Test
  void shouldWriteAssistanceAvailabilityFromServiceWhenNotBookable() throws Exception {
    // Given
    ErsadStation tavannes = ErsadGoldenFixtures.tavannes();
    ErsadStation station = withAssistance(tavannes, new ErsadAssistance(StandardAttributeType.NO, null,
        StandardAttributeType.PARTIALLY, BooleanOptionalAttributeType.NO, null, null));

    // When
    String xml = flat(Files.readString(write(List.of(station)), StandardCharsets.UTF_8));

    // Then
    assertThat(xml).contains("<AssistanceService id=\"ch:1:sloid:100:assistance\" version=\"1\">"
        + "<AssistanceFacilityList>boardingAssistance personalAssistance wheelchairAssistance</AssistanceFacilityList>"
        + "<AssistanceAvailability>availableAtCertainTimes</AssistanceAvailability></AssistanceService>"
        + "<AssistanceBookingService id=\"ch:1:sloid:100:assistancebooking\" version=\"1\">"
        + "<WheelchairBookingRequired>false</WheelchairBookingRequired>")
        .doesNotContain("<AssistanceAvailability>none</AssistanceAvailability>");
  }

  @Test
  void shouldOmitAssistanceBookingServiceWhenAvailabilityUnknown() throws Exception {
    // Given
    ErsadStation tavannes = ErsadGoldenFixtures.tavannes();
    ErsadStation station = withAssistance(tavannes, new ErsadAssistance(StandardAttributeType.TO_BE_COMPLETED,
        null, StandardAttributeType.NO, null, null, null));

    // When
    String xml = flat(Files.readString(write(List.of(station)), StandardCharsets.UTF_8));

    // Then
    assertThat(xml).doesNotContain("<AssistanceService ").doesNotContain("<AssistanceBookingService ");
  }

  @Test
  void shouldWriteEveryEntranceWithAccessibilityAssessmentFromItsRelations() throws Exception {
    // Given
    ErsadStation station = ErsadGoldenFixtures.tavannes();

    // When
    String xml = flat(Files.readString(write(List.of(station)), StandardCharsets.UTF_8));

    // Then
    assertThat(xml).contains("<entrances>"
        + "<StopPlaceEntrance id=\"ch:1:sloid:100:ref:1\" version=\"1\"><Name>Haupteingang</Name>"
        + "<AccessibilityAssessment id=\"ch:1:sloid:100:ref:1:aa\" version=\"1\">"
        + "<MobilityImpairedAccess>true</MobilityImpairedAccess><limitations><AccessibilityLimitation>"
        + "<WheelchairAccess>true</WheelchairAccess><StepFreeAccess>true</StepFreeAccess>"
        + "<TactileGuidanceAvailable>true</TactileGuidanceAvailable>"
        + "</AccessibilityLimitation></limitations></AccessibilityAssessment></StopPlaceEntrance>"
        + "<StopPlaceEntrance id=\"ch:1:sloid:100:ref:2\" version=\"1\"><Name>Eingang Parkplatz</Name>"
        + "<AccessibilityAssessment id=\"ch:1:sloid:100:ref:2:aa\" version=\"1\">"
        + "<MobilityImpairedAccess>partial</MobilityImpairedAccess><limitations><AccessibilityLimitation>"
        + "<WheelchairAccess>partial</WheelchairAccess><StepFreeAccess>partial</StepFreeAccess>"
        + "<TactileGuidanceAvailable>false</TactileGuidanceAvailable>"
        + "</AccessibilityLimitation></limitations></AccessibilityAssessment>"
        + "<DroppedKerbOutside>true</DroppedKerbOutside><DropOffPointClose>true</DropOffPointClose>"
        + "</StopPlaceEntrance></entrances>");
  }

  @Test
  void shouldWriteEntranceWithoutAccessibilityAssessmentWhenItHasNoRelations() throws Exception {
    // Given
    ErsadStation station = withPathLinks(ErsadGoldenFixtures.tavannes(), List.of());

    // When
    String xml = flat(Files.readString(write(List.of(station)), StandardCharsets.UTF_8));

    // Then
    assertThat(xml).contains("<StopPlaceEntrance id=\"ch:1:sloid:100:ref:1\" version=\"1\">"
        + "<Name>Haupteingang</Name></StopPlaceEntrance>");
  }

  @Test
  void shouldResolveEveryRefAttributeToAnElementWithMatchingId() throws Exception {
    // Given
    ErsadStation station = ErsadGoldenFixtures.tavannes();

    // When
    Document document = parse(write(List.of(station)));

    // Then
    Set<String> ids = new HashSet<>();
    List<String> refs = new ArrayList<>();
    NodeList elements = document.getElementsByTagName("*");
    for (int i = 0; i < elements.getLength(); i++) {
      Element element = (Element) elements.item(i);
      if (element.hasAttribute("id")) {
        ids.add(element.getAttribute("id"));
      }
      if (element.hasAttribute("ref")) {
        refs.add(element.getAttribute("ref"));
      }
    }
    assertThat(refs).isNotEmpty();
    assertThat(ids).containsAll(refs);
  }

  @Test
  void shouldOmitWholeAccessibilityAssessmentWhenAllValuesMissing() throws Exception {
    // Given
    ErsadStation tavannes = ErsadGoldenFixtures.tavannes();
    ErsadStation station = new ErsadStation(tavannes.sloid(), tavannes.number(), tavannes.name(), null, null, null,
        null, List.of(), null, null, null, List.of(), List.of(), List.of(), List.of(), List.of(), "1");

    // When
    Document document = parse(write(List.of(station)));

    // Then
    assertThat(document.getElementsByTagNameNS("*", "AccessibilityAssessment").getLength()).isZero();
    assertThat(document.getElementsByTagNameNS("*", "Centroid").getLength()).isZero();
    assertThat(document.getElementsByTagNameNS("*", "PostalAddress").getLength()).isZero();
    assertThat(document.getElementsByTagNameNS("*", "localServices").getLength()).isZero();
    assertThat(document.getElementsByTagNameNS("*", "placeEquipments").getLength()).isZero();
    assertThat(document.getElementsByTagNameNS("*", "quays").getLength()).isZero();
    assertThat(document.getElementsByTagNameNS("*", "Name").item(0).getTextContent()).isEqualTo("Tavannes");
  }

  @Test
  void shouldNotWriteEmptyContainerWhenNoParkings() throws Exception {
    // Given
    List<ErsadStation> stations = ErsadGoldenFixtures.burgdorfYverdonBellinzona();

    // When
    String xml = Files.readString(write(stations), StandardCharsets.UTF_8);

    // Then
    assertThat(xml).doesNotContain("<parkings").doesNotContain("<pathLinks").contains("<stopPlaces>");
  }

  @Test
  void shouldWriteParkingAreaOnlyWhenPrmPlacesAvailableYes() throws Exception {
    // Given
    ErsadStation tavannes = ErsadGoldenFixtures.tavannes();
    ErsadStation station = withParkings(tavannes, List.of(
        new ErsadParking("ch:1:sloid:100:parking:1", "Mit PRM", BooleanOptionalAttributeType.YES,
            BooleanOptionalAttributeType.YES, "1"),
        new ErsadParking("ch:1:sloid:100:parking:2", "Ohne PRM", BooleanOptionalAttributeType.YES,
            BooleanOptionalAttributeType.NO, "1"),
        new ErsadParking("ch:1:sloid:100:parking:3", "Unbekannt", BooleanOptionalAttributeType.YES,
            BooleanOptionalAttributeType.TO_BE_COMPLETED, "1")));

    // When
    Document document = parse(write(List.of(station)));

    // Then
    assertThat(document.getElementsByTagNameNS("*", "Parking").getLength()).isEqualTo(3);
    NodeList parkingAreas = document.getElementsByTagNameNS("*", "ParkingArea");
    assertThat(parkingAreas.getLength()).isEqualTo(1);
    assertThat(parkingAreas.item(0).getAttributes().getNamedItem("id").getNodeValue())
        .isEqualTo("ch:1:sloid:100:parking:1:parkingArea");
    assertThat(document.getElementsByTagNameNS("*", "parkingAreas").getLength()).isEqualTo(1);
  }

  @Test
  void shouldNeverWriteTotalCapacity() throws Exception {
    // Given
    List<ErsadStation> stations = List.of(ErsadGoldenFixtures.tavannes());

    // When
    String xml = Files.readString(write(stations), StandardCharsets.UTF_8);

    // Then
    assertThat(xml).contains("<Parking ").doesNotContain("TotalCapacity");
  }

  @Test
  void shouldEscapeSpecialCharactersInNames() throws Exception {
    // Given
    ErsadStation tavannes = ErsadGoldenFixtures.tavannes();
    String name = "Zürich <HB> & \"Gare\" 'Löwenstrasse'";
    ErsadStation station = new ErsadStation(tavannes.sloid(), tavannes.number(), name, tavannes.longitude(),
        tavannes.latitude(), tavannes.address(), tavannes.url(), tavannes.meansOfTransport(),
        tavannes.accessibleStation(), tavannes.assistance(), tavannes.equipment(), tavannes.quays(),
        tavannes.contactPoints(), tavannes.toilets(), tavannes.parkings(), tavannes.pathLinks(), tavannes.version());

    // When
    Path file = write(List.of(station));

    // Then
    assertThat(Files.readString(file, StandardCharsets.UTF_8)).contains("&amp;").contains("&lt;HB").contains("Zürich");
    Document document = parse(file);
    assertThat(document.getElementsByTagNameNS("*", "Name").item(0).getTextContent()).isEqualTo(name);
  }

  @Test
  void shouldWriteWgs84CoordinatesWithElevenDecimals() throws Exception {
    // Given
    ErsadStation tavannes = ErsadGoldenFixtures.tavannes();
    ErsadStation station = new ErsadStation(tavannes.sloid(), tavannes.number(), tavannes.name(), 7.2,
        47.219844660314567, null, null, tavannes.meansOfTransport(), null, null, null, List.of(), List.of(), List.of(),
        List.of(), List.of(), "1");

    // When
    Document document = parse(write(List.of(station)));

    // Then
    assertThat(document.getElementsByTagNameNS("*", "Longitude").item(0).getTextContent()).isEqualTo("7.20000000000");
    assertThat(document.getElementsByTagNameNS("*", "Latitude").item(0).getTextContent()).isEqualTo("47.21984466031");
  }

  @Test
  void shouldWriteTransportModeRailAndRailStationForTrainStation() throws Exception {
    // Given
    ErsadStation tavannes = ErsadGoldenFixtures.tavannes();
    ErsadStation station = new ErsadStation(tavannes.sloid(), tavannes.number(), tavannes.name(), null, null, null,
        null, List.of("BUS", "TRAIN"), NetexTriState.UNKNOWN, null, null, List.of(), List.of(), List.of(), List.of(),
        List.of(), "1");

    // When
    Document document = parse(write(List.of(station)));

    // Then
    assertThat(document.getElementsByTagNameNS("*", "TransportMode").item(0).getTextContent()).isEqualTo("rail");
    assertThat(document.getElementsByTagNameNS("*", "StopPlaceType").item(0).getTextContent())
        .isEqualTo("railStation");
    assertThat(document.getElementsByTagNameNS("*", "MobilityImpairedAccess").item(0).getTextContent())
        .isEqualTo("unknown");
  }

  @Test
  void shouldBeIdempotentOnClose() {
    // Given
    Path file = tempDir.resolve("ersad.xml");
    ErsadNetexFileWriter writer = ErsadNetexFileWriter.open(file, ErsadGoldenFixtures.PUBLICATION_TIMESTAMP);

    // When
    writer.close();

    // Then
    assertThatCode(writer::close).doesNotThrowAnyException();
    assertThatCode(() -> parse(file)).doesNotThrowAnyException();
  }

  private Path write(List<ErsadStation> stations) {
    Path file = tempDir.resolve("ersad-" + System.nanoTime() + ".xml");
    try (ErsadNetexFileWriter writer = ErsadNetexFileWriter.open(file, ErsadGoldenFixtures.PUBLICATION_TIMESTAMP)) {
      writer.writeStopPlaces(stations.stream());
      writer.writeParkings(stations.stream());
    }
    return file;
  }

  @Test
  void shouldWriteTactileWarningStripContrastOnSitePathLinkFromContrastingAreas() throws Exception {
    // Given
    ErsadStation tavannes = ErsadGoldenFixtures.tavannes();
    ErsadStation station = withPathLinks(tavannes, List.of(
        new ErsadPathLink("ref:1", "to:1", ReferencePointElementType.PLATFORM, null, null, StandardAttributeType.YES, "1"),
        new ErsadPathLink("ref:1", "to:2", ReferencePointElementType.PLATFORM, null, null, StandardAttributeType.NO, "1"),
        new ErsadPathLink("ref:1", "to:3", ReferencePointElementType.PLATFORM, null, null,
            StandardAttributeType.TO_BE_COMPLETED, "1")));

    // When
    String xml = Files.readString(write(List.of(station)), StandardCharsets.UTF_8).replaceAll(">\\s+<", "><");

    // Then
    assertThat(xml)
        .contains("<To><PlaceRef ref=\"to:1\"/></To><TactileWarningStripContrast>true</TactileWarningStripContrast>")
        .contains("<To><PlaceRef ref=\"to:2\"/></To><TactileWarningStripContrast>false</TactileWarningStripContrast>");
    assertThat(xml.split("<TactileWarningStripContrast>", -1)).hasSize(3);
  }

  private static String flat(String xml) {
    return xml.replaceAll(">\\s+<", "><");
  }

  private static String stationAccessibilityAssessment(String flatXml) {
    int start = flatXml.indexOf("<AccessibilityAssessment id=\"ch:1:sloid:100:aa\"");
    return start < 0 ? "" : flatXml.substring(start, flatXml.indexOf("</AccessibilityAssessment>", start));
  }

  private static ErsadQuay withWheelchairAccess(ErsadQuay q, NetexTriState wheelchairAccess) {
    return new ErsadQuay(q.sloid(), q.designation(), q.boardingDevice(), q.adviceAccessInfo(), q.contrastingAreas(),
        q.levelAccessWheelchair(), q.superelevation(), q.shuttle(), wheelchairAccess, q.dynamicAudio(),
        q.dynamicVisual(), q.version());
  }

  private static ErsadStation withQuays(ErsadStation s, List<ErsadQuay> quays) {
    return new ErsadStation(s.sloid(), s.number(), s.name(), s.longitude(), s.latitude(), s.address(), s.url(),
        s.meansOfTransport(), s.accessibleStation(), s.assistance(), s.equipment(), quays, s.contactPoints(),
        s.toilets(), s.parkings(), s.pathLinks(), s.version(), s.referencePoints());
  }

  private static ErsadStation withAssistance(ErsadStation s, ErsadAssistance assistance) {
    return new ErsadStation(s.sloid(), s.number(), s.name(), s.longitude(), s.latitude(), s.address(), s.url(),
        s.meansOfTransport(), s.accessibleStation(), assistance, s.equipment(), s.quays(), s.contactPoints(),
        s.toilets(), s.parkings(), s.pathLinks(), s.version(), s.referencePoints());
  }

  private static ErsadStation withPathLinks(ErsadStation s, List<ErsadPathLink> pathLinks) {
    return new ErsadStation(s.sloid(), s.number(), s.name(), s.longitude(), s.latitude(), s.address(), s.url(),
        s.meansOfTransport(), s.accessibleStation(), s.assistance(), s.equipment(), s.quays(), s.contactPoints(),
        s.toilets(), s.parkings(), pathLinks, s.version(), s.referencePoints());
  }

  private static ErsadStation withEquipment(ErsadStation s, ErsadStationEquipment equipment) {
    return new ErsadStation(s.sloid(), s.number(), s.name(), s.longitude(), s.latitude(), s.address(), s.url(),
        s.meansOfTransport(), null, s.assistance(), equipment, s.quays(), s.contactPoints(), s.toilets(),
        s.parkings(), s.pathLinks(), s.version(), s.referencePoints());
  }

  private static ErsadStation withParkings(ErsadStation s, List<ErsadParking> parkings) {
    return new ErsadStation(s.sloid(), s.number(), s.name(), s.longitude(), s.latitude(), s.address(), s.url(),
        s.meansOfTransport(), s.accessibleStation(), s.assistance(), s.equipment(), s.quays(), s.contactPoints(),
        s.toilets(), parkings, s.pathLinks(), s.version(), s.referencePoints());
  }

  private static DocumentBuilder documentBuilder() throws Exception {
    DocumentBuilderFactory factory = DocumentBuilderFactory.newInstance();
    factory.setFeature("http://apache.org/xml/features/disallow-doctype-decl", true);
    factory.setNamespaceAware(true);
    factory.setIgnoringComments(true);
    return factory.newDocumentBuilder();
  }

  private static Document parse(Path file) throws Exception {
    return documentBuilder().parse(file.toFile());
  }

  private static Document parseResource(String resource) throws Exception {
    try (InputStream inputStream = ErsadNetexFileWriterTest.class.getResourceAsStream(resource)) {
      assertThat(inputStream).as(resource).isNotNull();
      return documentBuilder().parse(inputStream);
    }
  }

  private static String normalize(Document document) throws Exception {
    removeWhitespaceOnlyTextNodes(document.getDocumentElement());
    document.normalizeDocument();
    Transformer transformer = TransformerFactory.newInstance().newTransformer();
    transformer.setOutputProperty(OutputKeys.INDENT, "yes");
    transformer.setOutputProperty(OutputKeys.OMIT_XML_DECLARATION, "yes");
    StringWriter out = new StringWriter();
    transformer.transform(new DOMSource(document), new StreamResult(out));
    return out.toString().replace("\r\n", "\n");
  }

  private static void removeWhitespaceOnlyTextNodes(Node node) {
    NodeList children = node.getChildNodes();
    for (int i = children.getLength() - 1; i >= 0; i--) {
      Node child = children.item(i);
      if (child.getNodeType() == Node.TEXT_NODE && child.getTextContent().isBlank()) {
        node.removeChild(child);
      } else if (child.getNodeType() == Node.ELEMENT_NODE) {
        removeWhitespaceOnlyTextNodes(child);
      }
    }
  }

}
