-- Persist the recipient of every offered listing, using the agreed participant cycle.
BEGIN;
ALTER TABLE exchange_listings ADD COLUMN recipient_user_id uuid;
WITH participant_routes AS (
  SELECT exchange_id, user_id,
         lead(user_id, 1) OVER (PARTITION BY exchange_id ORDER BY participant_order) AS next_user_id,
         first_value(user_id) OVER (PARTITION BY exchange_id ORDER BY participant_order ASC
           ROWS BETWEEN UNBOUNDED PRECEDING AND UNBOUNDED FOLLOWING) AS first_user_id
  FROM exchange_participants
), routes AS (
  SELECT exchange_id, user_id,
         COALESCE(next_user_id, first_user_id) AS recipient_user_id
  FROM participant_routes
)
UPDATE exchange_listings el
SET recipient_user_id = r.recipient_user_id
FROM routes r
WHERE r.exchange_id = el.exchange_id
  AND r.user_id = el.offered_by_user_id;

DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM exchange_listings WHERE recipient_user_id IS NULL) THEN
    RAISE EXCEPTION 'EXCHANGE_RECIPIENT_BACKFILL_FAILED';
  END IF;
END $$;
ALTER TABLE exchange_listings ALTER COLUMN recipient_user_id SET NOT NULL;
ALTER TABLE exchange_listings
  ADD CONSTRAINT exchange_listings_recipient_participant_fk
  FOREIGN KEY (exchange_id, recipient_user_id)
  REFERENCES exchange_participants(exchange_id, user_id);
CREATE INDEX exchange_listings_recipient_idx
  ON exchange_listings(exchange_id, recipient_user_id);
COMMIT;
