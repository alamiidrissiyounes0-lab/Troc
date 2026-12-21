import test from 'node:test';
import assert from 'node:assert/strict';
import { createPostgresRepository } from '../src/repositories/postgres-repository.js';

function fakePool({ failAt } = {}) {
  const calls = [];
  const response = (sql) => {
    if (sql.includes('FROM exchanges WHERE')) return { rows: [{ id: 'x1', initiator_user_id: 'u1', state: 'PROPOSED', exchange_type: 'DIRECT', terms: null, expires_at: null, created_at: 'a', updated_at: 'b' }] };
    if (sql.includes('FROM exchange_participants')) return { rows: [{ user_id: 'u1', participant_order: 1, consented_at: null, completion_confirmed_at: null }] };
    if (sql.includes('FROM exchange_events')) return { rows: [] };
    if (sql.includes('UPDATE exchanges')) return { rows: [{ id: 'x1', state: 'NEGOTIATING', updated_at: 'now' }] };
    return { rows: [] };
  };
  const client = {
    async query(sql, args) { calls.push({ sql, args }); if (failAt && sql.includes(failAt)) throw new Error('DB_FAILURE'); return response(sql); },
    release() { calls.push({ sql: 'RELEASE' }); }
  };
  return { calls, async query(sql, args) { calls.push({ sql, args }); return response(sql); }, async connect() { return client; } };
}

test('rejects an invalid pool', () => assert.throws(() => createPostgresRepository({}), /pool/i));
test('loads exchange with participants and event history', async () => {
  const pool = fakePool(); const repo = createPostgresRepository(pool);
  const exchange = await repo.getExchange('x1');
  assert.equal(exchange.id, 'x1'); assert.equal(exchange.participants[0].userId, 'u1');
  assert.equal(pool.calls.length, 3);
});
test('returns null for an unknown exchange', async () => {
  const pool = fakePool(); pool.query = async () => ({ rows: [] });
  assert.equal(await createPostgresRepository(pool).getExchange('missing'), null);
});
test('saves state and event in one transaction', async () => {
  const pool = fakePool(); const repo = createPostgresRepository(pool);
  const result = await repo.saveExchange({ id: 'x1', state: 'NEGOTIATING', updatedAt: 'now', events: [{ type: 'STATE_CHANGED', actorId: 'u1', state: 'NEGOTIATING' }] });
  assert.equal(result.state, 'NEGOTIATING');
  assert.deepEqual(pool.calls.map(c => c.sql), ['BEGIN', 'UPDATE exchanges SET state = $2, updated_at = $3\n           WHERE id = $1 RETURNING id, state, updated_at', 'INSERT INTO exchange_events(exchange_id, actor_user_id, event_type, event_data)\n             VALUES ($1, $2, $3, $4::jsonb)', 'COMMIT', 'RELEASE']);
});
test('rolls back when event persistence fails', async () => {
  const pool = fakePool({ failAt: 'INSERT INTO exchange_events' });
  await assert.rejects(() => createPostgresRepository(pool).saveExchange({ id: 'x1', state: 'NEGOTIATING', updatedAt: 'now', events: [{ type: 'STATE_CHANGED', actorId: 'u1', state: 'NEGOTIATING' }] }), /DB_FAILURE/);
  assert.ok(pool.calls.some(c => c.sql === 'ROLLBACK'));
  assert.equal(pool.calls.at(-1).sql, 'RELEASE');
});
