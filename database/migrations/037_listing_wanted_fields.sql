-- TROC 3.175: structured requested-item fields for intelligent SWAP matching.
-- Existing descriptions remain the offered-item description for backward compatibility.
BEGIN;
ALTER TABLE listings
  ADD COLUMN wanted_title varchar(140),
  ADD COLUMN wanted_description varchar(2000);
ALTER TABLE listings
  ADD CONSTRAINT listings_wanted_title_length_check
    CHECK (wanted_title IS NULL OR length(btrim(wanted_title)) BETWEEN 2 AND 140),
  ADD CONSTRAINT listings_wanted_description_length_check
    CHECK (wanted_description IS NULL OR length(btrim(wanted_description)) BETWEEN 5 AND 2000);
COMMENT ON COLUMN listings.wanted_title IS
  'Explicit requested item/service title used by the SWAP matching engine.';
COMMENT ON COLUMN listings.wanted_description IS
  'Optional details about what the member wants to receive; never used as offered-item description.';
COMMIT;
