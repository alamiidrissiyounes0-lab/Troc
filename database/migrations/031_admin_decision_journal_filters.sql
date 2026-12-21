-- TROC 3.133: support indexed filtering of the administrative decision journal.
BEGIN;
CREATE INDEX admin_free_loan_decisions_admin_created_idx
  ON admin_free_loan_decisions(admin_user_id, created_at DESC, id DESC);
CREATE INDEX admin_free_loan_decisions_decision_created_idx
  ON admin_free_loan_decisions(decision, created_at DESC, id DESC);
COMMIT;
