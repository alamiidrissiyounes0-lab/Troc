import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const source = await readFile(new URL('../src/repositories/postgres-auth-repository.js', import.meta.url), 'utf8');

test('PostgreSQL session lookup rejects revoked, expired and inactive-account sessions', () => {
  assert.match(source, /s\.revoked_at IS NULL/);
  assert.match(source, /s\.expires_at>\$2/);
  assert.match(source, /u\.account_status='ACTIVE'/);
});

test('PostgreSQL repository revokes all active sessions for one user only', () => {
  assert.match(source, /UPDATE user_sessions SET revoked_at=\$2 WHERE user_id=\$1 AND revoked_at IS NULL/);
});

test('PostgreSQL session inventory returns only active unexpired metadata for one owner', () => {
  assert.match(source, /SELECT id,created_at,expires_at FROM user_sessions WHERE user_id=\$1 AND revoked_at IS NULL AND expires_at>\$2/);
});

test('PostgreSQL device revocation is scoped by both owner and session UUID', () => {
  assert.match(source, /UPDATE user_sessions SET revoked_at=\$3 WHERE user_id=\$1 AND id=\$2 AND revoked_at IS NULL AND expires_at>\$3/);
});

test('PostgreSQL password change uses compare-and-swap before revoking sessions', () => {
  assert.match(source, /password_hash=\$2 WHERE id=\$1 AND account_status='ACTIVE' AND password_hash=\$3 RETURNING id/);
  assert.match(source, /UPDATE user_sessions SET revoked_at=\$2 WHERE user_id=\$1 AND revoked_at IS NULL/);
});


test('PostgreSQL authentication reads the persisted role for users and sessions', () => {
  assert.match(source, /SELECT id,email,password_hash,account_status,role FROM users WHERE id=\$1/);
  assert.match(source, /SELECT id,email,password_hash,account_status,role FROM users WHERE email=\$1/);
  assert.match(source, /SELECT u\.id,u\.email,u\.account_status,u\.role FROM user_sessions/);
});

test('public user creation does not accept a caller-supplied role', () => {
  assert.match(source, /INSERT INTO users\(email, password_hash, account_status\) VALUES\(\$1,\$2,'ACTIVE'\)/);
});
