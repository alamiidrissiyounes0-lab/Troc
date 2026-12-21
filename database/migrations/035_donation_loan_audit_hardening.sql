-- TROC 3.173: align donation disputes, free-loan due dates and the unified admin journal.
BEGIN;

-- A dispute may be raised while a donation request is still pending.
ALTER TABLE donations
  DROP CONSTRAINT IF EXISTS donations_dispute_previous_state_check;
ALTER TABLE donations
  ADD CONSTRAINT donations_dispute_previous_state_check
  CHECK (
    dispute_previous_state IS NULL
    OR dispute_previous_state IN ('REQUESTED','ACCEPTED','HANDED_OVER')
  );

-- Enforce a future due date only when a free loan is created or its due date changes.
-- Existing loans are allowed to pass their due date naturally.
CREATE OR REPLACE FUNCTION enforce_free_loan_future_due_date()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    IF NEW.loan_due_at <= statement_timestamp() THEN
      RAISE EXCEPTION 'FREE_LOAN_DUE_DATE_MUST_BE_FUTURE'
        USING ERRCODE = '23514',
              CONSTRAINT = 'free_loans_loan_due_at_future_check';
    END IF;
  ELSIF NEW.loan_due_at IS DISTINCT FROM OLD.loan_due_at THEN
    IF NEW.loan_due_at <= statement_timestamp() THEN
      RAISE EXCEPTION 'FREE_LOAN_DUE_DATE_MUST_BE_FUTURE'
        USING ERRCODE = '23514',
              CONSTRAINT = 'free_loans_loan_due_at_future_check';
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS free_loans_future_due_date_guard ON free_loans;
CREATE TRIGGER free_loans_future_due_date_guard
  BEFORE INSERT OR UPDATE OF loan_due_at ON free_loans
  FOR EACH ROW
  EXECUTE FUNCTION enforce_free_loan_future_due_date();

-- Extend the read-only central journal with donation and service-loan decisions.
CREATE OR REPLACE VIEW admin_audit_journal AS
SELECT 'ACCOUNT'::text AS category, id::text AS event_id, target_user_id::text AS target_id,
       actor_user_id::text AS admin_user_id, action::text AS action, reason::text AS reason, created_at
FROM admin_account_events
UNION ALL
SELECT 'ROLE', id::text, target_user_id::text, actor_user_id::text, action::text, source::text, created_at
FROM admin_role_events
UNION ALL
SELECT 'PHOTO_MODERATION', id::text, photo_id::text, moderator_user_id::text, decision::text, reason::text, created_at
FROM listing_photo_moderation_events
UNION ALL
SELECT 'COMMUNITY_REPORT', id::text, report_id::text, moderator_user_id::text, decision::text, reason::text, created_at
FROM user_report_events
UNION ALL
SELECT 'FREE_LOAN', id::text, loan_id::text, admin_user_id::text, decision::text, reason::text, created_at
FROM admin_free_loan_decisions
UNION ALL
SELECT 'DONATION', id::text, id::text, resolved_by_user_id::text,
       resolution_decision::text, resolution_reason::text, resolved_at
FROM donations
WHERE resolved_at IS NOT NULL
UNION ALL
SELECT 'LOAN_FOR_SERVICE', id::text, loan_id::text, admin_user_id::text,
       decision::text, reason::text, created_at
FROM admin_loan_for_service_decisions;

COMMIT;
