-- TROC 3.107: traçabilité et résolution administrative des litiges de dons.
BEGIN;
ALTER TABLE donations
  ADD COLUMN dispute_previous_state text CHECK (dispute_previous_state IN ('ACCEPTED','HANDED_OVER')),
  ADD COLUMN resolved_at timestamptz,
  ADD COLUMN resolved_by_user_id uuid REFERENCES users(id),
  ADD COLUMN resolution_decision text CHECK (resolution_decision IN ('RESUME','CANCEL')),
  ADD COLUMN resolution_reason varchar(1000);
COMMIT;
