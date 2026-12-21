import { randomUUID } from 'node:crypto';
import { createLoanForService, transitionLoanForService } from '../domain/loan-for-service-workflow.js';

export function createPostgresLoanWorkflow(pool) {
  if (!pool || typeof pool.query !== 'function' || typeof pool.connect !== 'function') throw new TypeError('A PostgreSQL-compatible pool is required');
  return {
    async createLoanRequest(borrowerUserId, listingId, input = {}) {
      const client = await pool.connect();
      try {
        await client.query('BEGIN');
        const found = await client.query(
          `SELECT l.id, l.owner_user_id, l.listing_mode, l.loan_service_description
           FROM listings l JOIN users u ON u.id=l.owner_user_id
           WHERE l.id=$1 AND l.status='PUBLISHED' AND u.account_status='ACTIVE' FOR UPDATE OF l`, [listingId]
        );
        const listing = found.rows[0];
        if (!listing || listing.listing_mode !== 'LOAN_FOR_SERVICE') throw new Error('LOAN_LISTING_UNAVAILABLE');
        if (listing.owner_user_id === borrowerUserId) throw new Error('INVALID_LOAN_PARTICIPANTS');
        if (input.serviceDescription?.trim() !== listing.loan_service_description?.trim()) throw new Error('LOAN_SERVICE_MUST_MATCH_LISTING');
        const loan = createLoanForService({ id: randomUUID(), listingId, lenderUserId: listing.owner_user_id, borrowerUserId, serviceDescription: listing.loan_service_description, loanDueAt: input.loanDueAt, serviceDueAt: input.serviceDueAt });
        await client.query(
          `INSERT INTO loans_for_service(id,listing_id,lender_user_id,borrower_user_id,service_description,loan_due_at,service_due_at,state)
           VALUES($1,$2,$3,$4,$5,$6,$7,$8)`,
          [loan.id, loan.listingId, loan.lenderUserId, loan.borrowerUserId, loan.serviceDescription, loan.loanDueAt, loan.serviceDueAt, loan.state]
        );
        await client.query(`INSERT INTO loan_for_service_events(loan_id,actor_user_id,event_type) VALUES($1,$2,'LOAN_REQUESTED')`, [loan.id, borrowerUserId]);
        await client.query(`INSERT INTO notification_outbox(user_id,event_type,payload) VALUES($1,'LOAN_FOR_SERVICE_UPDATED',jsonb_build_object('loanId',$2::text,'event','LOAN_REQUESTED','actorUserId',$3::text))`, [loan.lenderUserId, loan.id, borrowerUserId]);
        await client.query('COMMIT');
        return loan;
      } catch (error) { try { await client.query('ROLLBACK'); } catch {} throw error; }
      finally { client.release(); }
    },

    async getLoan(id) {
      return fetchLoan(pool, id);
    },

    async listMyLoans(userId) {
      const result = await pool.query(`${LOAN_SELECT} WHERE l.lender_user_id=$1 OR l.borrower_user_id=$1 ORDER BY l.created_at DESC,l.id`, [userId]);
      return Promise.all(result.rows.map(row => hydrateLoan(pool, row)));
    },

    async actOnLoan(id, actorUserId, action, reason) {
      const client = await pool.connect();
      try {
        await client.query('BEGIN');
        const result = await client.query(`SELECT * FROM loans_for_service WHERE id=$1 FOR UPDATE`, [id]);
        const row = result.rows[0];
        if (!row) throw new Error('LOAN_NOT_FOUND');
        const current = mapLoan(row, []);
        const updated = transitionLoanForService(current, { actorUserId, action, reason });
        if (action === 'ACCEPT') {
          const reserved = await client.query(
            `UPDATE listings SET status='RESERVED',updated_at=now()
             WHERE id=$1 AND owner_user_id=$2 AND listing_mode='LOAN_FOR_SERVICE' AND status='PUBLISHED' RETURNING id`,
            [current.listingId, current.lenderUserId]
          );
          if (!reserved.rows[0]) throw new Error('LOAN_LISTING_UNAVAILABLE');
        }
        if (action === 'CANCEL' && current.state === 'ACCEPTED') {
          const released = await client.query(`UPDATE listings SET status='PUBLISHED',updated_at=now() WHERE id=$1 AND owner_user_id=$2 AND status='RESERVED' RETURNING id`, [current.listingId, current.lenderUserId]);
          if (!released.rows[0]) throw new Error('LOAN_LISTING_UNAVAILABLE');
        }
        await client.query(
          `UPDATE loans_for_service SET state=$2,item_handed_over_at=$3,item_return_reported_at=$4,item_returned_at=$5,service_reported_at=$6,completed_at=$7,dispute_reason=$8,dispute_previous_state=$9,updated_at=now() WHERE id=$1`,
          [id, updated.state, updated.itemHandedOverAt, updated.itemReturnReportedAt, updated.itemReturnedAt, updated.serviceReportedAt, updated.completedAt, updated.disputeReason, updated.disputePreviousState ?? current.disputePreviousState ?? null]
        );
        const event = updated.events.at(-1);
        await client.query(`INSERT INTO loan_for_service_events(loan_id,actor_user_id,event_type,reason) VALUES($1,$2,$3,$4)`, [id, actorUserId, event.type, reason ?? null]);
        const otherUserId = actorUserId === current.lenderUserId ? current.borrowerUserId : current.lenderUserId;
        await client.query(`INSERT INTO notification_outbox(user_id,event_type,payload) VALUES($1,'LOAN_FOR_SERVICE_UPDATED',jsonb_build_object('loanId',$2::text,'event',$3::text,'actorUserId',$4::text))`, [otherUserId, id, event.type, actorUserId]);
        await client.query('COMMIT');
        return await fetchLoan(pool, id);
      } catch (error) { try { await client.query('ROLLBACK'); } catch {} throw error; }
      finally { client.release(); }
    }
  };
}

const LOAN_SELECT = `SELECT l.id,l.listing_id,l.lender_user_id,l.borrower_user_id,l.service_description,l.loan_due_at,l.service_due_at,l.state,l.item_handed_over_at,l.item_return_reported_at,l.item_returned_at,l.service_reported_at,l.completed_at,l.dispute_reason,l.dispute_previous_state,l.created_at FROM loans_for_service l`;

async function fetchLoan(pool, id) {
  const result = await pool.query(`${LOAN_SELECT} WHERE l.id=$1`, [id]);
  return result.rows[0] ? hydrateLoan(pool, result.rows[0]) : null;
}
async function hydrateLoan(pool, row) {
  const events = await pool.query(`SELECT actor_user_id,event_type,created_at FROM loan_for_service_events WHERE loan_id=$1 ORDER BY created_at,id`, [row.id]);
  return mapLoan(row, events.rows);
}
function mapLoan(r, events) {
  return {
    id:r.id, listingId:r.listing_id, lenderUserId:r.lender_user_id, borrowerUserId:r.borrower_user_id,
    serviceDescription:r.service_description, loanDueAt:asIso(r.loan_due_at), serviceDueAt:asIso(r.service_due_at), state:r.state,
    itemHandedOverAt:asIsoOrNull(r.item_handed_over_at), itemReturnReportedAt:asIsoOrNull(r.item_return_reported_at),
    itemReturnedAt:asIsoOrNull(r.item_returned_at), serviceReportedAt:asIsoOrNull(r.service_reported_at),
    completedAt:asIsoOrNull(r.completed_at), disputeReason:r.dispute_reason ?? null, disputePreviousState:r.dispute_previous_state ?? null,
    events:events.map(e=>({actorUserId:e.actor_user_id,type:e.event_type,at:asIso(e.created_at)}))
  };
}
function asIso(value) { return new Date(value).toISOString(); }
function asIsoOrNull(value) { return value == null ? null : asIso(value); }
