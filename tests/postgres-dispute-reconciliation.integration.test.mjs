import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';

const databaseUrl = process.env.TROC_TEST_DATABASE_URL;
const liveTest = Boolean(databaseUrl);
let pool;
const fixtureUserIds = [];
const fixtureListingIds = [];
const fixtureExchangeIds = [];
const fixtureLoanIds = [];\nconst fixtureDonationIds = [];\nconst fixtureFreeLoanIds = [];

before(async () => {
  if (!liveTest) return;
  const parsed = new URL(databaseUrl);
  const dbName = decodeURIComponent(parsed.pathname.slice(1));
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
    if (fixtureDonationIds.length) {\n      await pool.query('DELETE FROM donations WHERE id = ANY($1::uuid[])', [fixtureDonationIds]);\n    }\n    if (fixtureFreeLoanIds.length) {\n      await pool.query('DELETE FROM free_loans WHERE id = ANY($1::uuid[])', [fixtureFreeLoanIds]);\n    }\n    if (fixtureLoanIds.length) {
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


test('PostgreSQL live: pending donation disputes, free-loan due dates and unified admin journal are enforced', { skip: !liveTest }, async () => {
  const [owner, recipient, admin, borrower] = await createUsers('donation-loan-hardening', 4);

  const donationListing = await pool.query(
    `INSERT INTO listings(owner_user_id,listing_type,listing_mode,title,description,category,city,status)
     VALUES ($1,'GOODS','DONATION','Donation hardening fixture','Test donation','TEST','Casablanca','PUBLISHED')
     RETURNING id`,
    [owner]
  );
  fixtureListingIds.push(donationListing.rows[0].id);
  const donation = await pool.query(
    `INSERT INTO donations(listing_id,owner_user_id,recipient_user_id,state,dispute_previous_state,
       resolved_at,resolved_by_user_id,resolution_decision,resolution_reason)
     VALUES ($1,$2,$3,'DISPUTED','REQUESTED',now(),$4,'RESUME','Pending request reviewed by administrator.')
     RETURNING id`,
    [donationListing.rows[0].id, owner, recipient, admin]
  );
  fixtureDonationIds.push(donation.rows[0].id);

  const freeListing = await pool.query(
    `INSERT INTO listings(owner_user_id,listing_type,listing_mode,title,description,category,city,status)
     VALUES ($1,'GOODS','LOAN_FREE','Free-loan due-date fixture','Test loan','TEST','Casablanca','PUBLISHED')
     RETURNING id`,
    [owner]
  );
  fixtureListingIds.push(freeListing.rows[0].id);
  await assert.rejects(
    pool.query(
      `INSERT INTO free_loans(listing_id,lender_user_id,borrower_user_id,loan_due_at,state)
       VALUES ($1,$2,$3,now()-interval '1 day','REQUESTED')`,
      [freeListing.rows[0].id, owner, borrower]
    ),
    error => error.code === '23514' && error.constraint === 'free_loans_loan_due_at_future_check'
  );

  const freeLoan = await pool.query(
    `INSERT INTO free_loans(listing_id,lender_user_id,borrower_user_id,loan_due_at,state)
     VALUES ($1,$2,$3,now()+interval '7 days','REQUESTED') RETURNING id`,
    [freeListing.rows[0].id, owner, borrower]
  );
  fixtureFreeLoanIds.push(freeLoan.rows[0].id);
  await assert.rejects(
    pool.query(`UPDATE free_loans SET loan_due_at=now()-interval '1 day' WHERE id=$1`, [freeLoan.rows[0].id]),
    error => error.code === '23514' && error.constraint === 'free_loans_loan_due_at_future_check'
  );

  const serviceListing = await createServiceLoanListing(owner, 'Service-loan journal fixture');
  const serviceLoan = await pool.query(
    `INSERT INTO loans_for_service(listing_id,lender_user_id,borrower_user_id,service_description,
       loan_due_at,service_due_at,state,dispute_previous_state)
     VALUES ($1,$2,$3,$4,now()+interval '7 days',now()+interval '8 days','DISPUTED','ACCEPTED')
     RETURNING id`,
    [serviceListing.listingId, owner, borrower, serviceListing.service]
  );
  fixtureLoanIds.push(serviceLoan.rows[0].id);
  await pool.query(
    `INSERT INTO admin_loan_for_service_decisions(loan_id,admin_user_id,decision,reason,previous_state,resulting_state)
     VALUES ($1,$2,'RESUME_WORKFLOW','Reviewed service-loan dispute.','ACCEPTED','ACCEPTED')`,
    [serviceLoan.rows[0].id, admin]
  );

  const journal = await pool.query(
    `SELECT category,target_id,admin_user_id,action FROM admin_audit_journal
     WHERE (category='DONATION' AND target_id=$1)
        OR (category='LOAN_FOR_SERVICE' AND target_id=$2)`,
    [donation.rows[0].id, serviceLoan.rows[0].id]
  );
  assert.equal(journal.rows.length, 2);
  assert.deepEqual(new Set(journal.rows.map(row => row.category)), new Set(['DONATION','LOAN_FOR_SERVICE']));
  assert.ok(journal.rows.every(row => row.admin_user_id === admin));
});
