import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

test('PostgreSQL free-loan adapter uses transactional listing claims, return release and event history', async () => {
  const source = await readFile(new URL('../src/repositories/postgres-free-loan-workflow.js', import.meta.url), 'utf8');
  const server = await readFile(new URL('../src/server.js', import.meta.url), 'utf8');
  const migration = await readFile(new URL('../database/migrations/029_free_loan.sql', import.meta.url), 'utf8');
  assert.match(source, /BEGIN/);
  assert.match(source, /FOR UPDATE/);
  assert.match(source, /listing_mode='LOAN_FREE'/);
  assert.match(source, /status='PUBLISHED'/);
  assert.match(source, /FREE_LOAN_UPDATED/);
  assert.match(source, /free_loan_events/);
  assert.match(server, /createPostgresFreeLoanWorkflow/);
  assert.match(migration, /CREATE TABLE free_loans/);
  assert.match(migration, /CREATE TABLE free_loan_events/);
});

test('PostgreSQL free-loan dispute queue is bounded and reads only open disputes with dispute event metadata', async () => {
  let captured;
  const pool = { async query(sql, values) { captured = { sql, values }; return { rows: [] }; }, async connect() { return { query: async () => ({ rows: [] }), release() {} }; } };
  const { createPostgresFreeLoanWorkflow } = await import('../src/repositories/postgres-free-loan-workflow.js');
  const repository = createPostgresFreeLoanWorkflow(pool);
  await repository.listAdminDisputedFreeLoans({ limit: 5000, offset: -5 });
  assert.match(captured.sql, /WHERE l\.state='DISPUTED'/);
  assert.match(captured.sql, /event_type='FREE_LOAN_DISPUTED'/);
  assert.match(captured.sql, /LIMIT \$1 OFFSET \$2/);
  assert.deepEqual(captured.values, [100, 0]);
});

test('free-loan notification payloads contain event metadata but never the private dispute reason', async () => {
  const source = await readFile(new URL('../src/repositories/postgres-free-loan-workflow.js', import.meta.url), 'utf8');
  assert.match(source, /'FREE_LOAN_UPDATED'/);
  assert.match(source, /'event',\$3::text,'actorUserId',\$4::text/);
  assert.doesNotMatch(source, /'reason',\s*reason/);
});

test('PostgreSQL admin decision journal uses parameterized filters and bounded pagination', async () => {
  let captured;
  const pool = { async query(sql, values) { captured = { sql, values }; return { rows: [] }; }, async connect() { return { query: async () => ({ rows: [] }), release() {} }; } };
  const { createPostgresFreeLoanWorkflow } = await import('../src/repositories/postgres-free-loan-workflow.js');
  const repository = createPostgresFreeLoanWorkflow(pool);
  await repository.listAdminFreeLoanDecisions({ adminUserId:'admin-id', decision:'RESUME_WORKFLOW', from:'2026-01-01T00:00:00Z', to:'2026-12-31T23:59:59Z', limit:5000, offset:-10 });
  assert.match(captured.sql, /admin_user_id=\$1/);
  assert.match(captured.sql, /decision=\$2/);
  assert.match(captured.sql, /created_at >= \$3::timestamptz/);
  assert.match(captured.sql, /created_at <= \$4::timestamptz/);
  assert.match(captured.sql, /LIMIT \$5 OFFSET \$6/);
  assert.deepEqual(captured.values, ['admin-id','RESUME_WORKFLOW','2026-01-01T00:00:00Z','2026-12-31T23:59:59Z',100,0]);
});
