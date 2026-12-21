-- TROC 3.62: per-account notification controls; security notices remain mandatory.
BEGIN;
CREATE TABLE notification_preferences (
  user_id uuid PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  messages_enabled boolean NOT NULL DEFAULT true,
  exchange_updates_enabled boolean NOT NULL DEFAULT true,
  community_updates_enabled boolean NOT NULL DEFAULT false,
  marketing_enabled boolean NOT NULL DEFAULT false,
  updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE notification_outbox DROP CONSTRAINT notification_outbox_status_check;
ALTER TABLE notification_outbox ADD CONSTRAINT notification_outbox_status_check
  CHECK (status IN ('PENDING','PROCESSING','RETRY','SENT','SUPPRESSED','DEAD'));
CREATE INDEX notification_preferences_updated_idx ON notification_preferences(updated_at);
COMMIT;
