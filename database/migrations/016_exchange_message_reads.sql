-- TROC 3.32.0: per-participant read receipts for private exchange messages.
BEGIN;

CREATE UNIQUE INDEX exchange_messages_exchange_id_id_unique
  ON exchange_messages(exchange_id, id);

CREATE TABLE exchange_message_reads (
  exchange_id uuid NOT NULL,
  message_id bigint NOT NULL,
  user_id uuid NOT NULL,
  read_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (message_id, user_id),
  CONSTRAINT exchange_message_reads_message_fk
    FOREIGN KEY (exchange_id, message_id)
    REFERENCES exchange_messages(exchange_id, id) ON DELETE CASCADE,
  CONSTRAINT exchange_message_reads_participant_fk
    FOREIGN KEY (exchange_id, user_id)
    REFERENCES exchange_participants(exchange_id, user_id) ON DELETE CASCADE
);

CREATE INDEX exchange_message_reads_user_timeline_idx
  ON exchange_message_reads(exchange_id, user_id, read_at DESC);

COMMIT;
