package ch.sbb.line.directory.module.line.entity;

import ch.sbb.atlas.api.lidi.enumaration.OfferCategory;
import ch.sbb.atlas.api.lidi.enumaration.v3.Financing;
import ch.sbb.atlas.api.lidi.enumaration.v3.LineCategory;
import ch.sbb.atlas.api.lidi.enumaration.v3.LineMeanOfTransport;
import ch.sbb.atlas.api.lidi.enumaration.v3.TransportRight;
import ch.sbb.atlas.model.Status;
import jakarta.persistence.CollectionTable;
import jakarta.persistence.Column;
import jakarta.persistence.ElementCollection;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.Set;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.ToString;
import lombok.experimental.FieldNameConstants;
import org.hibernate.annotations.BatchSize;
import org.hibernate.annotations.Immutable;

@NoArgsConstructor
@AllArgsConstructor
@Getter
@ToString
@Builder
@Immutable
@FieldNameConstants
@Entity(name = "line_overview_v3")
public class LineOverviewV3 {

  @Id
  private Long id;

  private String slnid;

  private String referencedLineSlnid;

  @Enumerated(EnumType.STRING)
  private LineCategory lineCategory;

  @Enumerated(EnumType.STRING)
  private TransportRight transportRight;

  private String number;

  private String shortNumber;

  private String swissLineNumber;

  @Enumerated(EnumType.STRING)
  private OfferCategory offerCategory;

  private String longName;

  private String description;

  private String linienId;

  private String comment;

  private String fotComment;

  private String businessOrganisation;

  @Enumerated(EnumType.STRING)
  private Financing financing;

  private String cablewayInstallationNumber;

  private String cablewayInstallationType;

  private String cablewayInstallationName;

  @ElementCollection(targetClass = LineMeanOfTransport.class, fetch = FetchType.EAGER)
  @CollectionTable(name = "line_version_v3_means_of_transport",
      joinColumns = @JoinColumn(name = "line_version_v3_id"))
  @Column(name = "means_of_transport")
  @Enumerated(EnumType.STRING)
  @BatchSize(size = 100)
  private Set<LineMeanOfTransport> meansOfTransport;

  @Enumerated(EnumType.STRING)
  private Status status;

  private LocalDate validFrom;

  private LocalDate validTo;

  @Column(columnDefinition = "TIMESTAMP")
  private LocalDateTime creationDate;

  private String creator;

  @Column(columnDefinition = "TIMESTAMP")
  private LocalDateTime editionDate;

  private String editor;

  private Integer version;

}
