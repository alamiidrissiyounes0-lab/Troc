import test from 'node:test';
import assert from 'node:assert/strict';
import { createPostgresExchangeMaintenance } from '../src/repositories/postgres-exchange-maintenance.js';

function poolWith(result = { rows: [], rowCount: 0 }) {
  const calls = [];
  return { calls, async query(sql, args) { calls.push({ sql, args }); return result; } };
}

test('notification claim reclaims expired processing leases and uses SKIP LOCKED', async () => {
  const pool = poolWith({ rows: [{ id: 7, attempts: 2 }], rowCount: 1 });
  const repo = createPostgresExchangeMaintenance(pool);
  const rows = await repo.claimNotificationOutbox({ limit: 999, workerId: 'worker-a', leaseSeconds: 10 });
  assert.equal(rows[0].id, 7);
  assert.match(pool.calls[0].sql, /n.status='PROCESSING' AND n.lease_expires_at <= now\(\)/);
  assert.match(pool.calls[0].sql, /FOR UPDATE OF n SKIP LOCKED/);
  assert.deepEqual(pool.calls[0].args, [200, 'worker-a', 30]);
});

test('notification completion is fenced by worker ownership', async () => {
  const pool = poolWith({ rows: [], rowCount: 0 });
  const repo = createPostgresExchangeMaintenance(pool);
  assert.equal(await repo.completeNotificationOutbox(7, 'worker-b'), false);
  assert.match(pool.calls[0].sql, /locked_by=\$2/);
  assert.deepEqual(pool.calls[0].args, [7, 'worker-b']);
});

test('retry releases lease and bounds error code', async () => {
  const pool = poolWith({ rows: [], rowCount: 1 });
  const repo = createPostgresExchangeMaintenance(pool);
  assert.equal(await repo.retryNotificationOutbox(9, 'E'.repeat(100), 'worker-a'), true);
  assert.match(pool.calls[0].sql, /lease_expires_at=NULL/);
  assert.equal(pool.calls[0].args[1].length, 80);
  assert.equal(pool.calls[0].args[2], 'worker-a');
});

test('notification claim only selects active recipients', async () => {
  const pool = poolWith({ rows: [], rowCount: 0 });
  const repo = createPostgresExchangeMaintenance(pool);
  await repo.claimNotificationOutbox({ limit: 5, workerId: 'worker-active' });
  assert.match(pool.calls[0].sql, /JOIN users u ON u\.id=n\.user_id AND u\.account_status='ACTIVE'/);
  assert.match(pool.calls[0].sql, /FOR UPDATE OF n SKIP LOCKED/);
});

test('notification recipient status is checked and suspended deliveries are deferred', async () => {
  const pool = poolWith({ rows: [], rowCount: 0 });
  const repo = createPostgresExchangeMaintenance(pool);
  assert.equal(await repo.isNotificationRecipientActive('u1'), false);
  assert.match(pool.calls[0].sql, /account_status='ACTIVE'/);
  assert.equal(await repo.deferNotificationOutbox(7, 'worker-a', 30), false);
  assert.match(pool.calls[1].sql, /attempts=GREATEST\(attempts-1,0\)/);
  assert.deepEqual(pool.calls[1].args, [7, 'worker-a', 60]);
});
