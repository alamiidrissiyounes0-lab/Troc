-- TROC 3.57: auditable member suspension and reactivation actions.
BEGIN;
CREATE TABLE admin_account_events (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  target_user_id uuid NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  actor_user_id uuid NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  action text NOT NULL CHECK (action IN ('SUSPENDED','REACTIVATED')),
  reason text NOT NULL CHECK (length(trim(reason)) BETWEEN 10 AND 1000),
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX admin_account_events_target_idx ON admin_account_events(target_user_id, created_at DESC);
COMMIT;
