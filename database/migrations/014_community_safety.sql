-- TROC 3.17 — signalements, blocages et revue administrative.
BEGIN;
CREATE TABLE user_blocks (
  blocker_user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  blocked_user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (blocker_user_id, blocked_user_id),
  CHECK (blocker_user_id <> blocked_user_id)
);
CREATE INDEX user_blocks_blocked_idx ON user_blocks(blocked_user_id, blocker_user_id);
CREATE TABLE user_reports (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  reporter_user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  target_type text NOT NULL CHECK (target_type IN ('LISTING','USER')),
  target_listing_id uuid REFERENCES listings(id) ON DELETE CASCADE,
  target_user_id uuid REFERENCES users(id) ON DELETE CASCADE,
  category text NOT NULL CHECK (category IN ('SCAM','PROHIBITED_CONTENT','HARASSMENT','SPAM','OTHER')),
  description varchar(2000) NOT NULL,
  status text NOT NULL DEFAULT 'PENDING' CHECK (status IN ('PENDING','REVIEWED','DISMISSED','ACTION_TAKEN')),
  created_at timestamptz NOT NULL DEFAULT now(),
  reviewed_at timestamptz,
  CHECK (length(trim(description)) BETWEEN 10 AND 2000),
  CHECK ((target_type='LISTING' AND target_listing_id IS NOT NULL AND target_user_id IS NULL) OR (target_type='USER' AND target_user_id IS NOT NULL AND target_listing_id IS NULL)),
  CHECK (target_user_id IS NULL OR target_user_id <> reporter_user_id)
);
CREATE UNIQUE INDEX user_reports_pending_listing_unique ON user_reports(reporter_user_id,target_listing_id,category) WHERE status='PENDING' AND target_type='LISTING';
CREATE UNIQUE INDEX user_reports_pending_user_unique ON user_reports(reporter_user_id,target_user_id,category) WHERE status='PENDING' AND target_type='USER';
CREATE INDEX user_reports_queue_idx ON user_reports(status, created_at);
CREATE INDEX user_reports_reporter_idx ON user_reports(reporter_user_id, created_at DESC);
CREATE TABLE user_report_events (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  report_id uuid NOT NULL REFERENCES user_reports(id) ON DELETE CASCADE,
  moderator_user_id uuid NOT NULL REFERENCES users(id),
  decision text NOT NULL CHECK (decision IN ('REVIEWED','DISMISSED','ACTION_TAKEN')),
  reason varchar(1000) NOT NULL CHECK (length(trim(reason)) BETWEEN 5 AND 1000),
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX user_report_events_report_idx ON user_report_events(report_id, created_at DESC);
COMMIT;
