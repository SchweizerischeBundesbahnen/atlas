package ch.sbb.exportservice.job.prm.ersad.netex;

import static ch.sbb.exportservice.job.prm.ersad.model.NetexConstants.ACCESSIBILITY_ASSESSMENT;
import static ch.sbb.exportservice.job.prm.ersad.model.NetexConstants.ACCESSIBILITY_LIMITATION;
import static ch.sbb.exportservice.job.prm.ersad.model.NetexConstants.ATTR_ID;
import static ch.sbb.exportservice.job.prm.ersad.model.NetexConstants.ATTR_REF;
import static ch.sbb.exportservice.job.prm.ersad.model.NetexConstants.ATTR_VERSION;
import static ch.sbb.exportservice.job.prm.ersad.model.NetexConstants.COMMENT;
import static ch.sbb.exportservice.job.prm.ersad.model.NetexConstants.FACILITIES;
import static ch.sbb.exportservice.job.prm.ersad.model.NetexConstants.LIMITATIONS;
import static ch.sbb.exportservice.job.prm.ersad.model.NetexConstants.MOBILITY_IMPAIRED_ACCESS;
import static ch.sbb.exportservice.job.prm.ersad.model.NetexConstants.NETEX_FRAME_VERSION;
import static ch.sbb.exportservice.job.prm.ersad.model.NetexConstants.SITE_FACILITY_SET;
import static ch.sbb.exportservice.job.prm.ersad.model.NetexConstants.STEP_FREE_ACCESS;
import static ch.sbb.exportservice.job.prm.ersad.model.NetexConstants.TACTILE_GUIDANCE_AVAILABLE;
import static ch.sbb.exportservice.job.prm.ersad.model.NetexConstants.UNKNOWN;
import static ch.sbb.exportservice.job.prm.ersad.model.NetexConstants.VISUAL_SIGNS_AVAILABLE;
import static ch.sbb.exportservice.job.prm.ersad.model.NetexConstants.WHEELCHAIR_ACCESS;
import static ch.sbb.exportservice.job.prm.ersad.model.NetexConstants.XML_ENCODING;
import static ch.sbb.exportservice.job.prm.ersad.model.NetexConstants.XML_VERSION;

import java.util.ArrayList;
import java.util.List;
import java.util.Optional;
import java.util.Set;
import javax.xml.stream.XMLStreamException;
import javax.xml.stream.XMLStreamWriter;
import lombok.RequiredArgsConstructor;

@RequiredArgsConstructor
public class XmlWriterSupport {

  private static final String INDENT = "  ";

  private static final Set<String> MOBILITY_IMPAIRED_ACCESS_INPUTS = Set.of(WHEELCHAIR_ACCESS, STEP_FREE_ACCESS,
      TACTILE_GUIDANCE_AVAILABLE, VISUAL_SIGNS_AVAILABLE);

  private final XMLStreamWriter writer;
  private int depth;

  public record FacilityList(String name, List<String> values) {

  }

  public record Limitation(String name, Optional<String> value) {

  }

  public void startDocument() {
    call(() -> writer.writeStartDocument(XML_ENCODING, XML_VERSION));
  }

  public void endDocument() {
    call(() -> {
      writer.writeCharacters("\n");
      writer.writeEndDocument();
      writer.flush();
    });
  }

  public void close() {
    call(writer::close);
  }

  public void startElement(String name) {
    indent();
    call(() -> writer.writeStartElement(name));
    depth++;
  }

  public void startElement(String name, String id) {
    startElement(name, id, NETEX_FRAME_VERSION);
  }

  public void startElement(String name, String id, String version) {
    startElement(name);
    attribute(ATTR_ID, id);
    attribute(ATTR_VERSION, version);
  }

  public void attribute(String name, String value) {
    call(() -> writer.writeAttribute(name, value));
  }

  public void defaultNamespace(String namespaceUri) {
    call(() -> writer.writeDefaultNamespace(namespaceUri));
  }

  public void namespace(String prefix, String namespaceUri) {
    call(() -> writer.writeNamespace(prefix, namespaceUri));
  }

  public void endElement() {
    depth--;
    indent();
    call(writer::writeEndElement);
  }

  public void element(String name, String text) {
    indent();
    call(() -> {
      writer.writeStartElement(name);
      writer.writeCharacters(text);
      writer.writeEndElement();
    });
  }

  public void element(String name, String attributeName, String attributeValue, String text) {
    indent();
    call(() -> {
      writer.writeStartElement(name);
      writer.writeAttribute(attributeName, attributeValue);
      writer.writeCharacters(text);
      writer.writeEndElement();
    });
  }

  public void optionalElement(String name, Optional<String> value) {
    value.ifPresent(text -> element(name, text));
  }

  public void reference(String name, String ref, String version) {
    indent();
    call(() -> {
      writer.writeEmptyElement(name);
      writer.writeAttribute(ATTR_REF, ref);
      writer.writeAttribute(ATTR_VERSION, version);
    });
  }

  public void referenceWithoutVersion(String name, String ref) {
    indent();
    call(() -> {
      writer.writeEmptyElement(name);
      writer.writeAttribute(ATTR_REF, ref);
    });
  }

  public void accessibilityAssessment(String id, String version, List<Limitation> limitations,
      Optional<String> comment) {
    if (!anyPresent(limitations.stream().map(Limitation::value).toList()) && comment.isEmpty()) {
      return;
    }
    List<Limitation> present = presentWithWheelchairAccess(limitations);
    String mobilityImpairedAccess = valueOf(present, WHEELCHAIR_ACCESS).orElse(UNKNOWN);
    writeAccessibilityAssessment(id, version, mobilityImpairedAccess, present, comment);
  }

  public void uc09AccessibilityAssessment(String id, String version, List<Limitation> limitations,
      Optional<String> comment) {
    List<Limitation> present = presentWithWheelchairAccess(limitations);
    Optional<String> mobilityImpairedAccess = NetexValueMapper.aggregate(present.stream()
        .filter(limitation -> MOBILITY_IMPAIRED_ACCESS_INPUTS.contains(limitation.name()))
        .map(Limitation::value)
        .toList());
    writeAccessibilityAssessment(id, version, mobilityImpairedAccess.orElse(UNKNOWN), present, comment);
  }

  /** Writes {@code facilities/SiteFacilitySet} with the non-empty lists; nothing when all lists are empty. */
  public void siteFacilitySet(String id, String version, List<FacilityList> facilityLists) {
    List<FacilityList> present = facilityLists.stream().filter(list -> !list.values().isEmpty()).toList();
    if (present.isEmpty()) {
      return;
    }
    startElement(FACILITIES);
    startElement(SITE_FACILITY_SET, id, version);
    present.forEach(list -> element(list.name(), String.join(" ", list.values())));
    endElement();
    endElement();
  }

  private void writeAccessibilityAssessment(String id, String version, String mobilityImpairedAccess,
      List<Limitation> limitations, Optional<String> comment) {
    startElement(ACCESSIBILITY_ASSESSMENT, id, version);
    element(MOBILITY_IMPAIRED_ACCESS, mobilityImpairedAccess);
    startElement(LIMITATIONS);
    startElement(ACCESSIBILITY_LIMITATION);
    limitations.forEach(limitation -> optionalElement(limitation.name(), limitation.value()));
    endElement();
    endElement();
    optionalElement(COMMENT, comment);
    endElement();
  }

  private static List<Limitation> presentWithWheelchairAccess(List<Limitation> limitations) {
    List<Limitation> present = limitations.stream().filter(limitation -> limitation.value().isPresent()).toList();
    return hasPresent(present, WHEELCHAIR_ACCESS) ? present : withLeadingUnknownWheelchairAccess(present);
  }

  private static boolean hasPresent(List<Limitation> limitations, String name) {
    return valueOf(limitations, name).isPresent();
  }

  private static Optional<String> valueOf(List<Limitation> limitations, String name) {
    return limitations.stream()
        .filter(limitation -> limitation.name().equals(name))
        .findFirst()
        .flatMap(Limitation::value);
  }

  private static List<Limitation> withLeadingUnknownWheelchairAccess(List<Limitation> limitations) {
    List<Limitation> withFallback = new ArrayList<>();
    withFallback.add(new Limitation(WHEELCHAIR_ACCESS, Optional.of(UNKNOWN)));
    withFallback.addAll(limitations);
    return withFallback;
  }

  public static boolean anyPresent(List<Optional<String>> values) {
    return values.stream().anyMatch(Optional::isPresent);
  }

  private void indent() {
    call(() -> writer.writeCharacters("\n" + INDENT.repeat(depth)));
  }

  private static void call(XmlAction action) {
    try {
      action.run();
    } catch (XMLStreamException e) {
      throw new IllegalStateException("Could not write ERSAD NeTEx XML", e);
    }
  }

  @FunctionalInterface
  private interface XmlAction {

    void run() throws XMLStreamException;
  }
}
