package ch.sbb.atlas.kafka.producer;

import ch.sbb.atlas.kafka.model.AtlasEvent;
import java.util.concurrent.CompletableFuture;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.kafka.core.KafkaTemplate;
import org.springframework.kafka.support.SendResult;

@Slf4j
@RequiredArgsConstructor
public abstract class BaseProducer<T extends AtlasEvent> {

  protected final KafkaTemplate<String, Object> kafkaTemplate;

  protected abstract String getTopic();

  public void produceEvent(T event, String kafkaKey) {
    CompletableFuture<SendResult<String, Object>> future = kafkaTemplate.send(getTopic(), kafkaKey, event);
    future.whenComplete((result, exception) -> {
      if (exception == null) {
        String traceparent = new String(result.getProducerRecord().headers().headers("traceparent").iterator().next().value());
        log.debug("Kafka, traceparent={}: Sent message with offset=[{}]", traceparent, result.getRecordMetadata().offset());
      } else {
        log.error("Kafka: Unable to send message to topic={} due to: {}", getTopic(), exception.getMessage(), exception);
      }
    });
  }

}
