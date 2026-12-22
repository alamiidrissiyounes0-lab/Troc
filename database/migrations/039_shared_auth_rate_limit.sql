-- Shared, atomic authentication throttling across serverless instances.
CREATE TABLE IF NOT EXISTS auth_rate_limit_buckets (
  key_hash char(64) PRIMARY KEY,
  attempts integer NOT NULL CHECK (attempts >= 1),
  reset_at timestamptz NOT NULL,
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS auth_rate_limit_buckets_reset_at_idx ON auth_rate_limit_buckets(reset_at);
