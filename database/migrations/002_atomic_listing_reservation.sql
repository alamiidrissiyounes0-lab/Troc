-- Atomically reserve every listing attached to an exchange, or reserve none.
-- Caller must execute this function inside a transaction.
BEGIN;
CREATE OR REPLACE FUNCTION reserve_exchange_listings(p_exchange_id uuid)
RETURNS void
LANGUAGE plpgsql
AS $$
DECLARE
  v_state text;
  v_listing_count integer;
  v_reserved_count integer;
  v_invalid_count integer;
BEGIN
  SELECT state INTO v_state FROM exchanges WHERE id = p_exchange_id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'EXCHANGE_NOT_FOUND'; END IF;
  IF v_state NOT IN ('PROPOSED','NEGOTIATING','ACCEPTED') THEN
    RAISE EXCEPTION 'EXCHANGE_NOT_RESERVABLE';
  END IF;

  SELECT count(*) INTO v_listing_count FROM exchange_listings WHERE exchange_id = p_exchange_id;
  IF v_listing_count = 0 THEN RAISE EXCEPTION 'NO_LISTINGS_ATTACHED'; END IF;

  -- Lock all rows in stable order to reduce deadlock risk.
  PERFORM l.id FROM listings l
    JOIN exchange_listings el ON el.listing_id = l.id
    WHERE el.exchange_id = p_exchange_id ORDER BY l.id FOR UPDATE OF l;

  SELECT count(*) INTO v_invalid_count
  FROM listings l JOIN exchange_listings el ON el.listing_id = l.id
  WHERE el.exchange_id = p_exchange_id AND l.status <> 'PUBLISHED';
  IF v_invalid_count > 0 THEN RAISE EXCEPTION 'LISTING_NOT_AVAILABLE'; END IF;

  INSERT INTO listing_reservations(listing_id, exchange_id)
  SELECT listing_id, p_exchange_id FROM exchange_listings
  WHERE exchange_id = p_exchange_id;
  GET DIAGNOSTICS v_reserved_count = ROW_COUNT;
  IF v_reserved_count <> v_listing_count THEN RAISE EXCEPTION 'RESERVATION_INCOMPLETE'; END IF;

  UPDATE listings l SET status = 'RESERVED', updated_at = now()
  FROM exchange_listings el
  WHERE el.exchange_id = p_exchange_id AND el.listing_id = l.id;

  INSERT INTO exchange_events(exchange_id, event_type, event_data)
  VALUES (p_exchange_id, 'LISTINGS_RESERVED', jsonb_build_object('count', v_listing_count));
END;
$$;
COMMIT;
