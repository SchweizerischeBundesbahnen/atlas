package ch.sbb.atlas.api.lidi.enumaration.v3;

import static org.assertj.core.api.Assertions.assertThat;

import org.junit.jupiter.api.Test;

class LineV3EnumsTest {

  @Test
  void shouldProvideTransportRightValues() {
    //when && then
    assertThat(TransportRight.values()).containsExactly(TransportRight.FEDERAL_ZONE_CONCESSION,
        TransportRight.CANTONALLY_APPROVED_LINE, TransportRight.RIGHT_FREE_LINE, TransportRight.FEDERALLY_LICENSED_LINE,
        TransportRight.FEDERALLY_APPROVED_LINE, TransportRight.STATE_TREATY);
    assertThat(TransportRight.valueOf("STATE_TREATY")).isEqualTo(TransportRight.STATE_TREATY);
  }

  @Test
  void shouldProvideFinancingValues() {
    //when && then
    assertThat(Financing.values()).containsExactly(Financing.RPV, Financing.WBV, Financing.SELF_FINANCED,
        Financing.LONG_DISTANCE_SERVICES);
    assertThat(Financing.valueOf("RPV")).isEqualTo(Financing.RPV);
  }

  @Test
  void shouldProvideLineMeanOfTransportValues() {
    //when && then
    assertThat(LineMeanOfTransport.values()).containsExactly(LineMeanOfTransport.TRAIN, LineMeanOfTransport.RACK_RAILWAY,
        LineMeanOfTransport.METRO, LineMeanOfTransport.TRAM, LineMeanOfTransport.BUS, LineMeanOfTransport.CABLE_RAILWAY,
        LineMeanOfTransport.AERIAL_TRAMWAY, LineMeanOfTransport.GONDOLA_LIFT, LineMeanOfTransport.CHAIRLIFT,
        LineMeanOfTransport.ELEVATOR, LineMeanOfTransport.BOAT, LineMeanOfTransport.FERRY);
    assertThat(LineMeanOfTransport.valueOf("GONDOLA_LIFT")).isEqualTo(LineMeanOfTransport.GONDOLA_LIFT);
  }

  @Test
  void shouldProvideLineObjectTypeValues() {
    //when && then
    assertThat(LineObjectType.values()).containsExactly(LineObjectType.LINE, LineObjectType.REFERENCING_LINE);
    assertThat(LineObjectType.valueOf("REFERENCING_LINE")).isEqualTo(LineObjectType.REFERENCING_LINE);
  }

  @Test
  void shouldProvideLineCategoryValues() {
    //when && then
    assertThat(LineCategory.values()).containsExactly(LineCategory.ORDERLY, LineCategory.DISPOSITION, LineCategory.TEMPORARY,
        LineCategory.OPERATIONAL, LineCategory.TECHNICAL, LineCategory.CONCESSION, LineCategory.ZONE);
    assertThat(LineCategory.valueOf("ZONE")).isEqualTo(LineCategory.ZONE);
  }

}
