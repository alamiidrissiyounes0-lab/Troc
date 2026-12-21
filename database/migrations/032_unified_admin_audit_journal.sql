-- TROC 3.133: unified read-only projection of existing privileged decisions.
BEGIN;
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
FROM admin_free_loan_decisions;
CREATE INDEX IF NOT EXISTS admin_account_events_created_idx ON admin_account_events(created_at DESC, id DESC);
CREATE INDEX IF NOT EXISTS admin_role_events_created_idx ON admin_role_events(created_at DESC, id DESC);
CREATE INDEX IF NOT EXISTS listing_photo_moderation_events_created_idx ON listing_photo_moderation_events(created_at DESC, id DESC);
CREATE INDEX IF NOT EXISTS user_report_events_created_idx ON user_report_events(created_at DESC, id DESC);
COMMIT;
