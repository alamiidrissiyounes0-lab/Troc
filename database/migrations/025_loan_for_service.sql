-- TROC 3.101: persistance PostgreSQL des prêts contre service.
-- L'acceptation et la réservation de l'annonce sont atomiques dans le dépôt.
BEGIN;

CREATE TABLE loans_for_service (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  listing_id uuid NOT NULL REFERENCES listings(id),
  lender_user_id uuid NOT NULL REFERENCES users(id),
  borrower_user_id uuid NOT NULL REFERENCES users(id),
  service_description varchar(1000) NOT NULL CHECK (length(btrim(service_description)) BETWEEN 10 AND 1000),
  loan_due_at timestamptz NOT NULL,
  service_due_at timestamptz NOT NULL,
  state text NOT NULL CHECK (state IN ('REQUESTED','ACCEPTED','ITEM_HANDED_OVER','ITEM_RETURNED_PENDING_CONFIRMATION','ITEM_RETURNED','SERVICE_REPORTED','COMPLETED','CANCELLED','DISPUTED')),
  item_handed_over_at timestamptz,
  item_return_reported_at timestamptz,
  item_returned_at timestamptz,
  service_reported_at timestamptz,
  completed_at timestamptz,
  dispute_reason varchar(1000),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CHECK (lender_user_id <> borrower_user_id),
  CHECK (service_due_at >= loan_due_at)
);
CREATE INDEX loans_for_service_lender_idx ON loans_for_service(lender_user_id, created_at DESC);
CREATE INDEX loans_for_service_borrower_idx ON loans_for_service(borrower_user_id, created_at DESC);
CREATE INDEX loans_for_service_listing_active_idx ON loans_for_service(listing_id) WHERE state IN ('REQUESTED','ACCEPTED','ITEM_HANDED_OVER','ITEM_RETURNED_PENDING_CONFIRMATION','ITEM_RETURNED','SERVICE_REPORTED','DISPUTED');

CREATE TABLE loan_for_service_events (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  loan_id uuid NOT NULL REFERENCES loans_for_service(id) ON DELETE CASCADE,
  actor_user_id uuid REFERENCES users(id),
  event_type text NOT NULL,
  reason varchar(1000),
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX loan_for_service_events_timeline_idx ON loan_for_service_events(loan_id, created_at, id);

COMMIT;
