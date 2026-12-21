-- TROC 3.2: an annonce can participate in at most one non-terminal exchange,
-- including proposals that have not yet received every participant's consent.
BEGIN;

CREATE TABLE listing_active_claims (
  listing_id uuid PRIMARY KEY REFERENCES listings(id) ON DELETE CASCADE,
  exchange_id uuid NOT NULL REFERENCES exchanges(id) ON DELETE CASCADE,
  claimed_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (listing_id, exchange_id)
);
CREATE INDEX listing_active_claims_exchange_idx ON listing_active_claims(exchange_id);

-- Backfill only live exchanges. A conflict aborts the migration rather than
-- silently choosing a winner: operators must resolve pre-existing conflicts.
INSERT INTO listing_active_claims(listing_id, exchange_id)
SELECT el.listing_id, el.exchange_id
FROM exchange_listings el
JOIN exchanges e ON e.id = el.exchange_id
WHERE e.state IN ('PROPOSED','NEGOTIATING','ACCEPTED','IN_PROGRESS','DISPUTED');

CREATE OR REPLACE FUNCTION troc_claim_exchange_listing()
RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  INSERT INTO listing_active_claims(listing_id, exchange_id)
  VALUES (NEW.listing_id, NEW.exchange_id);
  RETURN NEW;
EXCEPTION WHEN unique_violation THEN
  RAISE EXCEPTION 'LISTING_ALREADY_CLAIMED';
END;
$$;
CREATE TRIGGER exchange_listing_claim_insert
BEFORE INSERT ON exchange_listings
FOR EACH ROW EXECUTE FUNCTION troc_claim_exchange_listing();

CREATE OR REPLACE FUNCTION troc_release_exchange_listing_claim()
RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  DELETE FROM listing_active_claims
  WHERE listing_id = OLD.listing_id AND exchange_id = OLD.exchange_id;
  RETURN OLD;
END;
$$;
CREATE TRIGGER exchange_listing_claim_delete
AFTER DELETE ON exchange_listings
FOR EACH ROW EXECUTE FUNCTION troc_release_exchange_listing_claim();

CREATE OR REPLACE FUNCTION troc_release_terminal_exchange_claims()
RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF NEW.state IN ('COMPLETED','CANCELLED','REJECTED') AND OLD.state IS DISTINCT FROM NEW.state THEN
    DELETE FROM listing_active_claims WHERE exchange_id = NEW.id;
  END IF;
  RETURN NEW;
END;
$$;
CREATE TRIGGER exchange_terminal_claim_release
AFTER UPDATE OF state ON exchanges
FOR EACH ROW EXECUTE FUNCTION troc_release_terminal_exchange_claims();

COMMIT;
