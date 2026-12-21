import test from 'node:test';
import assert from 'node:assert/strict';
import { createPostgresExchangeWorkflow } from '../src/repositories/postgres-exchange-workflow.js';

function fakePool({ member = true } = {}) {
  const calls = [];
  const client = {
    async query(sql, args = []) {
      calls.push({ sql, args });
      if (sql === 'BEGIN' || sql === 'COMMIT' || sql === 'ROLLBACK') return { rows: [], rowCount: 0 };
      if (sql.includes('SELECT state,expires_at FROM exchanges')) {
        return { rows: [{ state: 'NEGOTIATING', expires_at: '2000-01-01T00:00:00.000Z' }], rowCount: 1 };
      }
      if (sql.includes('SELECT consented_at FROM exchange_participants WHERE exchange_id=$1 AND user_id=$2')) {
        return { rows: member ? [{ '?column?': 1 }] : [], rowCount: member ? 1 : 0 };
      }
      if (sql.includes('SELECT user_id FROM exchange_participants')) {
        return { rows: [{ user_id: 'user-a' }, { user_id: 'user-b' }], rowCount: 2 };
      }
      if (sql.includes('user_blocks')) return { rows: [], rowCount: 0 };
      return { rows: [], rowCount: 0 };
    },
    release() { calls.push({ sql: 'RELEASE', args: [] }); }
  };
  return { calls, async connect() { return client; } };
}

test('expired consent releases reserved listings and reservation rows before cancelling', async () => {
  const pool = fakePool();
  const workflow = createPostgresExchangeWorkflow(pool);
  await assert.rejects(() => workflow.consentExchange('exchange-id', 'user-a', true), /EXCHANGE_EXPIRED/);
  const sql = pool.calls.map(call => call.sql);
  const memberCheck = sql.findIndex(value => value.includes('SELECT consented_at FROM exchange_participants WHERE exchange_id=$1 AND user_id=$2'));
  const releaseListings = sql.findIndex(value => value.includes("UPDATE listings l SET status='PUBLISHED'"));
  const releaseReservations = sql.findIndex(value => value.includes('DELETE FROM listing_reservations WHERE exchange_id=$1'));
  const cancelExchange = sql.findIndex(value => value.includes("UPDATE exchanges SET state='CANCELLED'"));
  const expirationEvent = sql.findIndex(value => value.includes("'EXCHANGE_EXPIRED'"));
  assert.ok(memberCheck > 0, 'participant identity must be checked');
  assert.ok(releaseListings > memberCheck, 'reserved listings must be released after authorization');
  assert.ok(releaseReservations > releaseListings, 'reservation rows must be removed');
  assert.ok(cancelExchange > releaseReservations, 'exchange must be cancelled after releasing inventory');
  assert.ok(expirationEvent > cancelExchange, 'expiration event must follow the state transition');
  assert.ok(sql.includes('COMMIT'));
  assert.equal(sql.some(value => value.includes('SET consented_at=COALESCE')), false);
});

test('a nonparticipant cannot trigger or be recorded as the actor of expiration', async () => {
  const pool = fakePool({ member: false });
  const workflow = createPostgresExchangeWorkflow(pool);
  await assert.rejects(() => workflow.consentExchange('exchange-id', 'intruder', true), /NOT_A_PARTICIPANT/);
  const sql = pool.calls.map(call => call.sql);
  assert.equal(sql.some(value => value.includes("UPDATE exchanges SET state='CANCELLED'")), false);
  assert.equal(sql.some(value => value.includes("'EXCHANGE_EXPIRED'")), false);
  assert.equal(sql.some(value => value.includes("UPDATE listings l SET status='PUBLISHED'")), false);
});

test('expired accepted exchange is cancelled instead of becoming ready or starting', async () => {
  const calls = [];
  const client = {
    async query(sql, args = []) {
      calls.push({ sql, args });
      if (sql === 'BEGIN' || sql === 'COMMIT' || sql === 'ROLLBACK') return { rows: [], rowCount: 0 };
      if (sql.includes('SELECT state,expires_at FROM exchanges')) return { rows: [{ state: 'ACCEPTED', expires_at: '2000-01-01T00:00:00.000Z' }], rowCount: 1 };
      if (sql.includes('SELECT ready_at FROM exchange_participants')) return { rows: [{ ready_at: null }], rowCount: 1 };
      return { rows: [], rowCount: 0 };
    },
    release() { calls.push({ sql: 'RELEASE', args: [] }); }
  };
  const workflow = createPostgresExchangeWorkflow({ async connect() { return client; } });
  await assert.rejects(() => workflow.startExchange('exchange-id', 'user-a'), /EXCHANGE_EXPIRED/);
  const sql = calls.map(call => call.sql);
  assert.ok(sql.some(value => value.includes("UPDATE exchanges SET state='CANCELLED'")));
  assert.ok(sql.some(value => value.includes("'EXCHANGE_EXPIRED'")));
  assert.equal(sql.some(value => value.includes('SET ready_at=COALESCE')), false);
  assert.ok(sql.includes('COMMIT'));
});
