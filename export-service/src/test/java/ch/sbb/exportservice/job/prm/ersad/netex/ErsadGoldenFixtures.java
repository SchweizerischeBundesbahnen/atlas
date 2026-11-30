package ch.sbb.exportservice.job.prm.ersad.netex;

import static ch.sbb.atlas.api.prm.enumeration.BooleanOptionalAttributeType.YES;

import ch.sbb.atlas.api.prm.enumeration.BasicAttributeType;
import ch.sbb.atlas.api.prm.enumeration.BoardingDeviceAttributeType;
import ch.sbb.atlas.api.prm.enumeration.BooleanOptionalAttributeType;
import ch.sbb.atlas.api.prm.enumeration.ContactPointType;
import ch.sbb.atlas.api.prm.enumeration.LevelAccessWheelchairAttributeType;
import ch.sbb.atlas.api.prm.enumeration.ReferencePointElementType;
import ch.sbb.atlas.api.prm.enumeration.StandardAttributeType;
import ch.sbb.atlas.api.prm.enumeration.StepFreeAccessAttributeType;
import ch.sbb.atlas.api.prm.enumeration.TactileVisualAttributeType;
import ch.sbb.exportservice.job.prm.ersad.model.ErsadAddress;
import ch.sbb.exportservice.job.prm.ersad.model.ErsadAssistance;
import ch.sbb.exportservice.job.prm.ersad.model.ErsadContactPoint;
import ch.sbb.exportservice.job.prm.ersad.model.ErsadParking;
import ch.sbb.exportservice.job.prm.ersad.model.ErsadPathLink;
import ch.sbb.exportservice.job.prm.ersad.model.ErsadQuay;
import ch.sbb.exportservice.job.prm.ersad.model.ErsadReferencePoint;
import ch.sbb.exportservice.job.prm.ersad.model.ErsadStation;
import ch.sbb.exportservice.job.prm.ersad.model.ErsadStationEquipment;
import ch.sbb.exportservice.job.prm.ersad.model.ErsadToilet;
import ch.sbb.exportservice.job.prm.ersad.model.NetexTriState;
import java.time.LocalDateTime;
import java.time.Month;
import java.util.List;
import lombok.experimental.UtilityClass;

@UtilityClass
class ErsadGoldenFixtures {

  static final LocalDateTime PUBLICATION_TIMESTAMP = LocalDateTime.of(2026, Month.SEPTEMBER, 16, 3, 0);

  private static final String YVERDON_ADVICE = "Der Ein- / Ausstieg ist bei entsprechenden Fahrzeugen barrierefrei "
      + "moeglich. Bitte beachten Sie die Information im Fahrplan und melden Sie sich noetigenfalls bis spaetestens "
      + "1 Stunde vor Abfahrt unter swisspass.ch/handicap oder beim Contact Center Handicap taeglich 5.00-24.00 Uhr, "
      + "Telefon 0800 007 102.";

  /** Example data of documentation/stories/ersad-uc09-accessibility-xml-changes.md. */
  static ErsadStation tavannes() {
    String sloid = "ch:1:sloid:100";

    return new ErsadStation(
        sloid, 8500100, "Tavannes", 7.20164539670, 47.21984467076,
        new ErsadAddress("Rue de la Gare", "2710", "Tavannes"),
        "https://www.sbb.ch/bahnhof/tavannes",
        List.of("TRAIN"),
        NetexTriState.TRUE,
        new ErsadAssistance(StandardAttributeType.YES, "Bitte 1 Stunde vor Abfahrt anmelden.",
            StandardAttributeType.YES, YES, StandardAttributeType.TO_BE_COMPLETED, null),
        new ErsadStationEquipment(StandardAttributeType.YES, StandardAttributeType.YES,
            StandardAttributeType.YES, YES, StandardAttributeType.YES, StandardAttributeType.NO),
        List.of(
            new ErsadQuay(sloid + ":0:3", "3", BoardingDeviceAttributeType.RAMPS,
                "Rampe beim Zugpersonal verlangen", YES, LevelAccessWheelchairAttributeType.YES_WITH_STAFF_ASSISTANCE,
                null, BooleanOptionalAttributeType.NO, NetexTriState.TRUE, BasicAttributeType.YES, BasicAttributeType.YES,
                "1"),
            new ErsadQuay(sloid + ":0:2", "2", BoardingDeviceAttributeType.NOT_APPLICABLE, null,
                BooleanOptionalAttributeType.NO, LevelAccessWheelchairAttributeType.NOT_APPLICABLE, null, YES,
                NetexTriState.FALSE, BasicAttributeType.NO, BasicAttributeType.NO, "1"),
            new ErsadQuay(sloid + ":0:782050", null, BoardingDeviceAttributeType.NO, null,
                YES, LevelAccessWheelchairAttributeType.YES, 20.0, BooleanOptionalAttributeType.NO,
                NetexTriState.TRUE, BasicAttributeType.YES, BasicAttributeType.YES, "1"),
            new ErsadQuay(sloid + ":0:636655", null, BoardingDeviceAttributeType.TO_BE_COMPLETED, null,
                BooleanOptionalAttributeType.NO, LevelAccessWheelchairAttributeType.TO_BE_COMPLETED, null, null,
                NetexTriState.UNKNOWN, BasicAttributeType.NO, BasicAttributeType.TO_BE_COMPLETED, "1")),
        List.of(
            new ErsadContactPoint(sloid + ":1234", ContactPointType.TICKET_COUNTER, "Billettschalter",
                "Mo-Fr 07:00-18:30", StandardAttributeType.YES, StandardAttributeType.YES, "1"),
            new ErsadContactPoint(sloid + ":9999", ContactPointType.INFORMATION_DESK, "Infoschalter",
                "Mo-Fr 08:00-17:00", StandardAttributeType.YES, StandardAttributeType.YES, "1")),
        List.of(new ErsadToilet(sloid + ":617340", "Toilette", StandardAttributeType.YES, "1")),
        List.of(new ErsadParking(sloid + ":parking:1", "Parkplatz Bahnhof", YES, YES, "1")),
        List.of(
            pathLink(sloid + ":ref:1", sloid + ":0:3", ReferencePointElementType.PLATFORM,
                StepFreeAccessAttributeType.YES, TactileVisualAttributeType.YES),
            pathLink(sloid + ":ref:1", sloid + ":617340", ReferencePointElementType.TOILET,
                StepFreeAccessAttributeType.YES, TactileVisualAttributeType.YES),
            pathLink(sloid + ":ref:1", sloid + ":0:782050", ReferencePointElementType.PLATFORM,
                StepFreeAccessAttributeType.YES_WITH_LIFT, TactileVisualAttributeType.YES),
            pathLink(sloid + ":ref:2", sloid + ":0:636655", ReferencePointElementType.PLATFORM,
                StepFreeAccessAttributeType.YES, TactileVisualAttributeType.NO),
            pathLink(sloid + ":ref:2", sloid + ":0:2", ReferencePointElementType.PLATFORM,
                StepFreeAccessAttributeType.NO, TactileVisualAttributeType.NO),
            pathLink(sloid + ":ref:2", sloid + ":parking:1", ReferencePointElementType.PARKING_LOT,
                StepFreeAccessAttributeType.YES, TactileVisualAttributeType.NO)),
        "1",
        List.of(new ErsadReferencePoint(sloid + ":ref:1", "Haupteingang", "1"),
            new ErsadReferencePoint(sloid + ":ref:2", "Eingang Parkplatz", "1")));
  }

  private static ErsadPathLink pathLink(String from, String to, ReferencePointElementType type,
      StepFreeAccessAttributeType stepFree, TactileVisualAttributeType tactile) {
    return new ErsadPathLink(from, to, type, stepFree, tactile, StandardAttributeType.TO_BE_COMPLETED, "1");
  }

  static List<ErsadStation> burgdorfYverdonBellinzona() {
    return List.of(burgdorf(), yverdon(), bellinzona());
  }

  private static ErsadStation burgdorf() {
    String sloid = "ch:1:sloid:8005";
    return station(sloid, 8508005, "Burgdorf", 7.62169447355, 47.06070072639, NetexTriState.FALSE,
        StandardAttributeType.TO_BE_COMPLETED, "269286",
        List.of(
            heightQuay(sloid + ":1:1", "1", null),
            heightQuay(sloid + ":1:11", "11", null),
            heightQuay(sloid + ":2:2", "2", null),
            heightQuay(sloid + ":2:3", "3", null),
            heightQuay(sloid + ":3:4", "4", null),
            heightQuay(sloid + ":3:5", "5", null)));
  }

  private static ErsadStation yverdon() {
    String sloid = "ch:1:sloid:4200";
    return station(sloid, 8504200, "Yverdon-les-Bains", 6.64094400151, 46.78154518698, NetexTriState.PARTIAL,
        StandardAttributeType.YES, "628513",
        List.of(
            heightQuay(sloid + ":1:1", "1", YVERDON_ADVICE),
            heightQuay(sloid + ":2:2", "2", null),
            heightQuay(sloid + ":2:3", "3", null),
            new ErsadQuay(sloid + ":0:619346", null, BoardingDeviceAttributeType.RAMPS, null, YES,
                LevelAccessWheelchairAttributeType.TO_BE_COMPLETED, null, null, NetexTriState.UNKNOWN, null, null, "1"),
            notApplicableQuay(sloid + ":0:534539"),
            notApplicableQuay(sloid + ":0:814902")));
  }

  private static ErsadStation bellinzona() {
    String sloid = "ch:1:sloid:5213";
    return station(sloid, 8505213, "Bellinzona", 9.02951851227, 46.19543179221, NetexTriState.PARTIAL,
        StandardAttributeType.YES, "308649",
        List.of(
            heightQuay(sloid + ":1:1", "1", null),
            heightQuay(sloid + ":2:2", "2", null),
            heightQuay(sloid + ":2:3", "3", null),
            heightQuay(sloid + ":3:4", "4", null),
            heightQuay(sloid + ":3:6", "6", null)));
  }

  private static ErsadStation station(String sloid, int number, String name, double longitude, double latitude,
      NetexTriState accessibleStation, StandardAttributeType assistance, String toiletSuffix, List<ErsadQuay> quays) {
    return new ErsadStation(sloid, number, name, longitude, latitude, null, null, List.of("TRAIN"), accessibleStation,
        new ErsadAssistance(assistance, null, null, BooleanOptionalAttributeType.TO_BE_COMPLETED,
            StandardAttributeType.TO_BE_COMPLETED, null),
        new ErsadStationEquipment(StandardAttributeType.YES, StandardAttributeType.YES, StandardAttributeType.YES,
            BooleanOptionalAttributeType.TO_BE_COMPLETED, StandardAttributeType.TO_BE_COMPLETED,
            StandardAttributeType.TO_BE_COMPLETED),
        quays,
        List.of(),
        List.of(new ErsadToilet(sloid + ":" + toiletSuffix, "Toilette", StandardAttributeType.YES, "1")),
        List.of(),
        List.of(),
        "1");
  }

  private static ErsadQuay heightQuay(String sloid, String designation, String advice) {
    return new ErsadQuay(sloid, designation, BoardingDeviceAttributeType.TO_BE_COMPLETED, advice, YES,
        LevelAccessWheelchairAttributeType.YES, 0.55, BooleanOptionalAttributeType.NO, NetexTriState.TRUE,
        BasicAttributeType.TO_BE_COMPLETED, BasicAttributeType.TO_BE_COMPLETED, "1");
  }

  private static ErsadQuay notApplicableQuay(String sloid) {
    return new ErsadQuay(sloid, null, BoardingDeviceAttributeType.NOT_APPLICABLE, null,
        BooleanOptionalAttributeType.NO, LevelAccessWheelchairAttributeType.NOT_APPLICABLE, null, null,
        NetexTriState.UNKNOWN, null, null, "1");
  }
}
