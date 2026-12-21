-- TROC 3.15 — positions uniques et plafond transactionnel de huit photos.
BEGIN;
CREATE UNIQUE INDEX listing_photos_listing_position_unique
  ON listing_photos (listing_id, position);

CREATE OR REPLACE FUNCTION enforce_listing_photo_limit() RETURNS trigger AS $$
BEGIN
  PERFORM 1 FROM listings WHERE id = NEW.listing_id FOR UPDATE;
  IF (SELECT count(*) FROM listing_photos WHERE listing_id = NEW.listing_id) >= 8 THEN
    RAISE EXCEPTION 'PHOTO_LIMIT_REACHED' USING ERRCODE = '23514';
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER listing_photos_limit_before_insert
  BEFORE INSERT ON listing_photos
  FOR EACH ROW EXECUTE FUNCTION enforce_listing_photo_limit();
COMMIT;
