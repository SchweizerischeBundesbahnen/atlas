package ch.sbb.importservice.config;

import ch.sbb.atlas.kafka.SharedKafkaConfig;
import org.springframework.context.annotation.Configuration;
import org.springframework.context.annotation.Import;

@Configuration
@Import(SharedKafkaConfig.class)
public class KafkaConfig {

}
