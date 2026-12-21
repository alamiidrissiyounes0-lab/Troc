import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createPostgresCommunityRepository } from '../src/repositories/postgres-community-repository.js';

function poolFor(rowsBySql = []) {
  const calls = [];
  const client = {
    async query(sql, args) {
      calls.push({ sql, args });
      const match = rowsBySql.find(([fragment]) => sql.includes(fragment));
      return match ? match[1] : { rows: [], rowCount: 0 };
    },
    release() { calls.push({ sql: 'RELEASE' }); }
  };
  return { calls, async connect() { return client; }, async query(sql, args) { calls.push({ sql, args }); return { rows: [] }; } };
}

test('PostgreSQL block acquires shared pair lock before inserting and commits atomically', async () => {
  const pool = poolFor([['INSERT INTO user_blocks', { rows: [{ blocked_user_id: 'u2', created_at: 'now' }] }]]);
  const result = await createPostgresCommunityRepository(pool).blockUser('u1', 'u2');
  assert.equal(result.blockedUserId, 'u2');
  const lockIndex = pool.calls.findIndex(x => x.sql.includes('pg_advisory_xact_lock'));
  const insertIndex = pool.calls.findIndex(x => x.sql.includes('INSERT INTO user_blocks'));
  assert.ok(lockIndex > pool.calls.findIndex(x => x.sql === 'BEGIN'));
  assert.ok(insertIndex > lockIndex);
  assert.equal(pool.calls.at(-2).sql, 'COMMIT');
});

test('PostgreSQL unblock uses the same pair lock before deleting', async () => {
  const pool = poolFor([['DELETE FROM user_blocks', { rows: [], rowCount: 1 }]]);
  const result = await createPostgresCommunityRepository(pool).unblockUser('u2', 'u1');
  assert.equal(result, true);
  const lock = pool.calls.findIndex(x => x.sql.includes('pg_advisory_xact_lock'));
  const deletion = pool.calls.findIndex(x => x.sql.includes('DELETE FROM user_blocks'));
  assert.ok(lock >= 0 && deletion > lock);
  assert.deepEqual(pool.calls[lock].args, ['u1:u2']);
});


test('PostgreSQL exchange creation and revision acquire listing row locks in stable ID order', () => {
  const source = readFileSync(new URL('../src/repositories/postgres-exchange-workflow.js', import.meta.url), 'utf8');
  const lockQueries = source.match(/SELECT id, owner_user_id, status, listing_mode FROM listings WHERE id = ANY\(\$1::uuid\[\]\) ORDER BY id FOR UPDATE|SELECT id,owner_user_id,status,listing_mode FROM listings WHERE id=ANY\(\$1::uuid\[\]\) ORDER BY id FOR UPDATE/g) ?? [];
  assert.equal(lockQueries.length, 2, 'both initial creation and revision must lock listing rows in ID order');
  assert.match(source, /const listingIds = assignments\.map\(x => x\.listingId\)\.sort\(\)/);
  assert.match(source, /SELECT id FROM users WHERE id=ANY\(\$1::uuid\[\]\) AND account_status='ACTIVE' FOR SHARE/);
  assert.match(source, /SELECT id FROM users WHERE id=ANY\(\$1::uuid\[\]\) AND account_status='ACTIVE'/);
  assert.match(source, /const listingIds = routedAssignments\.map\(a=>a\.listingId\)\.sort\(\)/);
  assert.match(source, /LISTING_MODE_NOT_EXCHANGE/);
});
