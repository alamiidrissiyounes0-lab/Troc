-- Every participant must confirm physical readiness before a collective exchange starts.
BEGIN;
ALTER TABLE exchange_participants ADD COLUMN ready_at timestamptz;
CREATE INDEX exchange_participants_readiness_idx ON exchange_participants(exchange_id) WHERE ready_at IS NOT NULL;
COMMIT;
