-- TROC 2.4 — Authentification et sessions. À exécuter sur une base de développement dédiée.
BEGIN;
ALTER TABLE users ALTER COLUMN password_hash SET NOT NULL;
CREATE TABLE user_sessions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  token_hash char(64) NOT NULL UNIQUE,
  expires_at timestamptz NOT NULL,
  revoked_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  CHECK (expires_at > created_at)
);
CREATE INDEX user_sessions_active_idx ON user_sessions(user_id, expires_at) WHERE revoked_at IS NULL;
COMMIT;
