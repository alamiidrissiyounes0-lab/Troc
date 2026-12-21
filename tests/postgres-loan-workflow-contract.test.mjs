import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createPostgresLoanWorkflow } from '../src/repositories/postgres-loan-workflow.js';

const migration = await readFile(new URL('../database/migrations/025_loan_for_service.sql', import.meta.url), 'utf8');
const server = await readFile(new URL('../src/server.js', import.meta.url), 'utf8');

test('PostgreSQL loan migration persists contracts and immutable event history', () => {
  assert.match(migration, /CREATE TABLE loans_for_service/);
  assert.match(migration, /CREATE TABLE loan_for_service_events/);
  assert.match(migration, /REFERENCES listings\(id\)/);
  assert.match(migration, /REFERENCES users\(id\)/);
  assert.match(migration, /CHECK \(service_due_at >= loan_due_at\)/);
});

test('PostgreSQL server composes the persistent loan workflow adapter', () => {
  assert.match(server, /createPostgresLoanWorkflow\(pool\)/);
  assert.match(server, /\.\.\.loans/);
});

test('PostgreSQL loan adapter requires a transactional pool', () => {
  assert.throws(() => createPostgresLoanWorkflow({ query() {} }), /pool is required/);
});

test('loan acceptance uses a conditional listing reservation inside a transaction', async () => {
  const statements=[];
  const pool={
    query:async(sql)=>{ statements.push(sql); return {rows:[]}; },
    connect:async()=>({
      query:async(sql)=>{
        statements.push(sql);
        if (sql.includes('SELECT * FROM loans_for_service')) return {rows:[{id:'loan-1',listing_id:'listing-1',lender_user_id:'lender',borrower_user_id:'borrower',service_description:'Aider à déménager une armoire',loan_due_at:'2030-01-03T12:00:00Z',service_due_at:'2030-01-05T12:00:00Z',state:'REQUESTED',created_at:'2030-01-01T00:00:00Z'}]};
        if (sql.includes("UPDATE listings SET status='RESERVED'")) return {rows:[{id:'listing-1'}]};
        if (sql.includes('SELECT l.id,l.listing_id')) return {rows:[]};
        if (sql.includes('SELECT actor_user_id,event_type')) return {rows:[]};
        return {rows:[]};
      }, release(){}
    })
  };
  const repo=createPostgresLoanWorkflow(pool);
  await repo.actOnLoan('loan-1','lender','ACCEPT');
  assert.ok(statements.some(s=>s==='BEGIN'));
  assert.ok(statements.some(s=>s.includes('FOR UPDATE')));
  assert.ok(statements.some(s=>s.includes("status='RESERVED'") && s.includes("status='PUBLISHED'")));
  assert.ok(statements.some(s=>s==='COMMIT'));
});

test('loan request and lifecycle actions enqueue durable notifications inside workflow transactions', async () => { const source=await readFile(new URL('../src/repositories/postgres-loan-workflow.js',import.meta.url),'utf8'); assert.equal((source.match(/INSERT INTO notification_outbox/g)||[]).length,3); assert.match(source,/LOAN_REQUESTED/); assert.match(source,/event\.type/); assert.match(source,/await client\.query\('COMMIT'\)/); });


test('loan workflow persists pre-dispute state for later safe resolution', async () => {
 const source=await readFile(new URL('../src/repositories/postgres-loan-workflow.js',import.meta.url),'utf8');
 assert.match(source,/dispute_previous_state=\$9/);
 assert.match(source,/dispute_previous_state/);
 const migration=await readFile(new URL('../database/migrations/028_loan_dispute_context.sql',import.meta.url),'utf8');
 assert.match(migration,/ADD COLUMN dispute_previous_state/);
});

test('PostgreSQL service-loan dispute administration is transactional and auditable', async () => {
 const source=await readFile(new URL('../src/repositories/postgres-loan-workflow.js',import.meta.url),'utf8');
 assert.match(source,/async listAdminDisputedLoans/);
 assert.match(source,/async resolveAdminLoanDispute/);
 assert.match(source,/admin_loan_for_service_decisions/);
 assert.match(source,/event\.type/);
 const migration=await readFile(new URL('../database/migrations/034_admin_service_loan_decisions.sql',import.meta.url),'utf8');
 assert.match(migration,/CREATE TABLE admin_loan_for_service_decisions/);
 assert.match(migration,/CLOSE_BEFORE_HANDOVER/);
});
