-- TROC 2.7 — guards for exchange listing assignments.
-- Apply only to a dedicated development database after reviewing all migrations.
BEGIN;

CREATE INDEX IF NOT EXISTS exchange_participants_user_idx
  ON exchange_participants(user_id, exchange_id);

CREATE OR REPLACE FUNCTION troc_validate_exchange_listing_assignment()
RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE
  v_owner uuid;
  v_status text;
BEGIN
  SELECT owner_user_id, status INTO v_owner, v_status
  FROM listings WHERE id = NEW.listing_id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'LISTING_NOT_FOUND'; END IF;
  IF v_owner <> NEW.offered_by_user_id THEN RAISE EXCEPTION 'LISTING_NOT_OWNED_BY_PARTICIPANT'; END IF;
  IF v_status <> 'PUBLISHED' THEN RAISE EXCEPTION 'LISTING_NOT_AVAILABLE'; END IF;
  IF NOT EXISTS (
    SELECT 1 FROM exchange_participants
    WHERE exchange_id = NEW.exchange_id AND user_id = NEW.offered_by_user_id
  ) THEN RAISE EXCEPTION 'LISTING_OWNER_NOT_EXCHANGE_PARTICIPANT'; END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS exchange_listing_assignment_guard ON exchange_listings;
CREATE TRIGGER exchange_listing_assignment_guard
BEFORE INSERT ON exchange_listings
FOR EACH ROW EXECUTE FUNCTION troc_validate_exchange_listing_assignment();

COMMIT;
