package ch.sbb.exportservice.job.prm.ersad.netex;

import static ch.sbb.exportservice.job.prm.ersad.model.NetexConstants.ACCESSIBILITY_INFO_FACILITY_LIST;
import static ch.sbb.exportservice.job.prm.ersad.model.NetexConstants.ACCESS_VEHICLE_EQUIPMENT;
import static ch.sbb.exportservice.job.prm.ersad.model.NetexConstants.ADDRESS_LINE_1;
import static ch.sbb.exportservice.job.prm.ersad.model.NetexConstants.ASSISTANCE_AVAILABILITY;
import static ch.sbb.exportservice.job.prm.ersad.model.NetexConstants.ASSISTANCE_BOOKING_SERVICE;
import static ch.sbb.exportservice.job.prm.ersad.model.NetexConstants.ASSISTANCE_FACILITY_LIST;
import static ch.sbb.exportservice.job.prm.ersad.model.NetexConstants.ASSISTANCE_SERVICE;
import static ch.sbb.exportservice.job.prm.ersad.model.NetexConstants.ATTR_TYPE;
import static ch.sbb.exportservice.job.prm.ersad.model.NetexConstants.AUDIBLE_SIGNALS_AVAILABLE;
import static ch.sbb.exportservice.job.prm.ersad.model.NetexConstants.AUDIO_INFORMATION;
import static ch.sbb.exportservice.job.prm.ersad.model.NetexConstants.AUDIO_INTERFACE_AVAILABLE;
import static ch.sbb.exportservice.job.prm.ersad.model.NetexConstants.BOARDING_ASSISTANCE;
import static ch.sbb.exportservice.job.prm.ersad.model.NetexConstants.CAR_PARK;
import static ch.sbb.exportservice.job.prm.ersad.model.NetexConstants.CENTROID;
import static ch.sbb.exportservice.job.prm.ersad.model.NetexConstants.DIDOK;
import static ch.sbb.exportservice.job.prm.ersad.model.NetexConstants.DROPPED_KERB_OUTSIDE;
import static ch.sbb.exportservice.job.prm.ersad.model.NetexConstants.DROP_OFF_POINT_CLOSE;
import static ch.sbb.exportservice.job.prm.ersad.model.NetexConstants.ENTRANCES;
import static ch.sbb.exportservice.job.prm.ersad.model.NetexConstants.HOIST;
import static ch.sbb.exportservice.job.prm.ersad.model.NetexConstants.ID_SUFFIX_ACCESS;
import static ch.sbb.exportservice.job.prm.ersad.model.NetexConstants.ID_SUFFIX_ACCESSIBILITY_ASSESSMENT;
import static ch.sbb.exportservice.job.prm.ersad.model.NetexConstants.ID_SUFFIX_ADDRESS;
import static ch.sbb.exportservice.job.prm.ersad.model.NetexConstants.ID_SUFFIX_ASSISTANCE;
import static ch.sbb.exportservice.job.prm.ersad.model.NetexConstants.ID_SUFFIX_ASSISTANCE_BOOKING;
import static ch.sbb.exportservice.job.prm.ersad.model.NetexConstants.ID_SUFFIX_FACILITIES;
import static ch.sbb.exportservice.job.prm.ersad.model.NetexConstants.ID_SUFFIX_TICKETING;
import static ch.sbb.exportservice.job.prm.ersad.model.NetexConstants.INDUCTION_LOOPS;
import static ch.sbb.exportservice.job.prm.ersad.model.NetexConstants.LATITUDE;
import static ch.sbb.exportservice.job.prm.ersad.model.NetexConstants.LEVEL_ACCESS_INTO_VEHICLE;
import static ch.sbb.exportservice.job.prm.ersad.model.NetexConstants.LOCAL_SERVICES;
import static ch.sbb.exportservice.job.prm.ersad.model.NetexConstants.LOCATION;
import static ch.sbb.exportservice.job.prm.ersad.model.NetexConstants.LONGITUDE;
import static ch.sbb.exportservice.job.prm.ersad.model.NetexConstants.LOW_COUNTER_ACCESS;
import static ch.sbb.exportservice.job.prm.ersad.model.NetexConstants.MOBILITY_FACILITY_LIST;
import static ch.sbb.exportservice.job.prm.ersad.model.NetexConstants.NAME;
import static ch.sbb.exportservice.job.prm.ersad.model.NetexConstants.NOTE;
import static ch.sbb.exportservice.job.prm.ersad.model.NetexConstants.PARKING_FACILITY_LIST;
import static ch.sbb.exportservice.job.prm.ersad.model.NetexConstants.PATH_LINKS;
import static ch.sbb.exportservice.job.prm.ersad.model.NetexConstants.PERSONAL_ASSISTANCE;
import static ch.sbb.exportservice.job.prm.ersad.model.NetexConstants.PLACE_EQUIPMENTS;
import static ch.sbb.exportservice.job.prm.ersad.model.NetexConstants.POSTAL_ADDRESS;
import static ch.sbb.exportservice.job.prm.ersad.model.NetexConstants.POST_CODE;
import static ch.sbb.exportservice.job.prm.ersad.model.NetexConstants.PRIVATE_CODE;
import static ch.sbb.exportservice.job.prm.ersad.model.NetexConstants.QUAYS;
import static ch.sbb.exportservice.job.prm.ersad.model.NetexConstants.RAIL_STATION;
import static ch.sbb.exportservice.job.prm.ersad.model.NetexConstants.RAMP;
import static ch.sbb.exportservice.job.prm.ersad.model.NetexConstants.SANITARY_EQUIPMENT;
import static ch.sbb.exportservice.job.prm.ersad.model.NetexConstants.SANITARY_FACILITY_LIST;
import static ch.sbb.exportservice.job.prm.ersad.model.NetexConstants.STEP_FREE_ACCESS;
import static ch.sbb.exportservice.job.prm.ersad.model.NetexConstants.STEP_FREE_ACCESS_FACILITY;
import static ch.sbb.exportservice.job.prm.ersad.model.NetexConstants.STOP_PLACE;
import static ch.sbb.exportservice.job.prm.ersad.model.NetexConstants.STOP_PLACE_ENTRANCE;
import static ch.sbb.exportservice.job.prm.ersad.model.NetexConstants.STOP_PLACE_TYPE;
import static ch.sbb.exportservice.job.prm.ersad.model.NetexConstants.SUITABLE_FOR_WHEELCHAIRS;
import static ch.sbb.exportservice.job.prm.ersad.model.NetexConstants.TACTILE_GUIDANCE_AVAILABLE;
import static ch.sbb.exportservice.job.prm.ersad.model.NetexConstants.TACTILE_INTERFACE_AVAILABLE;
import static ch.sbb.exportservice.job.prm.ersad.model.NetexConstants.TACTILE_PLATFORM_EDGES;
import static ch.sbb.exportservice.job.prm.ersad.model.NetexConstants.TICKETING_EQUIPMENT;
import static ch.sbb.exportservice.job.prm.ersad.model.NetexConstants.TICKETING_FACILITY_LIST;
import static ch.sbb.exportservice.job.prm.ersad.model.NetexConstants.TICKETING_SERVICE;
import static ch.sbb.exportservice.job.prm.ersad.model.NetexConstants.TICKET_COUNTER;
import static ch.sbb.exportservice.job.prm.ersad.model.NetexConstants.TICKET_MACHINES;
import static ch.sbb.exportservice.job.prm.ersad.model.NetexConstants.TICKET_MACHINES_FACILITY;
import static ch.sbb.exportservice.job.prm.ersad.model.NetexConstants.TICKET_OFFICE;
import static ch.sbb.exportservice.job.prm.ersad.model.NetexConstants.TICKET_OFFICE_FACILITY;
import static ch.sbb.exportservice.job.prm.ersad.model.NetexConstants.TOILET;
import static ch.sbb.exportservice.job.prm.ersad.model.NetexConstants.TOWN;
import static ch.sbb.exportservice.job.prm.ersad.model.NetexConstants.TRANSPORT_MODE;
import static ch.sbb.exportservice.job.prm.ersad.model.NetexConstants.TRANSPORT_MODE_RAIL;
import static ch.sbb.exportservice.job.prm.ersad.model.NetexConstants.TRUE;
import static ch.sbb.exportservice.job.prm.ersad.model.NetexConstants.URL;
import static ch.sbb.exportservice.job.prm.ersad.model.NetexConstants.VEHICLE_MODE;
import static ch.sbb.exportservice.job.prm.ersad.model.NetexConstants.VISUAL_DISPLAYS;
import static ch.sbb.exportservice.job.prm.ersad.model.NetexConstants.VISUAL_SIGNS_AVAILABLE;
import static ch.sbb.exportservice.job.prm.ersad.model.NetexConstants.WHEELCHAIR_ACCESS;
import static ch.sbb.exportservice.job.prm.ersad.model.NetexConstants.WHEELCHAIR_ACCESS_TOILET;
import static ch.sbb.exportservice.job.prm.ersad.model.NetexConstants.WHEELCHAIR_ASSISTANCE;
import static ch.sbb.exportservice.job.prm.ersad.model.NetexConstants.WHEELCHAIR_BOOKING_REQUIRED;
import static ch.sbb.exportservice.job.prm.ersad.model.NetexConstants.WHEELCHAIR_SUITABLE;

import ch.sbb.atlas.api.prm.enumeration.BooleanOptionalAttributeType;
import ch.sbb.atlas.api.prm.enumeration.ReferencePointElementType;
import ch.sbb.atlas.api.prm.enumeration.StandardAttributeType;
import ch.sbb.atlas.servicepoint.enumeration.MeanOfTransport;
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
import ch.sbb.exportservice.job.prm.ersad.netex.XmlWriterSupport.FacilityList;
import ch.sbb.exportservice.job.prm.ersad.netex.XmlWriterSupport.Limitation;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;

public class StopPlaceXmlWriter {

  private final XmlWriterSupport xml;
  private final QuayXmlWriter quayWriter;
  private final PathLinkXmlWriter pathLinkWriter;

  public StopPlaceXmlWriter(XmlWriterSupport xml) {
    this.xml = xml;
    this.quayWriter = new QuayXmlWriter(xml);
    this.pathLinkWriter = new PathLinkXmlWriter(xml);
  }

  public void write(ErsadStation station) {
    xml.startElement(STOP_PLACE, station.sloid(), station.version());
    xml.optionalElement(NAME, NetexValueMapper.text(station.name()));
    if (station.number() != null) {
      xml.element(PRIVATE_CODE, ATTR_TYPE, DIDOK, String.valueOf(station.number()));
    }
    writeCentroid(station);
    xml.optionalElement(URL, NetexValueMapper.text(station.url()));
    writePostalAddress(station);
    writeAccessibilityAssessment(station);
    writeFacilities(station);
    writeEntrances(station);
    writePlaceEquipments(station);
    writeLocalServices(station);
    xml.optionalElement(TRANSPORT_MODE, transportMode(station));
    if (station.isTrainStation()) {
      xml.element(STOP_PLACE_TYPE, RAIL_STATION);
    }
    if (!station.quays().isEmpty()) {
      xml.startElement(QUAYS);
      station.quays().forEach(quay -> quayWriter.write(quay, station.pathLinks()));
      xml.endElement();
    }
    writePathLinks(station);
    xml.endElement();
  }

  private void writeEntrances(ErsadStation station) {
    if (station.referencePoints().isEmpty()) {
      return;
    }
    xml.startElement(ENTRANCES);
    for (ErsadReferencePoint referencePoint : station.referencePoints()) {
      List<ErsadPathLink> relations = PathLinkAggregates.from(station.pathLinks(), referencePoint.sloid());
      xml.startElement(STOP_PLACE_ENTRANCE, referencePoint.sloid(), referencePoint.version());
      xml.optionalElement(NAME, NetexValueMapper.text(referencePoint.designation()));
      if (!relations.isEmpty()) {
        Optional<String> stepFreeAccess = PathLinkAggregates.stepFreeAccess(relations);
        xml.uc09AccessibilityAssessment(referencePoint.sloid() + ID_SUFFIX_ACCESSIBILITY_ASSESSMENT,
            referencePoint.version(),
            List.of(
                new Limitation(WHEELCHAIR_ACCESS, stepFreeAccess),
                new Limitation(STEP_FREE_ACCESS, stepFreeAccess),
                new Limitation(TACTILE_GUIDANCE_AVAILABLE, PathLinkAggregates.tactileGuidance(relations))),
            Optional.empty());
      }
      if (hasStepFreeParkingLot(relations)) {
        xml.element(DROPPED_KERB_OUTSIDE, TRUE);
        xml.element(DROP_OFF_POINT_CLOSE, TRUE);
      }
      xml.endElement();
    }
    xml.endElement();
  }

  private static boolean hasStepFreeParkingLot(List<ErsadPathLink> relations) {
    return relations.stream()
        .filter(relation -> relation.targetType() == ReferencePointElementType.PARKING_LOT)
        .anyMatch(relation -> NetexValueMapper.limitation(relation.stepFreeAccess()).filter(TRUE::equals).isPresent());
  }

  private void writePathLinks(ErsadStation station) {
    if (station.pathLinks().isEmpty()) {
      return;
    }
    xml.startElement(PATH_LINKS);
    int index = 1;
    for (var pathLink : station.pathLinks()) {
      pathLinkWriter.write(station, pathLink, index++);
    }
    xml.endElement();
  }

  private void writeCentroid(ErsadStation station) {
    Optional<String> longitude = NetexValueMapper.coordinate(station.longitude());
    Optional<String> latitude = NetexValueMapper.coordinate(station.latitude());
    if (longitude.isEmpty() || latitude.isEmpty()) {
      return;
    }
    xml.startElement(CENTROID);
    xml.startElement(LOCATION);
    xml.optionalElement(LONGITUDE, longitude);
    xml.optionalElement(LATITUDE, latitude);
    xml.endElement();
    xml.endElement();
  }

  private void writePostalAddress(ErsadStation station) {
    ErsadAddress address = station.address();
    if (address == null) {
      return;
    }
    Optional<String> street = NetexValueMapper.text(address.street());
    Optional<String> zipCode = NetexValueMapper.text(address.zipCode());
    Optional<String> city = NetexValueMapper.text(address.city());
    if (!XmlWriterSupport.anyPresent(List.of(street, zipCode, city))) {
      return;
    }
    xml.startElement(POSTAL_ADDRESS, station.sloid() + ID_SUFFIX_ADDRESS, station.version());
    xml.optionalElement(ADDRESS_LINE_1, street);
    xml.optionalElement(TOWN, city);
    xml.optionalElement(POST_CODE, zipCode);
    xml.endElement();
  }

  private void writeAccessibilityAssessment(ErsadStation station) {
    ErsadStationEquipment equipment = station.equipment();
    List<Limitation> limitations = List.of(
        new Limitation(WHEELCHAIR_ACCESS, stationWheelchairAccess(station)),
        new Limitation(STEP_FREE_ACCESS, PathLinkAggregates.stepFreeAccess(station.pathLinks())),
        new Limitation(LEVEL_ACCESS_INTO_VEHICLE, NetexValueMapper.aggregate(station.quays().stream()
            .map(quay -> NetexValueMapper.limitation(quay.levelAccessWheelchair()))
            .toList())),
        new Limitation(AUDIBLE_SIGNALS_AVAILABLE,
            equipment == null ? Optional.empty() : NetexValueMapper.limitation(equipment.dynamicAudioSystem())),
        new Limitation(VISUAL_SIGNS_AVAILABLE,
            equipment == null ? Optional.empty() : NetexValueMapper.limitation(equipment.dynamicOpticSystem())),
        new Limitation(TACTILE_GUIDANCE_AVAILABLE, PathLinkAggregates.tactileGuidance(station.pathLinks())));
    if (!XmlWriterSupport.anyPresent(limitations.stream().map(Limitation::value).toList())) {
      return;
    }
    xml.uc09AccessibilityAssessment(station.sloid() + ID_SUFFIX_ACCESSIBILITY_ASSESSMENT, station.version(),
        limitations, Optional.empty());
  }

  private static Optional<String> stationWheelchairAccess(ErsadStation station) {
    if (station.quays().isEmpty()) {
      return NetexValueMapper.triState(station.accessibleStation());
    }
    return NetexValueMapper.aggregate(station.quays().stream()
        .map(quay -> NetexValueMapper.triState(quay.wheelchairAccess()))
        .toList());
  }

  private void writeFacilities(ErsadStation station) {
    xml.siteFacilitySet(station.sloid() + ID_SUFFIX_FACILITIES, station.version(), List.of(
        new FacilityList(ACCESSIBILITY_INFO_FACILITY_LIST, accessibilityInfoFacilities(station.equipment())),
        new FacilityList(ASSISTANCE_FACILITY_LIST, assistanceFacilities(station.assistance())),
        new FacilityList(MOBILITY_FACILITY_LIST, mobilityFacilities(station)),
        new FacilityList(SANITARY_FACILITY_LIST, sanitaryFacilities(station.toilets())),
        new FacilityList(TICKETING_FACILITY_LIST, ticketingFacilities(station)),
        new FacilityList(PARKING_FACILITY_LIST, parkingFacilities(station.parkings()))));
  }

  private static List<String> accessibilityInfoFacilities(ErsadStationEquipment equipment) {
    List<String> facilities = new ArrayList<>();
    if (equipment != null && equipment.visualInfo() == StandardAttributeType.YES) {
      facilities.add(VISUAL_DISPLAYS);
    }
    if (equipment != null && equipment.dynamicAudioSystem() == StandardAttributeType.YES) {
      facilities.add(AUDIO_INFORMATION);
    }
    return facilities;
  }

  private static List<String> assistanceFacilities(ErsadAssistance assistance) {
    if (assistance == null || !NetexValueMapper.isYesOrPartially(assistance.assistanceService())) {
      return List.of();
    }
    return List.of(BOARDING_ASSISTANCE, PERSONAL_ASSISTANCE, WHEELCHAIR_ASSISTANCE);
  }

  private static List<String> mobilityFacilities(ErsadStation station) {
    List<String> facilities = new ArrayList<>();
    ErsadAssistance assistance = station.assistance();
    if (assistance != null && assistance.assistanceRequestFulfilled() == BooleanOptionalAttributeType.YES) {
      facilities.add(SUITABLE_FOR_WHEELCHAIRS);
    }
    if (assistance != null && NetexValueMapper.isYesOrPartially(assistance.assistanceService())) {
      facilities.add(BOARDING_ASSISTANCE);
    }
    List<ErsadQuay> quays = station.quays();
    if (!quays.isEmpty() && quays.stream().allMatch(QuayXmlWriter::hasStepFreeAccess)) {
      facilities.add(STEP_FREE_ACCESS_FACILITY);
    }
    if (!quays.isEmpty() && quays.stream().allMatch(QuayXmlWriter::hasTactilePlatformEdges)) {
      facilities.add(TACTILE_PLATFORM_EDGES);
    }
    return facilities;
  }

  private static List<String> sanitaryFacilities(List<ErsadToilet> toilets) {
    List<String> facilities = new ArrayList<>();
    if (!toilets.isEmpty()) {
      facilities.add(TOILET);
    }
    if (toilets.stream().anyMatch(toilet -> toilet.wheelchairToilet() == StandardAttributeType.YES)) {
      facilities.add(WHEELCHAIR_ACCESS_TOILET);
    }
    return facilities;
  }

  private static List<String> ticketingFacilities(ErsadStation station) {
    List<String> facilities = new ArrayList<>();
    ErsadStationEquipment equipment = station.equipment();
    if (equipment != null && equipment.ticketMachine() == BooleanOptionalAttributeType.YES) {
      facilities.add(TICKET_MACHINES_FACILITY);
    }
    if (!station.ticketCounters().isEmpty()) {
      facilities.add(TICKET_OFFICE_FACILITY);
    }
    return facilities;
  }

  private static List<String> parkingFacilities(List<ErsadParking> parkings) {
    return parkings.stream().anyMatch(parking -> parking.placesAvailable() == BooleanOptionalAttributeType.YES)
        ? List.of(CAR_PARK) : List.of();
  }

  private void writeLocalServices(ErsadStation station) {
    ErsadAssistance assistance = station.assistance();
    Optional<String> note = assistance == null ? Optional.empty() : NetexValueMapper.text(assistance.assistanceCondition());
    Optional<String> facilityList = assistanceFacilities(assistance).isEmpty()
        ? Optional.empty() : Optional.of(String.join(" ", assistanceFacilities(assistance)));
    Optional<String> availability = assistance == null ? Optional.empty()
        : NetexValueMapper.assistanceAvailability(assistance.assistanceAvailability(), assistance.assistanceService());
    Optional<String> bookingRequired = assistance == null
        ? Optional.empty() : NetexValueMapper.wheelchairBookingRequired(assistance.assistanceAvailability());
    boolean hasAssistanceService = XmlWriterSupport.anyPresent(List.of(note, facilityList, availability));
    List<ErsadContactPoint> informationDesks = station.informationDesks();
    if (!hasAssistanceService && bookingRequired.isEmpty() && informationDesks.isEmpty()) {
      return;
    }
    xml.startElement(LOCAL_SERVICES);
    if (hasAssistanceService) {
      xml.startElement(ASSISTANCE_SERVICE, station.sloid() + ID_SUFFIX_ASSISTANCE, station.version());
      xml.optionalElement(NOTE, note);
      xml.optionalElement(ASSISTANCE_FACILITY_LIST, facilityList);
      xml.optionalElement(ASSISTANCE_AVAILABILITY, availability);
      xml.endElement();
    }
    if (bookingRequired.isPresent()) {
      xml.startElement(ASSISTANCE_BOOKING_SERVICE, station.sloid() + ID_SUFFIX_ASSISTANCE_BOOKING, station.version());
      xml.optionalElement(WHEELCHAIR_BOOKING_REQUIRED, bookingRequired);
      xml.element(VEHICLE_MODE, TRANSPORT_MODE_RAIL);
      xml.endElement();
    }
    informationDesks.forEach(this::writeTicketingService);
    xml.endElement();
  }

  private void writeTicketingService(ErsadContactPoint contactPoint) {
    xml.startElement(TICKETING_SERVICE, contactPoint.sloid(), contactPoint.version());
    xml.optionalElement(NAME, NetexValueMapper.text(contactPoint.designation()));
    xml.endElement();
  }

  private void writePlaceEquipments(ErsadStation station) {
    List<ErsadContactPoint> ticketCounters = station.ticketCounters();
    ErsadStationEquipment equipment = station.equipment();
    Optional<String> ticketMachines = equipment == null
        ? Optional.empty() : NetexValueMapper.limitation(equipment.ticketMachine());
    boolean allowBoardingAidTrue = station.quays().stream()
        .noneMatch(quay -> quay.wheelchairAccess() == NetexTriState.FALSE);
    List<ErsadQuay> quaysWithAccessVehicleEquipment = station.quays().stream()
        .filter(quay -> hasAccessVehicleEquipment(quay, allowBoardingAidTrue))
        .toList();
    if (ticketMachines.isEmpty() && ticketCounters.isEmpty() && quaysWithAccessVehicleEquipment.isEmpty()
        && station.toilets().isEmpty()) {
      return;
    }
    xml.startElement(PLACE_EQUIPMENTS);
    if (ticketMachines.isPresent()) {
      xml.startElement(TICKETING_EQUIPMENT, station.sloid() + ID_SUFFIX_TICKETING, station.version());
      xml.optionalElement(TICKET_MACHINES, ticketMachines);
      xml.optionalElement(LOW_COUNTER_ACCESS, NetexValueMapper.booleanFlag(equipment.wheelchairTicketMachine()));
      xml.optionalElement(TACTILE_INTERFACE_AVAILABLE, NetexValueMapper.booleanFlag(equipment.audioTicketMachine()));
      xml.optionalElement(AUDIO_INTERFACE_AVAILABLE, NetexValueMapper.booleanFlag(equipment.audioTicketMachine()));
      xml.optionalElement(WHEELCHAIR_SUITABLE, NetexValueMapper.booleanFlag(equipment.wheelchairTicketMachine()));
      xml.endElement();
    }
    ticketCounters.forEach(this::writeTicketingEquipment);
    quaysWithAccessVehicleEquipment.forEach(quay -> writeAccessVehicleEquipment(quay, allowBoardingAidTrue));
    station.toilets().forEach(this::writeSanitaryEquipment);
    xml.endElement();
  }

  private void writeTicketingEquipment(ErsadContactPoint contactPoint) {
    Optional<String> wheelchairAccess = NetexValueMapper.booleanFlag(contactPoint.wheelchairAccess());
    xml.startElement(TICKETING_EQUIPMENT, contactPoint.sloid(), contactPoint.version());
    xml.optionalElement(TICKET_OFFICE, NetexValueMapper.ticketOffice(contactPoint.type()));
    xml.element(TICKET_COUNTER, TRUE);
    xml.optionalElement(LOW_COUNTER_ACCESS, wheelchairAccess);
    xml.optionalElement(INDUCTION_LOOPS, NetexValueMapper.booleanFlag(contactPoint.inductionLoop()));
    xml.optionalElement(WHEELCHAIR_SUITABLE, wheelchairAccess);
    xml.endElement();
  }

  private static boolean hasAccessVehicleEquipment(ErsadQuay quay, boolean allowTrue) {
    return XmlWriterSupport.anyPresent(List.of(hoist(quay, allowTrue), ramp(quay, allowTrue)));
  }

  /** Written on the StopPlace (C7); the id {@code <quaySloid>:access} keeps the link to the quay. */
  private void writeAccessVehicleEquipment(ErsadQuay quay, boolean allowTrue) {
    xml.startElement(ACCESS_VEHICLE_EQUIPMENT, quay.sloid() + ID_SUFFIX_ACCESS, quay.version());
    xml.optionalElement(HOIST, hoist(quay, allowTrue));
    xml.optionalElement(RAMP, ramp(quay, allowTrue));
    xml.endElement();
  }

  /** UC09: Hoist/Ramp may not be {@code true} on the StopPlace if a quay is not wheelchair accessible. */
  private static Optional<String> hoist(ErsadQuay quay, boolean allowTrue) {
    return NetexValueMapper.hoist(quay.boardingDevice()).filter(value -> allowTrue || !TRUE.equals(value));
  }

  private static Optional<String> ramp(ErsadQuay quay, boolean allowTrue) {
    return NetexValueMapper.ramp(quay.boardingDevice()).filter(value -> allowTrue || !TRUE.equals(value));
  }

  private void writeSanitaryEquipment(ErsadToilet toilet) {
    xml.startElement(SANITARY_EQUIPMENT, toilet.sloid(), toilet.version());
    xml.optionalElement(NAME, NetexValueMapper.text(toilet.designation()));
    xml.accessibilityAssessment(toilet.sloid() + ID_SUFFIX_ACCESSIBILITY_ASSESSMENT, toilet.version(),
        List.of(new Limitation(WHEELCHAIR_ACCESS, NetexValueMapper.limitation(toilet.wheelchairToilet()))),
        Optional.empty());
    xml.optionalElement(SANITARY_FACILITY_LIST, NetexValueMapper.sanitaryFacilityList(toilet.wheelchairToilet()));
    xml.endElement();
  }

  private static Optional<String> transportMode(ErsadStation station) {
    if (station.isTrainStation()) {
      return NetexValueMapper.transportMode(MeanOfTransport.TRAIN.name());
    }
    return station.meansOfTransport().stream()
        .map(NetexValueMapper::transportMode)
        .flatMap(Optional::stream)
        .findFirst();
  }
}
