-----------------------------------------------------------------------------------------
-- Linienmodell 3.0 - Write v3 Verbesserungen (ATLAS-3619)
-- Metadata-only renames plus the additive, nullable short_number column:
-- no table rewrite and no backfill required.
-----------------------------------------------------------------------------------------

ALTER TABLE line_version_v3 RENAME COLUMN concession_type TO transport_right;

ALTER TABLE line_version_v3 RENAME COLUMN line_type TO line_category;
ALTER INDEX idx_line_version_v3_line_type RENAME TO idx_line_version_v3_line_category;

ALTER TABLE line_version_v3 RENAME COLUMN cableway_number TO cableway_installation_number;
ALTER TABLE line_version_v3 RENAME COLUMN cableway_type TO cableway_installation_type;
ALTER TABLE line_version_v3 RENAME COLUMN cableway_name TO cableway_installation_name;

ALTER TABLE line_version_v3 ADD COLUMN short_number VARCHAR(10) NULL;
