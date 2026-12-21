-- TROC 3.4: enforce professional listing ownership and revoke sessions
-- immediately when an account is suspended or closed.
BEGIN;

DO $$
BEGIN
  IF EXISTS (
    SELECT 1
    FROM listings l
    JOIN professional_accounts p ON p.id = l.professional_account_id
    WHERE l.owner_user_id <> p.owner_user_id
  ) THEN
    RAISE EXCEPTION 'TROC_MIGRATION_010_OWNERSHIP_CONFLICT: resolve professional listing ownership before migrating';
  END IF;
END;
$$;

-- Composite target guarantees that a professional listing belongs to the
-- same user who owns the referenced professional account.
ALTER TABLE professional_accounts
  ADD CONSTRAINT professional_accounts_id_owner_unique UNIQUE (id, owner_user_id);
ALTER TABLE listings
  DROP CONSTRAINT IF EXISTS listings_professional_account_id_fkey;
ALTER TABLE listings
  ADD CONSTRAINT listings_professional_account_owner_fkey
  FOREIGN KEY (professional_account_id, owner_user_id)
  REFERENCES professional_accounts(id, owner_user_id)
  ON UPDATE RESTRICT ON DELETE RESTRICT;

-- Existing sessions are invalidated as soon as an account leaves ACTIVE.
CREATE OR REPLACE FUNCTION troc_revoke_sessions_for_inactive_account()
RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF NEW.account_status IS DISTINCT FROM OLD.account_status
     AND NEW.account_status <> 'ACTIVE' THEN
    UPDATE user_sessions
       SET revoked_at = COALESCE(revoked_at, now())
     WHERE user_id = NEW.id AND revoked_at IS NULL;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS users_revoke_sessions_on_inactive ON users;
CREATE TRIGGER users_revoke_sessions_on_inactive
AFTER UPDATE OF account_status ON users
FOR EACH ROW EXECUTE FUNCTION troc_revoke_sessions_for_inactive_account();

CREATE INDEX IF NOT EXISTS user_sessions_expiry_cleanup_idx
  ON user_sessions(expires_at)
  WHERE revoked_at IS NULL;

COMMIT;
