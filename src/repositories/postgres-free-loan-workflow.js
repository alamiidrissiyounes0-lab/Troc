import { randomUUID } from 'node:crypto';
import { createFreeLoan, transitionFreeLoan, resolveFreeLoanDispute } from '../domain/free-loan-workflow.js';

export function createPostgresFreeLoanWorkflow(pool) {
  if (!pool || typeof pool.query !== 'function' || typeof pool.connect !== 'function') throw new TypeError('A PostgreSQL-compatible pool is required');
  return {
    async createFreeLoanRequest(borrowerUserId, listingId, input = {}) {
      const client = await pool.connect();
      try {
        await client.query('BEGIN');
        const result = await client.query(`SELECT l.id,l.owner_user_id FROM listings l JOIN users u ON u.id=l.owner_user_id WHERE l.id=$1 AND l.status='PUBLISHED' AND l.listing_mode='LOAN_FREE' AND l.listing_type='GOODS' AND u.account_status='ACTIVE' FOR UPDATE OF l`, [listingId]);
        const listing = result.rows[0];
        if (!listing) throw new Error('FREE_LOAN_LISTING_UNAVAILABLE');
        if (listing.owner_user_id === borrowerUserId) throw new Error('INVALID_LOAN_PARTICIPANTS');
        const active = await client.query(`SELECT id FROM free_loans WHERE listing_id=$1 AND state IN ('REQUESTED','ACCEPTED','ITEM_HANDED_OVER','ITEM_RETURNED_PENDING_CONFIRMATION','DISPUTED') LIMIT 1`, [listingId]);
        if (active.rows[0]) throw new Error('FREE_LOAN_LISTING_UNAVAILABLE');
        const loan = createFreeLoan({ id: randomUUID(), listingId, lenderUserId: listing.owner_user_id, borrowerUserId, loanDueAt: input.loanDueAt });
        await client.query(`INSERT INTO free_loans(id,listing_id,lender_user_id,borrower_user_id,loan_due_at,state) VALUES($1,$2,$3,$4,$5,$6)`, [loan.id, loan.listingId, loan.lenderUserId, loan.borrowerUserId, loan.loanDueAt, loan.state]);
        await client.query(`INSERT INTO free_loan_events(loan_id,actor_user_id,event_type) VALUES($1,$2,'FREE_LOAN_REQUESTED')`, [loan.id, borrowerUserId]);
        await client.query(`INSERT INTO notification_outbox(user_id,event_type,payload) VALUES($1,'FREE_LOAN_UPDATED',jsonb_build_object('loanId',$2::text,'event','FREE_LOAN_REQUESTED','actorUserId',$3::text))`, [loan.lenderUserId, loan.id, borrowerUserId]);
        await client.query('COMMIT');
        return loan;
      } catch (error) { try { await client.query('ROLLBACK'); } catch {} throw error; }
      finally { client.release(); }
    },
    async listAdminDisputedFreeLoans({ limit = 30, offset = 0 } = {}) {
      const safeLimit = Math.max(1, Math.min(100, Number.parseInt(limit, 10) || 30));
      const safeOffset = Math.max(0, Number.parseInt(offset, 10) || 0);
      const result = await pool.query(`
        SELECT l.id,l.listing_id AS "listingId",l.lender_user_id AS "lenderUserId",
          l.borrower_user_id AS "borrowerUserId",l.state,l.dispute_reason AS reason,
          l.dispute_previous_state AS "previousState",e.actor_user_id AS "openedByUserId",
          e.created_at AS "openedAt", COALESCE(h.events,'[]'::json) AS events
        FROM free_loans l JOIN LATERAL (
          SELECT actor_user_id,created_at FROM free_loan_events
          WHERE loan_id=l.id AND event_type='FREE_LOAN_DISPUTED'
          ORDER BY created_at DESC,id DESC LIMIT 1
        ) e ON true
        LEFT JOIN LATERAL (SELECT json_agg(json_build_object('type',event_type,'actorUserId',actor_user_id,'at',created_at) ORDER BY created_at,id) AS events FROM free_loan_events WHERE loan_id=l.id) h ON true
        WHERE l.state='DISPUTED' ORDER BY e.created_at DESC,l.id
        LIMIT $1 OFFSET $2`, [safeLimit, safeOffset]);
      return result.rows;
    },
    async listAdminAuditJournal({ limit = 30, offset = 0, category = null, adminUserId = null, action = null, from = null, to = null } = {}) {
      const safeLimit = Math.max(1, Math.min(100, Number.parseInt(limit, 10) || 30));
      const safeOffset = Math.max(0, Number.parseInt(offset, 10) || 0);
      const values = []; const where = [];
      if (category) { values.push(category); where.push(`category=$${values.length}`); }
      if (adminUserId) { values.push(adminUserId); where.push(`admin_user_id=$${values.length}`); }
      if (action) { values.push(action); where.push(`action=$${values.length}`); }
      if (from) { values.push(from); where.push(`created_at >= $${values.length}::timestamptz`); }
      if (to) { values.push(to); where.push(`created_at <= $${values.length}::timestamptz`); }
      values.push(safeLimit, safeOffset);
      const result = await pool.query(`SELECT category,event_id AS "eventId",target_id AS "targetId",admin_user_id AS "adminUserId",action,reason,created_at AS "createdAt" FROM admin_audit_journal ${where.length ? `WHERE ${where.join(' AND ')}` : ''} ORDER BY created_at DESC,event_id DESC LIMIT $${values.length - 1} OFFSET $${values.length}`, values);
      return result.rows;
    },
    async listAdminFreeLoanDecisions({ limit = 30, offset = 0, adminUserId = null, decision = null, from = null, to = null } = {}) {
      const safeLimit = Math.max(1, Math.min(100, Number.parseInt(limit, 10) || 30));
      const safeOffset = Math.max(0, Number.parseInt(offset, 10) || 0);
      const values = []; const where = [];
      if (adminUserId) { values.push(adminUserId); where.push(`admin_user_id=$${values.length}`); }
      if (decision) { values.push(decision); where.push(`decision=$${values.length}`); }
      if (from) { values.push(from); where.push(`created_at >= $${values.length}::timestamptz`); }
      if (to) { values.push(to); where.push(`created_at <= $${values.length}::timestamptz`); }
      values.push(safeLimit, safeOffset);
      const result = await pool.query(`SELECT loan_id AS "loanId", admin_user_id AS "adminUserId", decision,
        reason, previous_state AS "previousState", resulting_state AS "resultingState", created_at AS "createdAt"
        FROM admin_free_loan_decisions ${where.length ? `WHERE ${where.join(' AND ')}` : ''}
        ORDER BY created_at DESC,id DESC LIMIT $${values.length - 1} OFFSET $${values.length}`, values);
      return result.rows;
    },
    async getFreeLoan(id) {
      const result = await pool.query('SELECT * FROM free_loans WHERE id=$1', [id]);
      if (!result.rows[0]) return null;
      const events = await pool.query('SELECT actor_user_id,event_type,reason,created_at FROM free_loan_events WHERE loan_id=$1 ORDER BY created_at,id', [id]);
      return mapFreeLoan(result.rows[0], events.rows);
    },
    async listMyFreeLoans(userId) {
      const result = await pool.query('SELECT * FROM free_loans WHERE lender_user_id=$1 OR borrower_user_id=$1 ORDER BY created_at DESC,id', [userId]);
      return Promise.all(result.rows.map(async row => {
        const events = await pool.query('SELECT actor_user_id,event_type,reason,created_at FROM free_loan_events WHERE loan_id=$1 ORDER BY created_at,id', [row.id]);
        return mapFreeLoan(row, events.rows);
      }));
    },
    async resolveAdminFreeLoanDispute(id, adminUserId, decision, reason) {
      const client = await pool.connect();
      try {
        await client.query('BEGIN');
        const result = await client.query('SELECT * FROM free_loans WHERE id=$1 FOR UPDATE', [id]);
        const row = result.rows[0]; if (!row) throw new Error('LOAN_NOT_FOUND');
        const events = await client.query('SELECT actor_user_id,event_type,reason,created_at FROM free_loan_events WHERE loan_id=$1 ORDER BY created_at,id', [id]);
        const current = mapFreeLoan(row, events.rows);
        const updated = resolveFreeLoanDispute(current, { adminUserId, decision, reason });
        if (decision === 'CLOSE_NOT_HANDED_OVER' && current.disputePreviousState === 'ACCEPTED') {
          const release = await client.query(`UPDATE listings SET status='PUBLISHED',updated_at=now() WHERE id=$1 AND owner_user_id=$2 AND listing_mode='LOAN_FREE' AND status='RESERVED' RETURNING id`, [current.listingId, current.lenderUserId]);
          if (!release.rows[0]) throw new Error('FREE_LOAN_LISTING_NOT_RELEASABLE');
        }
        const event = updated.events.at(-1);
        await client.query(`UPDATE free_loans SET state=$2,dispute_reason=NULL,dispute_previous_state=NULL,updated_at=now() WHERE id=$1`, [id, updated.state]);
        await client.query(`INSERT INTO free_loan_events(loan_id,actor_user_id,event_type,reason) VALUES($1,$2,$3,$4)`, [id, adminUserId, event.type, reason.trim()]);
        await client.query(`INSERT INTO admin_free_loan_decisions(loan_id,admin_user_id,decision,reason,previous_state,resulting_state) VALUES($1,$2,$3,$4,$5,$6)`, [id, adminUserId, decision, reason.trim(), current.disputePreviousState, updated.state]);
        for (const userId of [current.lenderUserId, current.borrowerUserId]) {
          await client.query(`INSERT INTO notification_outbox(user_id,event_type,payload) VALUES($1,'FREE_LOAN_UPDATED',jsonb_build_object('loanId',$2::text,'event',$3::text))`, [userId, id, event.type]);
        }
        await client.query('COMMIT'); return updated;
      } catch (error) { try { await client.query('ROLLBACK'); } catch {} throw error; }
      finally { client.release(); }
    },
    async actOnFreeLoan(id, actorUserId, action, reason) {
      const client = await pool.connect();
      try {
        await client.query('BEGIN');
        const result = await client.query('SELECT * FROM free_loans WHERE id=$1 FOR UPDATE', [id]);
        const row = result.rows[0];
        if (!row) throw new Error('LOAN_NOT_FOUND');
        const events = await client.query('SELECT actor_user_id,event_type,reason,created_at FROM free_loan_events WHERE loan_id=$1 ORDER BY created_at,id', [id]);
        const current = mapFreeLoan(row, events.rows);
        const updated = transitionFreeLoan(current, { actorUserId, action, reason });
        if (action === 'ACCEPT') {
          const claim = await client.query(`UPDATE listings SET status='RESERVED',updated_at=now() WHERE id=$1 AND owner_user_id=$2 AND listing_mode='LOAN_FREE' AND status='PUBLISHED' RETURNING id`, [current.listingId, current.lenderUserId]);
          if (!claim.rows[0]) throw new Error('FREE_LOAN_LISTING_UNAVAILABLE');
        }
        if (action === 'CANCEL' && current.state === 'ACCEPTED') {
          const release = await client.query(`UPDATE listings SET status='PUBLISHED',updated_at=now() WHERE id=$1 AND owner_user_id=$2 AND listing_mode='LOAN_FREE' AND status='RESERVED' RETURNING id`, [current.listingId, current.lenderUserId]);
          if (!release.rows[0]) throw new Error('FREE_LOAN_LISTING_NOT_RELEASABLE');
        }
        if (action === 'CONFIRM_ITEM_RETURN') {
          const release = await client.query(`UPDATE listings SET status='PUBLISHED',updated_at=now() WHERE id=$1 AND owner_user_id=$2 AND listing_mode='LOAN_FREE' AND status='RESERVED' RETURNING id`, [current.listingId, current.lenderUserId]);
          if (!release.rows[0]) throw new Error('FREE_LOAN_LISTING_NOT_RELEASABLE');
        }
        await client.query(`UPDATE free_loans SET state=$2,item_handed_over_at=$3,item_return_reported_at=$4,item_returned_at=$5,completed_at=$6,dispute_reason=$7,dispute_previous_state=$8,updated_at=now() WHERE id=$1`, [id, updated.state, updated.itemHandedOverAt, updated.itemReturnReportedAt, updated.itemReturnedAt, updated.completedAt, updated.disputeReason, updated.disputePreviousState]);
        const event = updated.events.at(-1);
        await client.query(`INSERT INTO free_loan_events(loan_id,actor_user_id,event_type,reason) VALUES($1,$2,$3,$4)`, [id, actorUserId, event.type, reason ?? null]);
        const otherUserId = actorUserId === current.lenderUserId ? current.borrowerUserId : current.lenderUserId;
        await client.query(`INSERT INTO notification_outbox(user_id,event_type,payload) VALUES($1,'FREE_LOAN_UPDATED',jsonb_build_object('loanId',$2::text,'event',$3::text,'actorUserId',$4::text))`, [otherUserId, id, event.type, actorUserId]);
        await client.query('COMMIT');
        return updated;
      } catch (error) { try { await client.query('ROLLBACK'); } catch {} throw error; }
      finally { client.release(); }
    }
  };
}

function mapFreeLoan(row, events) {
  return {
    id: row.id, listingId: row.listing_id, lenderUserId: row.lender_user_id, borrowerUserId: row.borrower_user_id,
    loanDueAt: new Date(row.loan_due_at).toISOString(), state: row.state,
    itemHandedOverAt: row.item_handed_over_at ? new Date(row.item_handed_over_at).toISOString() : null,
    itemReturnReportedAt: row.item_return_reported_at ? new Date(row.item_return_reported_at).toISOString() : null,
    itemReturnedAt: row.item_returned_at ? new Date(row.item_returned_at).toISOString() : null,
    completedAt: row.completed_at ? new Date(row.completed_at).toISOString() : null,
    disputeReason: row.dispute_reason ?? null, disputePreviousState: row.dispute_previous_state ?? null,
    events: events.map(event => ({ actorUserId: event.actor_user_id, type: event.event_type, reason: event.reason ?? null, at: new Date(event.created_at).toISOString() }))
  };
}
