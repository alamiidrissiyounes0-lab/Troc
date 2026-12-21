-- Preserve the pre-dispute state so later administration can resume safely.
BEGIN;
ALTER TABLE loans_for_service ADD COLUMN dispute_previous_state text;
ALTER TABLE loans_for_service ADD CONSTRAINT loans_for_service_dispute_previous_state_check
  CHECK (dispute_previous_state IS NULL OR dispute_previous_state IN ('REQUESTED','ACCEPTED','ITEM_HANDED_OVER','ITEM_RETURNED_PENDING_CONFIRMATION','ITEM_RETURNED','SERVICE_REPORTED'));
COMMIT;
