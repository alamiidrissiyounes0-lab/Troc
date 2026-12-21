-- One independently auditable delivery record per agreed listing assignment.
BEGIN;

ALTER TABLE exchange_listings
  ADD CONSTRAINT exchange_listings_transfer_route_unique
  UNIQUE (exchange_id, listing_id, offered_by_user_id, recipient_user_id);

CREATE TABLE exchange_listing_transfers (
  exchange_id uuid NOT NULL,
  listing_id uuid NOT NULL,
  offered_by_user_id uuid NOT NULL REFERENCES users(id),
  recipient_user_id uuid NOT NULL REFERENCES users(id),
  status text NOT NULL DEFAULT 'PENDING' CHECK (status IN ('PENDING','HANDED_OVER','RECEIVED','DISPUTED')),
  handed_over_at timestamptz,
  received_at timestamptz,
  disputed_at timestamptz,
  PRIMARY KEY (exchange_id, listing_id),
  FOREIGN KEY (exchange_id, listing_id, offered_by_user_id, recipient_user_id)
    REFERENCES exchange_listings(exchange_id, listing_id, offered_by_user_id, recipient_user_id) ON DELETE CASCADE,
  CHECK (offered_by_user_id <> recipient_user_id),
  CHECK ((status = 'PENDING' AND handed_over_at IS NULL AND received_at IS NULL AND disputed_at IS NULL)
      OR (status = 'HANDED_OVER' AND handed_over_at IS NOT NULL AND received_at IS NULL AND disputed_at IS NULL)
      OR (status = 'RECEIVED' AND handed_over_at IS NOT NULL AND received_at IS NOT NULL AND disputed_at IS NULL)
      OR (status = 'DISPUTED' AND disputed_at IS NOT NULL))
);
INSERT INTO exchange_listing_transfers(exchange_id, listing_id, offered_by_user_id, recipient_user_id)
SELECT exchange_id, listing_id, offered_by_user_id, recipient_user_id
FROM exchange_listings;
CREATE INDEX exchange_listing_transfers_status_idx ON exchange_listing_transfers(exchange_id, status);

COMMIT;
