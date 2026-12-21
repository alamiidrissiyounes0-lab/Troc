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


function disputedLoanRow(previousState='ACCEPTED') {
  return {
    id:'loan-dispute-1', listing_id:'listing-1', lender_user_id:'lender-1',
    borrower_user_id:'borrower-1', service_description:'Aider à déménager une armoire',
    loan_due_at:'2030-01-03T12:00:00Z', service_due_at:'2030-01-05T12:00:00Z',
    state:'DISPUTED', dispute_reason:'Désaccord sur les modalités du prêt',
    dispute_previous_state:previousState, created_at:'2030-01-01T00:00:00Z'
  };
}

function disputeResolutionPool({ listingReleaseFails=false, journalInsertFails=false }={}) {
  const statements=[];
  const client={
    async query(sql) {
      statements.push(sql);
      if (sql.includes('SELECT * FROM loans_for_service')) return {rows:[disputedLoanRow()]};
      if (sql.includes('SELECT actor_user_id,event_type,reason,created_at')) return {rows:[{
        actor_user_id:'borrower-1',event_type:'LOAN_DISPUTED',reason:'Désaccord',
        created_at:'2030-01-02T00:00:00Z'
      }]};
      if (sql.includes("UPDATE listings SET status='PUBLISHED'")) {
        return {rows:listingReleaseFails?[]:[{id:'listing-1'}]};
      }
      if (sql.includes('INSERT INTO admin_loan_for_service_decisions')) {
        if (journalInsertFails) throw new Error('JOURNAL_WRITE_FAILED');
        return {rows:[]};
      }
      return {rows:[]};
    },
    release() { statements.push('RELEASE'); }
  };
  return {statements,pool:{query:client.query.bind(client),connect:async()=>client}};
}

test('admin dispute resolution rolls back when the reserved listing cannot be released', async () => {
  const {pool,statements}=disputeResolutionPool({listingReleaseFails:true});
  const repo=createPostgresLoanWorkflow(pool);
  await assert.rejects(
    repo.resolveAdminLoanDispute('loan-dispute-1','admin-1','CLOSE_BEFORE_HANDOVER','Clôture après vérification'),
    /LOAN_LISTING_NOT_RELEASABLE/
  );
  assert.ok(statements.includes('BEGIN'));
  assert.ok(statements.includes('ROLLBACK'));
  assert.ok(!statements.includes('COMMIT'));
  assert.ok(!statements.some(s=>s.includes('INSERT INTO admin_loan_for_service_decisions')));
});

test('admin dispute resolution rolls back listing release when the decision journal fails', async () => {
  const {pool,statements}=disputeResolutionPool({journalInsertFails:true});
  const repo=createPostgresLoanWorkflow(pool);
  await assert.rejects(
    repo.resolveAdminLoanDispute('loan-dispute-1','admin-1','CLOSE_BEFORE_HANDOVER','Clôture après vérification'),
    /JOURNAL_WRITE_FAILED/
  );
  assert.ok(statements.some(s=>s.includes("UPDATE listings SET status='PUBLISHED'")));
  assert.ok(statements.some(s=>s.includes('INSERT INTO admin_loan_for_service_decisions')));
  assert.ok(statements.includes('ROLLBACK'));
  assert.ok(!statements.includes('COMMIT'));
});


test('concurrent admin dispute resolutions serialize and only one decision is committed', async () => {
  let row = disputedLoanRow('ACCEPTED');
  let lockTail = Promise.resolve();
  let decisionWrites = 0;
  const pool = {
    query: async () => ({ rows: [] }),
    async connect() {
      let unlock = null;
      return {
        async query(sql, values = []) {
          if (sql === 'BEGIN') return { rows: [] };
          if (sql.includes('SELECT * FROM loans_for_service')) {
            const previous = lockTail;
            let release;
            lockTail = new Promise(resolve => { release = resolve; });
            await previous;
            unlock = release;
            return { rows: [structuredClone(row)] };
          }
          if (sql.includes('SELECT actor_user_id,event_type,reason,created_at')) {
            return { rows: [{ actor_user_id: 'borrower-1', event_type: 'LOAN_DISPUTED', reason: 'Désaccord', created_at: '2030-01-02T00:00:00Z' }] };
          }
          if (sql.includes('UPDATE loans_for_service SET state=')) {
            row = { ...row, state: values[1], dispute_reason: null, dispute_previous_state: null };
            return { rows: [] };
          }
          if (sql.includes('INSERT INTO admin_loan_for_service_decisions')) {
            decisionWrites += 1;
            return { rows: [] };
          }
          if (sql === 'COMMIT' || sql === 'ROLLBACK') {
            unlock?.();
            unlock = null;
            return { rows: [] };
          }
          return { rows: [] };
        },
        release() {}
      };
    }
  };
  const repo = createPostgresLoanWorkflow(pool);
  const first = repo.resolveAdminLoanDispute('loan-dispute-1', 'admin-1', 'RESUME_WORKFLOW', 'Décision administrative numéro un');
  const second = repo.resolveAdminLoanDispute('loan-dispute-1', 'admin-2', 'RESUME_WORKFLOW', 'Décision administrative numéro deux');
  const outcomes = await Promise.allSettled([first, second]);
  assert.equal(outcomes.filter(result => result.status === 'fulfilled').length, 1);
  assert.equal(outcomes.filter(result => result.status === 'rejected' && /DISPUTE_NOT_OPEN/.test(result.reason.message)).length, 1);
  assert.equal(decisionWrites, 1);
  assert.equal(row.state, 'ACCEPTED');
});
