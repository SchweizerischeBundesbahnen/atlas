-----------------------------------------------------------------------------------------
-- Linienmodell 3.0 - Overview Line V3 (ATLAS-3574)
-- One row per slnid, so the overview can be filtered, sorted and paged by the database.
-- Shown version: the one valid today, else the next future one, else the latest past one.
-- valid_from / valid_to span all versions of the slnid.
-----------------------------------------------------------------------------------------

CREATE VIEW line_overview_v3 AS
SELECT id,
       slnid,
       referenced_line_slnid,
       line_category,
       transport_right,
       number,
       short_number,
       swiss_line_number,
       offer_category,
       long_name,
       description,
       linien_id,
       comment,
       fot_comment,
       business_organisation,
       financing,
       cableway_installation_number,
       cableway_installation_type,
       cableway_installation_name,
       status,
       creation_date,
       creator,
       edition_date,
       editor,
       version,
       line_valid_from AS valid_from,
       line_valid_to   AS valid_to
FROM (SELECT v.*,
             min(v.valid_from) OVER (PARTITION BY v.slnid) AS line_valid_from,
             max(v.valid_to) OVER (PARTITION BY v.slnid)   AS line_valid_to,
             row_number() OVER (
                 PARTITION BY v.slnid
                 ORDER BY CASE
                              WHEN v.valid_from <= current_date AND current_date <= v.valid_to THEN 1
                              WHEN v.valid_from > current_date THEN 2
                              ELSE 3
                              END,
                     CASE WHEN v.valid_from > current_date THEN v.valid_from END,
                     v.valid_to DESC
                 )                                         AS display_rank
      FROM line_version_v3 v) AS ranked
WHERE display_rank = 1;
