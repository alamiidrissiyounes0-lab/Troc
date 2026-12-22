import test from 'node:test';
import assert from 'node:assert/strict';
import { createPostgresLoginRateLimiter } from '../src/security/postgres-login-rate-limiter.js';

test('PostgreSQL limiter reserves attempts atomically and blocks after the configured maximum', async () => {
  let attempts = 0;
  let deleted = false;
  const pool = { async query(sql, params) {
    if (sql.includes('INSERT INTO auth_rate_limit_buckets')) {
      attempts = Math.min(attempts + 1, params[2] + 1);
      return { rows: [{ attempts, reset_at: new Date(Date.now() + 60_000).toISOString() }] };
    }
    if (sql.startsWith('DELETE')) { deleted = true; return { rows: [] }; }
    throw new Error('UNEXPECTED_QUERY');
  }};
  const limiter = createPostgresLoginRateLimiter({ pool, maxAttempts: 2 });
  assert.equal((await limiter.check('user@example.com', 'ip')).allowed, true);
  assert.equal((await limiter.check('user@example.com', 'ip')).allowed, true);
  assert.equal((await limiter.check('user@example.com', 'ip')).allowed, false);
  await limiter.reset((await limiter.check('other@example.com', 'ip')).key);
  assert.equal(deleted, true);
});

test('PostgreSQL limiter hashes identity and source before persistence', async () => {
  let params;
  const pool = { async query(_sql, values) { params = values; return { rows: [{ attempts: 1, reset_at: new Date(Date.now()+60_000).toISOString() }] }; }};
  const limiter = createPostgresLoginRateLimiter({ pool });
  await limiter.check('private@example.com', '203.0.113.4');
  assert.match(params[0], /^[a-f0-9]{64}$/);
  assert.equal(JSON.stringify(params).includes('private@example.com'), false);
  assert.equal(JSON.stringify(params).includes('203.0.113.4'), false);
});
