-- TROC 3.132: durable audit trail for administrative free-loan dispute decisions.
BEGIN;
CREATE TABLE admin_free_loan_decisions (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  loan_id uuid NOT NULL REFERENCES free_loans(id) ON DELETE RESTRICT,
  admin_user_id uuid NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  decision text NOT NULL CHECK (decision IN ('RESUME_WORKFLOW','CLOSE_NOT_HANDED_OVER')),
  reason text NOT NULL CHECK (length(trim(reason)) BETWEEN 5 AND 500),
  previous_state text NOT NULL,
  resulting_state text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX admin_free_loan_decisions_created_idx ON admin_free_loan_decisions(created_at DESC, id DESC);
CREATE INDEX admin_free_loan_decisions_loan_idx ON admin_free_loan_decisions(loan_id, created_at DESC);
COMMIT;
