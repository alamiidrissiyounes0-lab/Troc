import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const sql = await readFile(new URL('../database/migrations/010_account_ownership_and_session_revocation.sql', import.meta.url), 'utf8');

test('migration refuses existing professional listing ownership conflicts', () => {
  assert.match(sql, /TROC_MIGRATION_010_OWNERSHIP_CONFLICT/);
  assert.match(sql, /l\.owner_user_id <> p\.owner_user_id/);
});

test('professional listing foreign key binds account and listing to the same owner', () => {
  assert.match(sql, /UNIQUE \(id, owner_user_id\)/);
  assert.match(sql, /FOREIGN KEY \(professional_account_id, owner_user_id\)/);
  assert.match(sql, /REFERENCES professional_accounts\(id, owner_user_id\)/);
});

test('inactive account status revokes all active sessions', () => {
  assert.match(sql, /NEW\.account_status <> 'ACTIVE'/);
  assert.match(sql, /UPDATE user_sessions/);
  assert.match(sql, /WHERE user_id = NEW\.id AND revoked_at IS NULL/);
  assert.match(sql, /AFTER UPDATE OF account_status ON users/);
});

test('migration adds an index for active session expiry cleanup', () => {
  assert.match(sql, /user_sessions_expiry_cleanup_idx/);
  assert.match(sql, /WHERE revoked_at IS NULL/);
});
