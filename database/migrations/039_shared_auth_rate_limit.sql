-- Shared, atomic authentication throttling across serverless instances.
BEGIN;
CREATE TABLE IF NOT EXISTS auth_rate_limit_buckets (
  key_hash char(64) PRIMARY KEY,
  attempts integer NOT NULL CHECK (attempts >= 1),
  reset_at timestamptz NOT NULL,
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS auth_rate_limit_buckets_reset_at_idx ON auth_rate_limit_buckets(reset_at);
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'troc_app') THEN
    EXECUTE 'GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.auth_rate_limit_buckets TO troc_app';
  END IF;
END $$;
COMMIT;
