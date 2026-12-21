-- TROC 2.9 — durable notification outbox and event-safe notification fan-out.
-- Apply manually after migrations 001–006.
BEGIN;

CREATE TABLE notification_outbox (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  event_type text NOT NULL,
  payload jsonb NOT NULL,
  status text NOT NULL DEFAULT 'PENDING' CHECK (status IN ('PENDING','PROCESSING','RETRY','SENT','DEAD')),
  attempts integer NOT NULL DEFAULT 0 CHECK (attempts >= 0),
  next_attempt_at timestamptz NOT NULL DEFAULT now(),
  last_error_code text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  sent_at timestamptz
);
CREATE INDEX notification_outbox_ready_idx
  ON notification_outbox(status, next_attempt_at, created_at)
  WHERE status IN ('PENDING','RETRY');

CREATE OR REPLACE FUNCTION enqueue_exchange_event_notifications()
RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  INSERT INTO notification_outbox(user_id,event_type,payload)
  SELECT ep.user_id, 'EXCHANGE_UPDATED',
         jsonb_build_object('exchangeId', NEW.exchange_id::text, 'eventId', NEW.id::text)
  FROM exchange_participants ep
  WHERE ep.exchange_id = NEW.exchange_id
    AND ep.user_id IS DISTINCT FROM NEW.actor_user_id;
  RETURN NEW;
END;
$$;

CREATE TRIGGER exchange_event_notification_fanout
AFTER INSERT ON exchange_events
FOR EACH ROW EXECUTE FUNCTION enqueue_exchange_event_notifications();

COMMIT;
