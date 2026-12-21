import test from 'node:test';
import assert from 'node:assert/strict';
import { EventEmitter } from 'node:events';
import { createHandler } from '../src/http/app.js';
import { createMemoryRepository } from '../src/repositories/memory-repository.js';
import { attachMemoryFreeLoanWorkflow } from '../src/repositories/memory-free-loan-workflow.js';

function request(handler, { url, token } = {}) {
  const req = new EventEmitter(); req.method = 'GET'; req.url = url; req.headers = {}; req.setEncoding = () => {};
  if (token) req.headers.authorization = `Bearer ${token}`;
  const res = { writeHead(status) { this.status = status; }, end(value) { this.body = value; } };
  const pending = handler(req, res); setImmediate(() => req.emit('end'));
  return pending.then(() => ({ status: res.status, body: res.body ? JSON.parse(res.body) : null }));
}

async function setup() {
  const repo = createMemoryRepository({ users: [{ id: 'lender' }, { id: 'borrower' }, { id: 'admin' }], listings: [{ id: 'item', ownerUserId: 'lender', status: 'PUBLISHED', listingMode: 'LOAN_FREE' }] });
  attachMemoryFreeLoanWorkflow(repo);
  const auth = { authenticate: async token => token === 'admin' ? { id: 'admin', role: 'ADMIN' } : token === 'borrower' ? { id: 'borrower', role: 'MEMBER' } : null };
  const handler = createHandler({ repository: repo, authService: auth });
  const loan = await repo.createFreeLoanRequest('borrower', 'item', { loanDueAt: new Date(Date.now() + 86400000).toISOString() });
  await repo.actOnFreeLoan(loan.id, 'lender', 'ACCEPT');
  await repo.actOnFreeLoan(loan.id, 'borrower', 'DISPUTE', 'The item was not returned in the agreed condition.');
  return { repo, handler, loan };
}

test('free-loan dispute queue is private to administrators', async () => {
  const x = await setup();
  assert.equal((await request(x.handler, { url: '/api/v1/admin/free-loan-disputes' })).status, 401);
  assert.equal((await request(x.handler, { url: '/api/v1/admin/free-loan-disputes', token: 'borrower' })).status, 403);
  const result = await request(x.handler, { url: '/api/v1/admin/free-loan-disputes', token: 'admin' });
  assert.equal(result.status, 200);
  assert.equal(result.body.disputes.length, 1);
  assert.equal(result.body.disputes[0].id, x.loan.id);
  assert.equal(result.body.disputes[0].openedByUserId, 'borrower');
  assert.match(result.body.disputes[0].reason, /not returned/);
});

test('free-loan dispute queue bounds pagination and exposes only moderation fields', async () => {
  const x = await setup();
  const rows = await x.repo.listAdminDisputedFreeLoans({ limit: 10000, offset: -2 });
  assert.equal(rows.length, 1);
  assert.deepEqual(Object.keys(rows[0]).sort(), ['id','listingId','lenderUserId','borrowerUserId','state','reason','previousState','openedByUserId','openedAt','events'].sort());
});

test('free-loan decision journal remains admin-only and validates filters', async () => {
  const x = await setup();
  await x.repo.resolveAdminFreeLoanDispute(x.loan.id, 'admin', 'RESUME_WORKFLOW', 'Reviewed evidence and resumed workflow.');
  const denied = await request(x.handler, { url:'/api/v1/admin/free-loan-decisions?decision=RESUME_WORKFLOW', token:'borrower' });
  assert.equal(denied.status, 403);
  const allowed = await request(x.handler, { url:'/api/v1/admin/free-loan-decisions?adminUserId=admin&decision=RESUME_WORKFLOW', token:'admin' });
  assert.equal(allowed.status, 200);
  assert.equal(allowed.body.decisions.length, 1);
  assert.equal(allowed.body.decisions[0].adminUserId, 'admin');
  assert.equal((await request(x.handler, { url:'/api/v1/admin/free-loan-decisions?decision=DELETE_EVERYTHING', token:'admin' })).status, 400);
  assert.equal((await request(x.handler, { url:'/api/v1/admin/free-loan-decisions?from=tomorrow&to=yesterday', token:'admin' })).status, 400);
});
