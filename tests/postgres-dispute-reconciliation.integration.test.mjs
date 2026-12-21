import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';

const databaseUrl = process.env.TROC_TEST_DATABASE_URL;
const liveTest = Boolean(databaseUrl);
let pool;
const fixtureUserIds = [];
const fixtureListingIds = [];
const fixtureExchangeIds = [];
const fixtureLoanIds = [];

before(async () => {
  if (!liveTest) return;
  const parsed = new URL(databaseUrl);
  const dbName = decodeURIComponent(parsed.pathname.replace(/^\\//, ''));
  if (!/(^|[_-])test($|[_-])/i.test(dbName)) {
    throw new Error('SAFETY_STOP: TROC_TEST_DATABASE_URL must target a database whose name clearly contains test.');
  }
  const { Pool } = await import('pg');
  pool = new Pool({
    connectionString: databaseUrl,
    max: 6,
    ssl: process.env.PGSSL === 'true' ? { rejectUnauthorized: true } : undefined
  });
  await pool.query('SELECT 1');
});

after(async () => {
  if (!pool) return;
  try {
    if (fixtureLoanIds.length) {
      await pool.query('DELETE FROM admin_loan_for_service_decisions WHERE loan_id = ANY($1::uuid[])', [fixtureLoanIds]);
      await pool.query('DELETE FROM loans_for_service WHERE id = ANY($1::uuid[])', [fixtureLoanIds]);
    }
    if (fixtureExchangeIds.length) {
      await pool.query('DELETE FROM exchanges WHERE id = ANY($1::uuid[])', [fixtureExchangeIds]);
    }
    if (fixtureListingIds.length) {
      await pool.query('DELETE FROM listings WHERE id = ANY($1::uuid[])', [fixtureListingIds]);
    }
    if (fixtureUserIds.length) {
      await pool.query('DELETE FROM users WHERE id = ANY($1::uuid[])', [fixtureUserIds]);
    }
  } finally {
    await pool.end();
  }
});

async function createUsers(prefix, count) {
  return Promise.all(Array.from({ length: count }, async (_, index) => {
    const result = await pool.query(
      "INSERT INTO users(email,password_hash,account_status) VALUES ($1,'integration-fixture-hash','ACTIVE') RETURNING id",
      [`troc-${prefix}-${Date.now()}-${index}@example.invalid`]
    );
    fixtureUserIds.push(result.rows[0].id);
    return result.rows[0].id;
  }));
}

async function createServiceLoanListing(ownerUserId, title) {
  const service = 'Aide au transport et rangement';
  const result = await pool.query(
    `INSERT INTO listings(owner_user_id,listing_type,listing_mode,loan_service_description,title,description,category,city,status)
     VALUES ($1,'GOODS','LOAN_FOR_SERVICE',$2,$3,'Temporary PostgreSQL integration fixture','TEST','Casablanca','PUBLISHED')
     RETURNING id`,
    [ownerUserId, service, title]
  );
  fixtureListingIds.push(result.rows[0].id);
  return { listingId: result.rows[0].id, service };
}

test('PostgreSQL live: service-loan admin decisions persist and enforce the pre-handover boundary', { skip: !liveTest }, async () => {
  const [lender, borrower, admin] = await createUsers('admin-loan-dispute', 3);
  const { createPostgresLoanWorkflow } = await import('../src/repositories/postgres-loan-workflow.js');
  const workflow = createPostgresLoanWorkflow(pool);
  const due = () => new Date(Date.now() + 7 * 86400000).toISOString();
  const serviceDue = () => new Date(Date.now() + 10 * 86400000).toISOString();

  const beforeHandover = await createServiceLoanListing(lender, 'Admin dispute before handover');
  const first = await workflow.createLoanRequest(borrower, beforeHandover.listingId, {
    serviceDescription: beforeHandover.service,
    loanDueAt: due(),
    serviceDueAt: serviceDue()
  });
  fixtureLoanIds.push(first.id);
  await workflow.actOnLoan(first.id, lender, 'ACCEPT');
  await workflow.actOnLoan(first.id, borrower, 'DISPUTE', 'Le service convenu doit être clarifié.');
  assert.equal((await workflow.listAdminDisputedLoans()).some(row => row.id === first.id), true);

  const closed = await workflow.resolveAdminLoanDispute(
    first.id, admin, 'CLOSE_BEFORE_HANDOVER', 'Aucun objet remis.'
  );
  assert.equal(closed.state, 'CANCELLED');
  assert.equal((await pool.query('SELECT status FROM listings WHERE id=$1', [beforeHandover.listingId])).rows[0].status, 'PUBLISHED');

  const afterHandover = await createServiceLoanListing(lender, 'Admin dispute after handover');
  const second = await workflow.createLoanRequest(borrower, afterHandover.listingId, {
    serviceDescription: afterHandover.service,
    loanDueAt: due(),
    serviceDueAt: serviceDue()
  });
  fixtureLoanIds.push(second.id);
  await workflow.actOnLoan(second.id, lender, 'ACCEPT');
  await workflow.actOnLoan(second.id, lender, 'HAND_OVER_ITEM');
  await workflow.actOnLoan(second.id, borrower, 'DISPUTE', 'Le service convenu doit être clarifié.');
  await assert.rejects(
    workflow.resolveAdminLoanDispute(second.id, admin, 'CLOSE_BEFORE_HANDOVER', 'Tentative de clôture.'),
    /ITEM_ALREADY_HANDED_OVER/
  );
  const resumed = await workflow.resolveAdminLoanDispute(
    second.id, admin, 'RESUME_WORKFLOW', 'Reprise après examen du dossier.'
  );
  assert.equal(resumed.state, 'ITEM_HANDED_OVER');

  const decisions = await workflow.listAdminLoanDecisions({ limit: 100 });
  const recorded = decisions.filter(row => [first.id, second.id].includes(row.loanId));
  assert.equal(recorded.length, 2);
  assert.deepEqual(new Set(recorded.map(row => row.decision)), new Set(['CLOSE_BEFORE_HANDOVER', 'RESUME_WORKFLOW']));
  const history = await pool.query(
    "SELECT event_type FROM loan_for_service_events WHERE loan_id=$1 ORDER BY created_at,id",
    [second.id]
  );
  assert.ok(history.rows.some(row => row.event_type === 'LOAN_DISPUTED'));
  assert.ok(history.rows.some(row => row.event_type === 'LOAN_DISPUTE_RESUMED'));
});

test('PostgreSQL live: exchange reconciliation exposes disputed handover and prevents unsafe cancellation', { skip: !liveTest }, async () => {
  const users = await createUsers('exchange-reconciliation', 2);
  const listings = await Promise.all(users.map(async (owner, index) => {
    const result = await pool.query(
      `INSERT INTO listings(owner_user_id,listing_type,title,description,category,city,status)
       VALUES ($1,'GOODS',$2,'Exchange reconciliation fixture','TEST','Casablanca','PUBLISHED') RETURNING id`,
      [owner, `Reconciliation listing ${index}`]
    );
    fixtureListingIds.push(result.rows[0].id);
    return result.rows[0].id;
  }));

  const { createPostgresExchangeWorkflow } = await import('../src/repositories/postgres-exchange-workflow.js');
  const { buildExchangeReconciliation } = await import('../src/domain/exchange-reconciliation.js');
  const workflow = createPostgresExchangeWorkflow(pool);
  const exchange = await workflow.createExchange(users[0], {
    participantIds: users,
    listings: listings.map((listingId, index) => ({ listingId, offeredByUserId: users[index] })),
    terms: 'Direct exchange reconciliation integration test'
  });
  fixtureExchangeIds.push(exchange.id);
  const consent = await workflow.consentExchange(exchange.id, users[1], true);
  assert.equal(consent.state, 'ACCEPTED');
  assert.equal((await workflow.startExchange(exchange.id, users[0])).state, 'ACCEPTED');
  assert.equal((await workflow.startExchange(exchange.id, users[1])).state, 'IN_PROGRESS');

  await workflow.handOverExchangeListing(exchange.id, listings[0], users[0]);
  const disputed = await workflow.confirmExchangeListingReceipt(
    exchange.id, listings[0], users[1], false,
    'Le bien remis ne correspond pas à la description convenue.'
  );
  assert.equal(disputed.state, 'DISPUTED');

  const snapshot = await workflow.getWorkflowExchange(exchange.id);
  const reconciliation = buildExchangeReconciliation(snapshot);
  assert.equal(reconciliation.exchangeId, exchange.id);
  assert.equal(reconciliation.summary.DISPUTED, 1);
  assert.equal(reconciliation.requiresManualReview, true);
  assert.equal(reconciliation.transfers[0].listingId, listings[0]);

  await assert.rejects(
    workflow.resolveExchangeDispute(exchange.id, users[0], 'CANCEL', 'Annulation sans réconciliation.'),
    /DISPUTE_CANCELLATION_REQUIRES_TRANSFER_RECONCILIATION/
  );
  const resumed = await workflow.resolveExchangeDispute(
    exchange.id, users[0], 'RESUME', 'Les participants reprennent après examen.'
  );
  assert.equal(resumed.state, 'IN_PROGRESS');
  const resumedSnapshot = await workflow.getWorkflowExchange(exchange.id);
  assert.ok(resumedSnapshot.transfers.some(row => row.listingId === listings[0] && row.status === 'HANDED_OVER'));
  await assert.rejects(
    workflow.cancelExchange(exchange.id, users[0]),
    /EXCHANGE_CANCELLATION_REQUIRES_TRANSFER_RECONCILIATION/
  );
});
