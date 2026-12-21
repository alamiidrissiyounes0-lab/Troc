import test from 'node:test';
import assert from 'node:assert/strict';
import { createPostgresSwapFeedbackRepository } from '../src/repositories/postgres-swap-feedback.js';

test('PostgreSQL SWAP feedback is scoped to the member and published exchange listings', async () => {
  const calls = [];
  const pool = { async query(sql, params) { calls.push({ sql, params }); return { rows: [{ listing_id: 'listing-2', feedback: 'INTERESTED', updated_at: new Date('2026-12-19T00:00:00Z') }] }; } };
  const repository = createPostgresSwapFeedbackRepository(pool);
  const saved = await repository.setSwapFeedback({ userId: 'user-1', listingId: 'listing-2', feedback: 'INTERESTED' });
  assert.equal(saved.listingId, 'listing-2');
  assert.match(calls[0].sql, /owner_user_id<>\$1/);
  assert.match(calls[0].sql, /status='PUBLISHED'/);
  assert.match(calls[0].sql, /listing_mode='EXCHANGE'/);
  assert.deepEqual(calls[0].params, ['user-1', 'listing-2', 'INTERESTED']);
});

test('PostgreSQL SWAP feedback rejects unsupported values before querying', async () => {
  let queried = false;
  const repository = createPostgresSwapFeedbackRepository({ async query() { queried = true; return { rows: [] }; } });
  await assert.rejects(repository.setSwapFeedback({ userId: 'user-1', listingId: 'listing-2', feedback: 'AUTO_ACCEPT' }), /INVALID_SWAP_FEEDBACK/);
  assert.equal(queried, false);
});
