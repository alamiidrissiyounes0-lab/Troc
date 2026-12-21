-- TROC 3.56 — audit of privileged role bootstrap operations.
BEGIN;
CREATE TABLE admin_role_events (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  target_user_id uuid NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  actor_user_id uuid REFERENCES users(id) ON DELETE RESTRICT,
  action text NOT NULL CHECK (action IN ('BOOTSTRAP_GRANTED','ROLE_GRANTED','ROLE_REVOKED')),
  source text NOT NULL CHECK (length(trim(source)) BETWEEN 3 AND 80),
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX admin_role_events_target_idx ON admin_role_events(target_user_id, created_at DESC);
COMMIT;
