-- TROC 3.125: prêt gratuit d'un bien, avec restitution du même bien et aucune contrepartie.
BEGIN;
ALTER TABLE listings DROP CONSTRAINT IF EXISTS listings_listing_mode_check;
ALTER TABLE listings ADD CONSTRAINT listings_listing_mode_check
  CHECK (listing_mode IN ('EXCHANGE','DONATION','LOAN_FOR_SERVICE','LOAN_FREE'));
ALTER TABLE listings DROP CONSTRAINT IF EXISTS listings_mode_service_terms_check;
ALTER TABLE listings ADD CONSTRAINT listings_mode_service_terms_check CHECK (
  (listing_mode = 'LOAN_FOR_SERVICE' AND listing_type = 'GOODS' AND loan_service_description IS NOT NULL AND length(btrim(loan_service_description)) BETWEEN 10 AND 1000)
  OR (listing_mode IN ('EXCHANGE','DONATION','LOAN_FREE') AND loan_service_description IS NULL AND (listing_mode <> 'LOAN_FREE' OR listing_type = 'GOODS'))
);
CREATE TABLE free_loans (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  listing_id uuid NOT NULL REFERENCES listings(id),
  lender_user_id uuid NOT NULL REFERENCES users(id),
  borrower_user_id uuid NOT NULL REFERENCES users(id),
  loan_due_at timestamptz NOT NULL,
  state text NOT NULL CHECK (state IN ('REQUESTED','ACCEPTED','ITEM_HANDED_OVER','ITEM_RETURNED_PENDING_CONFIRMATION','COMPLETED','CANCELLED','DISPUTED')),
  item_handed_over_at timestamptz,
  item_return_reported_at timestamptz,
  item_returned_at timestamptz,
  completed_at timestamptz,
  dispute_reason varchar(1000),
  dispute_previous_state text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CHECK (lender_user_id <> borrower_user_id)
);
CREATE INDEX free_loans_lender_idx ON free_loans(lender_user_id, created_at DESC);
CREATE INDEX free_loans_borrower_idx ON free_loans(borrower_user_id, created_at DESC);
CREATE INDEX free_loans_listing_active_idx ON free_loans(listing_id) WHERE state IN ('REQUESTED','ACCEPTED','ITEM_HANDED_OVER','ITEM_RETURNED_PENDING_CONFIRMATION','DISPUTED');
CREATE TABLE free_loan_events (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  loan_id uuid NOT NULL REFERENCES free_loans(id) ON DELETE CASCADE,
  actor_user_id uuid REFERENCES users(id),
  event_type text NOT NULL,
  reason varchar(1000),
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX free_loan_events_timeline_idx ON free_loan_events(loan_id, created_at, id);
COMMIT;
