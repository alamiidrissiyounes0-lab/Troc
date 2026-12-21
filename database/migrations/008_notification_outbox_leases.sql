-- TROC 3.1: leases make claimed notifications recoverable after worker crashes.
BEGIN;
ALTER TABLE notification_outbox
  ADD COLUMN IF NOT EXISTS locked_by text,
  ADD COLUMN IF NOT EXISTS lease_expires_at timestamptz;

CREATE INDEX IF NOT EXISTS notification_outbox_expired_lease_idx
  ON notification_outbox(lease_expires_at)
  WHERE status = 'PROCESSING';

-- A PROCESSING row whose lease expired can be reclaimed by another worker.
COMMIT;
