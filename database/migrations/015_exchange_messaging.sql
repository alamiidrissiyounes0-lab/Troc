-- TROC 3.29.0: private, exchange-scoped participant messaging.
BEGIN;

CREATE TABLE exchange_messages (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  exchange_id uuid NOT NULL,
  sender_user_id uuid NOT NULL,
  body varchar(4000) NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT exchange_messages_participant_fk
    FOREIGN KEY (exchange_id, sender_user_id)
    REFERENCES exchange_participants(exchange_id, user_id) ON DELETE CASCADE,
  CONSTRAINT exchange_messages_body_nonempty CHECK (length(btrim(body)) BETWEEN 1 AND 4000)
);

CREATE INDEX exchange_messages_timeline_idx
  ON exchange_messages(exchange_id, id DESC);

COMMIT;
