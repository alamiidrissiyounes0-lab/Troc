-- TROC 3.63: durable in-app notification history, isolated by recipient.
BEGIN;
CREATE TABLE notification_inbox (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  outbox_id bigint NOT NULL UNIQUE REFERENCES notification_outbox(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  event_type text NOT NULL,
  payload jsonb NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  read_at timestamptz
);
CREATE INDEX notification_inbox_user_created_idx ON notification_inbox(user_id, created_at DESC, id DESC);
CREATE INDEX notification_inbox_unread_idx ON notification_inbox(user_id, created_at DESC) WHERE read_at IS NULL;
CREATE OR REPLACE FUNCTION copy_notification_to_inbox()
RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  INSERT INTO notification_inbox(outbox_id,user_id,event_type,payload,created_at)
  VALUES (NEW.id,NEW.user_id,NEW.event_type,NEW.payload,NEW.created_at)
  ON CONFLICT (outbox_id) DO NOTHING;
  RETURN NEW;
END;
$$;
CREATE TRIGGER notification_outbox_to_inbox
AFTER INSERT ON notification_outbox
FOR EACH ROW EXECUTE FUNCTION copy_notification_to_inbox();
COMMIT;
