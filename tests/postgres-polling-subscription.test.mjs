import test from 'node:test';
import assert from 'node:assert/strict';
import { createPostgresPollingMessageSubscription } from '../src/deployment/postgres-polling-subscription.js';

function makePool({ highWater = '10', messages = [] } = {}) {
  const queries = [];
  return {
    queries,
    async query(sql, params) {
      queries.push({ sql, params });
      // The polling query also contains an EXISTS subquery against participants.
      if (sql.includes('FROM exchange_messages m')) {
        return { rows: messages.filter(row => BigInt(row.messageId) > BigInt(params[1])).slice(0, params[3]) };
      }
      if (sql.includes('FROM exchange_participants ep')) return { rows: [{ ok: 1 }] };
      if (sql.includes('COALESCE(MAX(id)')) return { rows: [{ id: highWater }] };
      if (sql.includes('FROM exchanges')) return { rows: [{ id: 'exchange-1' }] };
      throw new Error('UNEXPECTED_QUERY');
    }
  };
}

test('polling subscription starts after the high-water mark and preserves message order', async () => {
  const messages = [
    { messageId: '11', exchangeId: 'exchange-1', senderUserId: 'user-2' },
    { messageId: '12', exchangeId: 'exchange-1', senderUserId: 'user-3' }
  ];
  const pool = makePool({ highWater: '10', messages });
  const received = [];
  const subscribe = createPostgresPollingMessageSubscription({ pool, intervalMs: 250 });
  const unsubscribe = await subscribe('exchange-1', 'user-1', event => received.push(event));
  await new Promise(resolve => setTimeout(resolve, 300));
  await unsubscribe();
  assert.deepEqual(received.map(event => event.messageId), ['11', '12']);
  assert.equal(pool.queries.some(query => query.sql.includes('LISTEN')), false);
});

test('polling subscription stops querying after cancellation', async () => {
  const pool = makePool({ highWater: '0' });
  const subscribe = createPostgresPollingMessageSubscription({ pool, intervalMs: 250 });
  const unsubscribe = await subscribe('exchange-1', 'user-1', () => {});
  await unsubscribe();
  const queryCountAtClose = pool.queries.length;
  await new Promise(resolve => setTimeout(resolve, 300));
  assert.equal(pool.queries.length, queryCountAtClose);
});

test('polling subscription rejects non-participants', async () => {
  const pool = {
    async query(sql) {
      if (sql.includes('FROM exchange_participants ep')) return { rows: [] };
      if (sql.includes('FROM exchanges')) return { rows: [{ id: 'exchange-1' }] };
      throw new Error('UNEXPECTED_QUERY');
    }
  };
  const subscribe = createPostgresPollingMessageSubscription({ pool, intervalMs: 250 });
  await assert.rejects(() => subscribe('exchange-1', 'intruder', () => {}), /NOT_A_PARTICIPANT/);
});
