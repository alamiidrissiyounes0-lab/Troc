-- TROC 2.8 — immutable negotiation snapshots and expiry support.
-- Review and apply manually after migrations 001–005.
BEGIN;

CREATE TABLE exchange_terms_versions (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  exchange_id uuid NOT NULL REFERENCES exchanges(id) ON DELETE CASCADE,
  version_no integer NOT NULL CHECK (version_no > 0),
  terms text,
  listing_assignments jsonb NOT NULL,
  proposer_user_id uuid NOT NULL REFERENCES users(id),
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(exchange_id, version_no),
  CHECK (jsonb_typeof(listing_assignments) = 'array')
);

CREATE INDEX exchange_terms_versions_timeline_idx
  ON exchange_terms_versions(exchange_id, version_no);

CREATE INDEX exchanges_expiry_idx
  ON exchanges(expires_at) WHERE state IN ('PROPOSED','NEGOTIATING');

COMMIT;
