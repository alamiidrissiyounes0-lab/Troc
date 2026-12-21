-- TROC 3.151: private, per-member feedback on SWAP listing suggestions.
BEGIN;
CREATE TABLE swap_member_feedback (
  user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  listing_id uuid NOT NULL REFERENCES listings(id) ON DELETE CASCADE,
  feedback text NOT NULL CHECK (feedback IN ('INTERESTED','NOT_INTERESTED','HIDE_LISTING')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, listing_id)
);
CREATE INDEX swap_member_feedback_user_idx ON swap_member_feedback(user_id, updated_at DESC);
COMMIT;
