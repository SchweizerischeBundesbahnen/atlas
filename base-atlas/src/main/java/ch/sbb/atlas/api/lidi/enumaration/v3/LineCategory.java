package ch.sbb.atlas.api.lidi.enumaration.v3;

import io.swagger.v3.oas.annotations.media.Schema;

@Schema(name = "LineCategoryV3", enumAsRef = true)
public enum LineCategory {
  ORDERLY,
  DISPOSITION,
  TEMPORARY,
  OPERATIONAL,
  TECHNICAL,
  CONCESSION,
  ZONE
}
