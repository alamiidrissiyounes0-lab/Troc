import { assignExchangeRecipients, MAX_EXCHANGE_PARTICIPANTS } from '../domain/exchange-workflow.js';
// PostgreSQL workflow. Every multi-row state change is enclosed in one transaction.

async function assertActiveExchangeParticipants(client, exchangeId) {
  const active = await client.query(`SELECT u.id FROM users u JOIN exchange_participants ep ON ep.user_id=u.id WHERE ep.exchange_id=$1 AND u.account_status='ACTIVE' FOR SHARE OF u`, [exchangeId]);
  const total = await client.query(`SELECT count(*)::int AS total FROM exchange_participants WHERE exchange_id=$1`, [exchangeId]);
  if (active.rows.length !== total.rows[0]?.total) throw new Error('EXCHANGE_PARTICIPANT_ACCOUNT_NOT_ACTIVE');
}

async function enqueueTransferNotifications(client, exchangeId, actorUserId, event, listingId) {
  await client.query(
    `INSERT INTO notification_outbox(user_id,event_type,payload)
     SELECT ep.user_id, 'EXCHANGE_UPDATED',
            jsonb_build_object('exchangeId',$1::text,'event',$3::text,'listingId',$4::text,'actorUserId',$2::text)
     FROM exchange_participants ep
     WHERE ep.exchange_id=$1 AND ep.user_id <> $2`,
    [exchangeId, actorUserId, event, listingId]
  );
}

async function lockParticipantPairs(client, participantIds) {
  const ids = [...new Set(participantIds)].sort();
  for (let i = 0; i < ids.length; i++) {
    for (let j = i + 1; j < ids.length; j++) {
      // Shared lock namespace with blockUser(): block and exchange creation serialize per pair.
      await client.query(
        `SELECT pg_advisory_xact_lock(hashtextextended($1, 0))`,
        [`${ids[i]}:${ids[j]}`]
      );
    }
  }
}
export function createPostgresExchangeWorkflow(pool) {
  if (!pool || typeof pool.connect !== 'function') throw new TypeError('A PostgreSQL-compatible pool is required');
  return {
    async listMyWorkflowExchanges(actorUserId) {
      const result = await pool.query(`SELECT e.id, e.initiator_user_id AS \"initiatorUserId\", e.state, e.exchange_type AS \"exchangeType\", e.terms, e.created_at AS \"createdAt\", e.expires_at AS \"expiresAt\", ARRAY(SELECT ep.user_id FROM exchange_participants ep WHERE ep.exchange_id=e.id ORDER BY ep.participant_order) AS \"participantIds\", COALESCE((SELECT jsonb_object_agg(ep.user_id::text, ep.consented_at IS NOT NULL) FROM exchange_participants ep WHERE ep.exchange_id=e.id), '{}'::jsonb) AS consents, COALESCE((SELECT jsonb_object_agg(ep.user_id::text, ep.ready_at IS NOT NULL) FROM exchange_participants ep WHERE ep.exchange_id=e.id), '{}'::jsonb) AS "readinessConfirmations", COALESCE((SELECT jsonb_agg(jsonb_build_object('listingId',el.listing_id,'offeredByUserId',el.offered_by_user_id,'title',l.title,'city',l.city,'listingType',l.listing_type,'recipientUserId',el.recipient_user_id)) FROM exchange_listings el JOIN listings l ON l.id=el.listing_id WHERE el.exchange_id=e.id), '[]'::jsonb) AS \"listingAssignments\", COALESCE((SELECT jsonb_agg(jsonb_build_object('listingId',t.listing_id,'offeredByUserId',t.offered_by_user_id,'recipientUserId',t.recipient_user_id,'status',t.status,'handedOverAt',t.handed_over_at,'receivedAt',t.received_at,'disputedAt',t.disputed_at)) FROM exchange_listing_transfers t WHERE t.exchange_id=e.id), '[]'::jsonb) AS transfers FROM exchanges e JOIN exchange_participants mine ON mine.exchange_id=e.id WHERE mine.user_id=$1 ORDER BY e.created_at DESC LIMIT 100`, [actorUserId]);
      return result.rows;
    },
    async getWorkflowExchange(exchangeId) {
      const result = await pool.query(`
        SELECT e.id, e.state,
          ARRAY(SELECT ep.user_id FROM exchange_participants ep WHERE ep.exchange_id=e.id ORDER BY ep.participant_order) AS "participantIds",
          COALESCE((SELECT jsonb_agg(jsonb_build_object('listingId',el.listing_id,'offeredByUserId',el.offered_by_user_id,'recipientUserId',el.recipient_user_id)) FROM exchange_listings el WHERE el.exchange_id=e.id), '[]'::jsonb) AS "listingAssignments",
          COALESCE((SELECT jsonb_agg(jsonb_build_object('listingId',t.listing_id,'offeredByUserId',t.offered_by_user_id,'recipientUserId',t.recipient_user_id,'status',t.status,'handedOverAt',t.handed_over_at,'receivedAt',t.received_at,'disputedAt',t.disputed_at)) FROM exchange_listing_transfers t WHERE t.exchange_id=e.id), '[]'::jsonb) AS transfers,
          (SELECT jsonb_build_object('openedByUserId',ev.actor_user_id,'reason',ev.event_data->>'reason','openedAt',ev.created_at) FROM exchange_events ev WHERE ev.exchange_id=e.id AND ev.event_type='EXCHANGE_DISPUTED' ORDER BY ev.created_at DESC,ev.id DESC LIMIT 1) AS dispute
        FROM exchanges e WHERE e.id=$1`, [exchangeId]);
      return result.rows[0] ?? null;
    },
    async listAdminDisputedExchanges({ limit = 30, offset = 0 } = {}) {
      const safeLimit = Math.max(1, Math.min(100, Number.parseInt(limit, 10) || 30));
      const safeOffset = Math.max(0, Number.parseInt(offset, 10) || 0);
      const result = await pool.query(`
        SELECT e.id, e.state,
          ARRAY(SELECT p.user_id FROM exchange_participants p WHERE p.exchange_id=e.id ORDER BY p.participant_order) AS "participantIds",
          event.actor_user_id AS "openedByUserId",
          event.event_data->>'reason' AS reason,
          event.created_at AS "openedAt"
        FROM exchanges e
        JOIN LATERAL (
          SELECT actor_user_id, event_data, created_at
          FROM exchange_events
          WHERE exchange_id=e.id AND event_type='EXCHANGE_DISPUTED'
          ORDER BY created_at DESC, id DESC LIMIT 1
        ) event ON true
        WHERE e.state='DISPUTED'
        ORDER BY event.created_at DESC, e.id
        LIMIT $1 OFFSET $2`, [safeLimit, safeOffset]);
      return result.rows;
    },
    async createExchange(initiatorUserId, input) {
      const client = await pool.connect();
      try {
        await client.query('BEGIN');
        const rawParticipantIds = input.participantIds ?? [];
        const participantIds = [...new Set(rawParticipantIds)];
        if (participantIds.length !== rawParticipantIds.length || !participantIds.includes(initiatorUserId) || participantIds.length < 2 || participantIds.length > MAX_EXCHANGE_PARTICIPANTS) throw new Error('INVALID_PARTICIPANTS');
        await lockParticipantPairs(client, participantIds);
        const activeParticipants = await client.query(`SELECT id FROM users WHERE id=ANY($1::uuid[]) AND account_status='ACTIVE'`, [participantIds]);
        if (activeParticipants.rows.length !== participantIds.length) throw new Error('PARTICIPANT_ACCOUNT_NOT_ACTIVE');
        const blocked = await client.query(`SELECT 1 FROM user_blocks b WHERE b.blocker_user_id = ANY($1::uuid[]) AND b.blocked_user_id = ANY($1::uuid[]) LIMIT 1`, [participantIds]);
        if (blocked.rows.length) throw new Error('PARTICIPANTS_BLOCKED');
        const assignments = input.listings ?? [];
        const routedAssignments = assignExchangeRecipients(participantIds, assignments);
        if (new Set(assignments.map(x => x.listingId)).size !== assignments.length || assignments.length < participantIds.length || participantIds.some(id => !assignments.some(a => a.offeredByUserId === id))) throw new Error('INVALID_LISTING_ASSIGNMENT');
        const activeOwners = await client.query(`SELECT id FROM users WHERE id=ANY($1::uuid[]) AND account_status='ACTIVE' FOR SHARE`, [assignments.map(x => x.offeredByUserId)]);
        if (activeOwners.rows.length !== new Set(assignments.map(x => x.offeredByUserId)).size) throw new Error('LISTING_OWNER_ACCOUNT_NOT_ACTIVE');
        const listingIds = assignments.map(x => x.listingId).sort();
        const locked = await client.query(`SELECT id, owner_user_id, status, listing_mode FROM listings WHERE id = ANY($1::uuid[]) ORDER BY id FOR UPDATE`, [listingIds]);
        if (locked.rows.length !== listingIds.length || locked.rows.some(r => r.status !== 'PUBLISHED')) throw new Error('LISTING_NOT_AVAILABLE');
        if (locked.rows.some(r => r.listing_mode && r.listing_mode !== 'EXCHANGE')) throw new Error('LISTING_MODE_NOT_EXCHANGE');
        for (const a of assignments) { const row = locked.rows.find(r => r.id === a.listingId); if (!row || row.owner_user_id !== a.offeredByUserId) throw new Error('LISTING_NOT_OWNED_BY_PARTICIPANT'); }
        const type = participantIds.length === 2 ? 'DIRECT' : 'CIRCULAR';
        const created = await client.query(`INSERT INTO exchanges(initiator_user_id, state, exchange_type, terms) VALUES ($1,'PROPOSED',$2,$3) RETURNING id, state, exchange_type, terms, created_at`, [initiatorUserId, type, input.terms ?? null]);
        const exchangeId = created.rows[0].id;
        for (let i=0; i<participantIds.length; i++) await client.query(`INSERT INTO exchange_participants(exchange_id,user_id,participant_order,consented_at) VALUES($1,$2,$3,$4)`, [exchangeId, participantIds[i], i+1, participantIds[i] === initiatorUserId ? new Date() : null]);
        for (const a of routedAssignments) await client.query(`INSERT INTO exchange_listings(exchange_id,listing_id,offered_by_user_id,recipient_user_id) VALUES($1,$2,$3,$4)`, [exchangeId,a.listingId,a.offeredByUserId,a.recipientUserId]);
        for (const a of routedAssignments) await client.query(`INSERT INTO exchange_listing_transfers(exchange_id,listing_id,offered_by_user_id,recipient_user_id) VALUES($1,$2,$3,$4)`, [exchangeId,a.listingId,a.offeredByUserId,a.recipientUserId]);
        await client.query(`UPDATE exchanges SET expires_at=now()+interval '72 hours' WHERE id=$1`, [exchangeId]);
        await client.query(`INSERT INTO exchange_terms_versions(exchange_id,version_no,terms,listing_assignments,proposer_user_id) VALUES($1,1,$2,$3::jsonb,$4)`, [exchangeId,input.terms ?? null,JSON.stringify(assignments),initiatorUserId]);
        await client.query(`INSERT INTO exchange_events(exchange_id,actor_user_id,event_type,event_data) VALUES($1,$2,'EXCHANGE_CREATED',$3::jsonb)`, [exchangeId,initiatorUserId,JSON.stringify({ participantCount: participantIds.length, listingCount: assignments.length })]);
        await client.query('COMMIT');
        return { id: exchangeId, initiatorUserId, state: 'PROPOSED', exchangeType: type, terms: input.terms ?? null, participantIds, listingAssignments: routedAssignments, consents: { [initiatorUserId]: true }, events: [{ type: 'EXCHANGE_CREATED', actorId: initiatorUserId }] };
      } catch (e) { try { await client.query('ROLLBACK'); } catch {} throw e; } finally { client.release(); }
    },
    async getExchangeTermsHistory(exchangeId, actorUserId) {
      const member = await pool.query(`SELECT 1 FROM exchange_participants WHERE exchange_id=$1 AND user_id=$2`, [exchangeId, actorUserId]);
      if (!member.rows[0]) throw new Error('NOT_A_PARTICIPANT');
      const result = await pool.query(`SELECT version_no AS version,terms,listing_assignments AS listings,proposer_user_id AS "proposerUserId",created_at AS "createdAt" FROM exchange_terms_versions WHERE exchange_id=$1 ORDER BY version_no`, [exchangeId]);
      return result.rows;
    },
    async reviseExchange(exchangeId, actorUserId, revision) {
      const client = await pool.connect();
      try {
        await client.query('BEGIN');
        const ex = await client.query(`SELECT state,terms,expires_at FROM exchanges WHERE id=$1 FOR UPDATE`, [exchangeId]);
        if (!ex.rows[0]) throw new Error('EXCHANGE_NOT_FOUND');
        const state = ex.rows[0].state;
        if (!['PROPOSED','NEGOTIATING','ACCEPTED'].includes(state)) throw new Error('REVISION_NOT_ALLOWED');
        const member = await client.query(`SELECT 1 FROM exchange_participants WHERE exchange_id=$1 AND user_id=$2`, [exchangeId,actorUserId]);
        if (!member.rows[0]) throw new Error('NOT_A_PARTICIPANT');
        if (ex.rows[0].expires_at && new Date(ex.rows[0].expires_at).getTime() < Date.now()) {
          await client.query(`UPDATE listings l SET status='PUBLISHED',updated_at=now() FROM exchange_listings el WHERE el.exchange_id=$1 AND el.listing_id=l.id AND l.status='RESERVED'`, [exchangeId]);
          await client.query(`DELETE FROM listing_reservations WHERE exchange_id=$1`, [exchangeId]);
          await client.query(`UPDATE exchanges SET state='CANCELLED',updated_at=now() WHERE id=$1`, [exchangeId]);
          await client.query(`INSERT INTO exchange_events(exchange_id,actor_user_id,event_type) VALUES($1,$2,'EXCHANGE_EXPIRED')`, [exchangeId,actorUserId]);
          await client.query('COMMIT');
          throw new Error('EXCHANGE_EXPIRED');
        }
        await assertActiveExchangeParticipants(client, exchangeId);
        const oldAssignments = await client.query(`SELECT listing_id,offered_by_user_id,recipient_user_id FROM exchange_listings WHERE exchange_id=$1 ORDER BY listing_id`, [exchangeId]);
        const assignments = Object.hasOwn(revision ?? {}, 'listings') ? revision.listings : oldAssignments.rows.map(r => ({ listingId:r.listing_id, offeredByUserId:r.offered_by_user_id, recipientUserId:r.recipient_user_id }));
        const terms = Object.hasOwn(revision ?? {}, 'terms') ? revision.terms : ex.rows[0].terms;
        if ((typeof terms !== 'string' && terms !== null) || (terms && terms.length > 3000)) throw new Error('INVALID_TERMS');
        const participants = await client.query(`SELECT user_id FROM exchange_participants WHERE exchange_id=$1 ORDER BY participant_order`, [exchangeId]);
        const ids = participants.rows.map(r => r.user_id);
        await lockParticipantPairs(client, ids);
        const blocked = await client.query(`SELECT 1 FROM user_blocks b WHERE b.blocker_user_id = ANY($1::uuid[]) AND b.blocked_user_id = ANY($1::uuid[]) LIMIT 1`, [ids]);
        if (blocked.rows.length) throw new Error('PARTICIPANTS_BLOCKED');
        if (!Array.isArray(assignments) || assignments.length < ids.length || new Set(assignments.map(a=>a.listingId)).size !== assignments.length || ids.some(id=>!assignments.some(a=>a.offeredByUserId===id))) throw new Error('INVALID_LISTING_ASSIGNMENT');
        const routedAssignments = assignExchangeRecipients(ids, assignments);
        const listingIds = routedAssignments.map(a=>a.listingId).sort();
        const locked = await client.query(`SELECT id,owner_user_id,status,listing_mode FROM listings WHERE id=ANY($1::uuid[]) ORDER BY id FOR UPDATE`, [listingIds]);
        if (locked.rows.length !== listingIds.length) throw new Error('LISTING_NOT_AVAILABLE');
        for (const a of routedAssignments) {
          const l=locked.rows.find(r=>r.id===a.listingId);
          const wasInThisExchange=oldAssignments.rows.some(r=>r.listing_id===a.listingId);
          if (!l || l.owner_user_id!==a.offeredByUserId || (l.status!=='PUBLISHED' && !(state==='ACCEPTED' && wasInThisExchange && l.status==='RESERVED'))) throw new Error('LISTING_NOT_AVAILABLE_OR_NOT_OWNED');
          if (l.listing_mode && l.listing_mode !== 'EXCHANGE') throw new Error('LISTING_MODE_NOT_EXCHANGE');
        }
        if (state==='ACCEPTED') {
          await client.query(`UPDATE listings l SET status='PUBLISHED',updated_at=now() FROM exchange_listings el WHERE el.exchange_id=$1 AND el.listing_id=l.id AND l.status='RESERVED'`, [exchangeId]);
          await client.query(`DELETE FROM listing_reservations WHERE exchange_id=$1`, [exchangeId]);
        }
        await client.query(`DELETE FROM exchange_listings WHERE exchange_id=$1`, [exchangeId]);
        for (const a of routedAssignments) await client.query(`INSERT INTO exchange_listings(exchange_id,listing_id,offered_by_user_id,recipient_user_id) VALUES($1,$2,$3,$4)`, [exchangeId,a.listingId,a.offeredByUserId,a.recipientUserId]);
        await client.query(`DELETE FROM exchange_listing_transfers WHERE exchange_id=$1`, [exchangeId]);
        for (const a of routedAssignments) await client.query(`INSERT INTO exchange_listing_transfers(exchange_id,listing_id,offered_by_user_id,recipient_user_id) VALUES($1,$2,$3,$4)`, [exchangeId,a.listingId,a.offeredByUserId,a.recipientUserId]);
        await client.query(`UPDATE exchange_participants SET consented_at=NULL,ready_at=NULL WHERE exchange_id=$1`, [exchangeId]);
        const ver = await client.query(`SELECT COALESCE(max(version_no),0)+1 AS next FROM exchange_terms_versions WHERE exchange_id=$1`, [exchangeId]);
        await client.query(`INSERT INTO exchange_terms_versions(exchange_id,version_no,terms,listing_assignments,proposer_user_id) VALUES($1,$2,$3,$4::jsonb,$5)`, [exchangeId,ver.rows[0].next,terms,JSON.stringify(routedAssignments),actorUserId]);
        await client.query(`UPDATE exchanges SET terms=$2,state='NEGOTIATING',expires_at=now()+interval '72 hours',updated_at=now() WHERE id=$1`, [exchangeId,terms]);
        await client.query(`INSERT INTO exchange_events(exchange_id,actor_user_id,event_type,event_data) VALUES($1,$2,'EXCHANGE_REVISED',$3::jsonb)`, [exchangeId,actorUserId,JSON.stringify({version:ver.rows[0].next})]);
        await client.query('COMMIT');
        return { id:exchangeId,state:'NEGOTIATING',terms,listingAssignments:routedAssignments,consents:{},termsVersion:ver.rows[0].next };
      } catch(e) { try { await client.query('ROLLBACK'); } catch {} throw e; } finally { client.release(); }
    },
    async consentExchange(exchangeId, actorUserId, consent) {
      if (consent !== true) throw new Error('EXPLICIT_CONSENT_REQUIRED');
      const client = await pool.connect();
      try {
        await client.query('BEGIN');
        const ex = await client.query(`SELECT state,expires_at FROM exchanges WHERE id=$1 FOR UPDATE`, [exchangeId]);
        if (!ex.rows[0]) throw new Error('EXCHANGE_NOT_FOUND');
        if (!['PROPOSED','NEGOTIATING'].includes(ex.rows[0].state)) throw new Error('CONSENT_CLOSED');
        const memberCheck = await client.query(`SELECT consented_at FROM exchange_participants WHERE exchange_id=$1 AND user_id=$2`, [exchangeId, actorUserId]);
        if (!memberCheck.rows[0]) throw new Error('NOT_A_PARTICIPANT');
        const participantRows = await client.query(`SELECT user_id FROM exchange_participants WHERE exchange_id=$1 ORDER BY user_id`, [exchangeId]);
        await lockParticipantPairs(client, participantRows.rows.map(r => r.user_id));
        const blocked = await client.query(`SELECT 1 FROM user_blocks b JOIN exchange_participants p1 ON p1.user_id=b.blocker_user_id AND p1.exchange_id=$1 JOIN exchange_participants p2 ON p2.user_id=b.blocked_user_id AND p2.exchange_id=$1 LIMIT 1`, [exchangeId]);
        if (blocked.rows.length) throw new Error('PARTICIPANTS_BLOCKED');
        if (ex.rows[0].expires_at && new Date(ex.rows[0].expires_at).getTime() < Date.now()) {
          await client.query(`UPDATE listings l SET status='PUBLISHED',updated_at=now() FROM exchange_listings el WHERE el.exchange_id=$1 AND el.listing_id=l.id AND l.status='RESERVED'`, [exchangeId]);
          await client.query(`DELETE FROM listing_reservations WHERE exchange_id=$1`, [exchangeId]);
          await client.query(`UPDATE exchanges SET state='CANCELLED',updated_at=now() WHERE id=$1`, [exchangeId]);
          await client.query(`INSERT INTO exchange_events(exchange_id,actor_user_id,event_type) VALUES($1,$2,'EXCHANGE_EXPIRED')`, [exchangeId,actorUserId]);
          await client.query('COMMIT');
          throw new Error('EXCHANGE_EXPIRED');
        }
        await assertActiveExchangeParticipants(client, exchangeId);
        const member = await client.query(`UPDATE exchange_participants SET consented_at=COALESCE(consented_at,now()) WHERE exchange_id=$1 AND user_id=$2 RETURNING user_id`, [exchangeId,actorUserId]);
        if (!member.rows[0]) throw new Error('NOT_A_PARTICIPANT');
        const counts = await client.query(`SELECT count(*)::int AS total, count(consented_at)::int AS consented FROM exchange_participants WHERE exchange_id=$1`, [exchangeId]);
        const all = counts.rows[0].total === counts.rows[0].consented;
        if (all) {
          await client.query(`SELECT reserve_exchange_listings($1)`, [exchangeId]);
          await client.query(`UPDATE exchanges SET state='ACCEPTED',updated_at=now() WHERE id=$1`, [exchangeId]);
        } else await client.query(`UPDATE exchanges SET state='NEGOTIATING',updated_at=now() WHERE id=$1`, [exchangeId]);
        if (!memberCheck.rows[0].consented_at) await client.query(`INSERT INTO exchange_events(exchange_id,actor_user_id,event_type) VALUES($1,$2,'PARTICIPANT_CONSENTED')`, [exchangeId,actorUserId]);
        await client.query('COMMIT');
        return { id: exchangeId, state: all ? 'ACCEPTED' : 'NEGOTIATING', allConsented: all };
      } catch(e) { try { await client.query('ROLLBACK'); } catch {} throw e; } finally { client.release(); }
    },
    async startExchange(exchangeId, actorUserId) {
      const client=await pool.connect(); try { await client.query('BEGIN');
        const ex=await client.query(`SELECT state,expires_at FROM exchanges WHERE id=$1 FOR UPDATE`,[exchangeId]); if(!ex.rows[0]) throw new Error('EXCHANGE_NOT_FOUND');
        const member=await client.query(`SELECT ready_at FROM exchange_participants WHERE exchange_id=$1 AND user_id=$2`,[exchangeId,actorUserId]); if(!member.rows[0]) throw new Error('NOT_A_PARTICIPANT');
        if (ex.rows[0].expires_at && new Date(ex.rows[0].expires_at).getTime() <= Date.now() && ['PROPOSED','NEGOTIATING','ACCEPTED'].includes(ex.rows[0].state)) {
          await client.query(`UPDATE listings l SET status='PUBLISHED',updated_at=now() FROM exchange_listings el WHERE el.exchange_id=$1 AND el.listing_id=l.id AND l.status='RESERVED'`, [exchangeId]);
          await client.query(`DELETE FROM listing_reservations WHERE exchange_id=$1`, [exchangeId]);
          await client.query(`UPDATE exchanges SET state='CANCELLED',updated_at=now() WHERE id=$1`, [exchangeId]);
          await client.query(`INSERT INTO exchange_events(exchange_id,actor_user_id,event_type) VALUES($1,$2,'EXCHANGE_EXPIRED')`, [exchangeId,actorUserId]);
          await client.query('COMMIT');
          return Promise.reject(new Error('EXCHANGE_EXPIRED'));
        }
        await assertActiveExchangeParticipants(client, exchangeId);
        const participantRows=await client.query(`SELECT user_id FROM exchange_participants WHERE exchange_id=$1 ORDER BY user_id`,[exchangeId]);
        await lockParticipantPairs(client,participantRows.rows.map(r=>r.user_id));
        const blocked=await client.query(`SELECT 1 FROM user_blocks b JOIN exchange_participants p1 ON p1.user_id=b.blocker_user_id AND p1.exchange_id=$1 JOIN exchange_participants p2 ON p2.user_id=b.blocked_user_id AND p2.exchange_id=$1 LIMIT 1`,[exchangeId]);
        if(blocked.rows.length) throw new Error('PARTICIPANTS_BLOCKED');
        const c=await client.query(`SELECT count(*)::int total,count(consented_at)::int consented,count(ready_at)::int ready FROM exchange_participants WHERE exchange_id=$1`,[exchangeId]);
        if(!['ACCEPTED','IN_PROGRESS'].includes(ex.rows[0].state)||c.rows[0].total!==c.rows[0].consented) throw new Error('ALL_CONSENTS_REQUIRED');
        const marked=await client.query(`UPDATE exchange_participants SET ready_at=COALESCE(ready_at,now()) WHERE exchange_id=$1 AND user_id=$2 RETURNING ready_at`,[exchangeId,actorUserId]);
        const alreadyReady = Boolean(member.rows[0].ready_at);
        const readyCount = c.rows[0].ready + (alreadyReady ? 0 : 1);
        const allReady = readyCount === c.rows[0].total;
        if(!alreadyReady) await client.query(`INSERT INTO exchange_events(exchange_id,actor_user_id,event_type) VALUES($1,$2,'PARTICIPANT_READY')`,[exchangeId,actorUserId]);
        if(allReady && ex.rows[0].state !== 'IN_PROGRESS') {
          await client.query(`UPDATE exchanges SET state='IN_PROGRESS',updated_at=now() WHERE id=$1`,[exchangeId]);
          await client.query(`INSERT INTO exchange_events(exchange_id,actor_user_id,event_type) VALUES($1,$2,'EXCHANGE_STARTED')`,[exchangeId,actorUserId]);
        }
        await client.query('COMMIT'); return {id:exchangeId,state:allReady?'IN_PROGRESS':'ACCEPTED',allReady,readyCount:Math.min(readyCount,c.rows[0].total),totalParticipants:c.rows[0].total};
      } catch(e){try{await client.query('ROLLBACK')}catch{} throw e} finally{client.release()}
    },
    async withdrawExchangeReadiness(exchangeId, actorUserId) {
      const client = await pool.connect();
      try {
        await client.query('BEGIN');
        const ex = await client.query(`SELECT state FROM exchanges WHERE id=$1 FOR UPDATE`, [exchangeId]);
        if (!ex.rows[0]) throw new Error('EXCHANGE_NOT_FOUND');
        if (ex.rows[0].state !== 'ACCEPTED') throw new Error('READINESS_WITHDRAWAL_CLOSED');
        const member = await client.query(`SELECT ready_at FROM exchange_participants WHERE exchange_id=$1 AND user_id=$2`, [exchangeId, actorUserId]);
        if (!member.rows[0]) throw new Error('NOT_A_PARTICIPANT');
        if (member.rows[0].ready_at) {
          await client.query(`UPDATE exchange_participants SET ready_at=NULL WHERE exchange_id=$1`, [exchangeId]);
          await client.query(`INSERT INTO exchange_events(exchange_id,actor_user_id,event_type) VALUES($1,$2,'READINESS_RESET')`, [exchangeId, actorUserId]);
        }
        await client.query('COMMIT');
        return { id: exchangeId, state: 'ACCEPTED', readinessReset: Boolean(member.rows[0].ready_at) };
      } catch (error) { try { await client.query('ROLLBACK'); } catch {} throw error; } finally { client.release(); }
    },
    async handOverExchangeListing(exchangeId, listingId, actorUserId) {
      const client = await pool.connect();
      try {
        await client.query('BEGIN');
        const ex = await client.query(`SELECT state FROM exchanges WHERE id=$1 FOR UPDATE`, [exchangeId]);
        if (!ex.rows[0]) throw new Error('EXCHANGE_NOT_FOUND');
        if (ex.rows[0].state !== 'IN_PROGRESS') throw new Error('EXCHANGE_NOT_IN_PROGRESS');
        const result = await client.query(`UPDATE exchange_listing_transfers SET status='HANDED_OVER', handed_over_at=now() WHERE exchange_id=$1 AND listing_id=$2 AND offered_by_user_id=$3 AND status='PENDING' RETURNING listing_id AS "listingId", offered_by_user_id AS "offeredByUserId", recipient_user_id AS "recipientUserId", status, handed_over_at AS "handedOverAt"`, [exchangeId, listingId, actorUserId]);
        if (!result.rows[0]) {
          const row = await client.query(`SELECT offered_by_user_id FROM exchange_listing_transfers WHERE exchange_id=$1 AND listing_id=$2`, [exchangeId, listingId]);
          if (!row.rows[0]) throw new Error('TRANSFER_NOT_FOUND');
          if (row.rows[0].offered_by_user_id !== actorUserId) throw new Error('NOT_TRANSFER_OWNER');
          throw new Error('TRANSFER_NOT_PENDING');
        }
        await client.query(`INSERT INTO exchange_events(exchange_id,actor_user_id,event_type,event_data) VALUES($1,$2,'LISTING_HANDED_OVER',$3::jsonb)`, [exchangeId, actorUserId, JSON.stringify({ listingId })]);
        await enqueueTransferNotifications(client, exchangeId, actorUserId, 'LISTING_HANDED_OVER', listingId);
        await client.query('COMMIT'); return result.rows[0];
      } catch (e) { try { await client.query('ROLLBACK'); } catch {} throw e; } finally { client.release(); }
    },
    async confirmExchangeListingReceipt(exchangeId, listingId, actorUserId, received, reason = '') {
      if (received !== true && received !== false) throw new Error('EXPLICIT_RECEIPT_DECISION_REQUIRED');
      const normalized = typeof reason === 'string' ? reason.trim() : '';
      if (received === false && normalized.length < 20) throw new Error('DISPUTE_REASON_TOO_SHORT');
      if (normalized.length > 2000) throw new Error('DISPUTE_REASON_TOO_LONG');
      const client = await pool.connect();
      try {
        await client.query('BEGIN');
        const ex = await client.query(`SELECT state FROM exchanges WHERE id=$1 FOR UPDATE`, [exchangeId]);
        if (!ex.rows[0]) throw new Error('EXCHANGE_NOT_FOUND');
        if (ex.rows[0].state !== 'IN_PROGRESS') throw new Error('EXCHANGE_NOT_IN_PROGRESS');
        const transfer = await client.query(`SELECT offered_by_user_id, recipient_user_id, status FROM exchange_listing_transfers WHERE exchange_id=$1 AND listing_id=$2 FOR UPDATE`, [exchangeId, listingId]);
        if (!transfer.rows[0]) throw new Error('TRANSFER_NOT_FOUND');
        if (transfer.rows[0].recipient_user_id !== actorUserId) throw new Error('NOT_TRANSFER_RECIPIENT');
        if (transfer.rows[0].status !== 'HANDED_OVER') throw new Error('TRANSFER_NOT_HANDED_OVER');
        let resultingState = 'IN_PROGRESS';
        if (received) {
          await client.query(`UPDATE exchange_listing_transfers SET status='RECEIVED',received_at=now() WHERE exchange_id=$1 AND listing_id=$2`, [exchangeId, listingId]);
          await client.query(`INSERT INTO exchange_events(exchange_id,actor_user_id,event_type,event_data) VALUES($1,$2,'LISTING_RECEIVED',$3::jsonb)`, [exchangeId, actorUserId, JSON.stringify({ listingId })]);
          await enqueueTransferNotifications(client, exchangeId, actorUserId, 'LISTING_RECEIVED', listingId);
          const pending = await client.query(`SELECT count(*)::int AS total,count(*) FILTER (WHERE status='RECEIVED')::int AS received FROM exchange_listing_transfers WHERE exchange_id=$1`, [exchangeId]);
          if (pending.rows[0].total > 0 && pending.rows[0].total === pending.rows[0].received) {
            await client.query(`UPDATE listings l SET status='EXCHANGED',updated_at=now() FROM exchange_listings el WHERE el.exchange_id=$1 AND el.listing_id=l.id`, [exchangeId]);
            await client.query(`DELETE FROM listing_reservations WHERE exchange_id=$1`, [exchangeId]);
            await client.query(`UPDATE exchanges SET state='COMPLETED',updated_at=now() WHERE id=$1`, [exchangeId]);
            await client.query(`INSERT INTO exchange_events(exchange_id,actor_user_id,event_type) VALUES($1,$2,'EXCHANGE_COMPLETED')`, [exchangeId, actorUserId]);
            resultingState = 'COMPLETED';
          }
        } else {
          await client.query(`UPDATE exchange_listing_transfers SET status='DISPUTED',disputed_at=now() WHERE exchange_id=$1 AND listing_id=$2`, [exchangeId, listingId]);
          await client.query(`UPDATE exchanges SET state='DISPUTED',updated_at=now() WHERE id=$1`, [exchangeId]);
          await client.query(`INSERT INTO exchange_events(exchange_id,actor_user_id,event_type,event_data) VALUES($1,$2,'EXCHANGE_DISPUTED',$3::jsonb)`, [exchangeId, actorUserId, JSON.stringify({ reason: normalized, previousState: 'IN_PROGRESS', listingId })]);
          await enqueueTransferNotifications(client, exchangeId, actorUserId, 'LISTING_TRANSFER_DISPUTED', listingId);
        }
        await client.query('COMMIT');
        return { id: exchangeId, listingId, status: received ? 'RECEIVED' : 'DISPUTED', state: received ? resultingState : 'DISPUTED' };
      } catch (e) { try { await client.query('ROLLBACK'); } catch {} throw e; } finally { client.release(); }
    },
    async confirmExchangeCompletion(exchangeId, actorUserId) {
      const client=await pool.connect(); try { await client.query('BEGIN');
        const ex=await client.query(`SELECT state FROM exchanges WHERE id=$1 FOR UPDATE`,[exchangeId]); if(!ex.rows[0]) throw new Error('EXCHANGE_NOT_FOUND'); if(ex.rows[0].state!=='IN_PROGRESS') throw new Error('EXCHANGE_NOT_IN_PROGRESS');
        const member=await client.query(`SELECT completion_confirmed_at FROM exchange_participants WHERE exchange_id=$1 AND user_id=$2`,[exchangeId,actorUserId]); if(!member.rows[0]) throw new Error('NOT_A_PARTICIPANT');
        await assertActiveExchangeParticipants(client, exchangeId);
        const transferStatus = await client.query(`SELECT count(*)::int total,count(*) FILTER (WHERE status='RECEIVED')::int received FROM exchange_listing_transfers WHERE exchange_id=$1`, [exchangeId]);
        if (!transferStatus.rows[0].total || transferStatus.rows[0].total !== transferStatus.rows[0].received) throw new Error('ALL_LISTING_RECEIPTS_REQUIRED');
        const alreadyConfirmed=Boolean(member.rows[0].completion_confirmed_at);
        if(!alreadyConfirmed) await client.query(`UPDATE exchange_participants SET completion_confirmed_at=now() WHERE exchange_id=$1 AND user_id=$2 AND completion_confirmed_at IS NULL`,[exchangeId,actorUserId]);
        const c=await client.query(`SELECT count(*)::int total,count(completion_confirmed_at)::int confirmed FROM exchange_participants WHERE exchange_id=$1`,[exchangeId]); const all=c.rows[0].total===c.rows[0].confirmed;
        if(all){ await client.query(`UPDATE listings l SET status='EXCHANGED',updated_at=now() FROM exchange_listings el WHERE el.exchange_id=$1 AND el.listing_id=l.id`,[exchangeId]); await client.query(`DELETE FROM listing_reservations WHERE exchange_id=$1`,[exchangeId]); await client.query(`UPDATE exchanges SET state='COMPLETED',updated_at=now() WHERE id=$1`,[exchangeId]); }
        if(!alreadyConfirmed) await client.query(`INSERT INTO exchange_events(exchange_id,actor_user_id,event_type) VALUES($1,$2,'COMPLETION_CONFIRMED')`,[exchangeId,actorUserId]); await client.query('COMMIT'); return {id:exchangeId,state:all?'COMPLETED':'IN_PROGRESS',allConfirmed:all,alreadyConfirmed};
      } catch(e){try{await client.query('ROLLBACK')}catch{} throw e} finally{client.release()}
    },
    async openExchangeDispute(exchangeId, actorUserId, reason) {
      const normalized = typeof reason === 'string' ? reason.trim() : '';
      if (normalized.length < 20) throw new Error(typeof reason === 'string' ? 'DISPUTE_REASON_TOO_SHORT' : 'DISPUTE_REASON_REQUIRED');
      if (normalized.length > 2000) throw new Error('DISPUTE_REASON_TOO_LONG');
      const client = await pool.connect();
      try {
        await client.query('BEGIN');
        const ex = await client.query(`SELECT state FROM exchanges WHERE id=$1 FOR UPDATE`, [exchangeId]);
        if (!ex.rows[0]) throw new Error('EXCHANGE_NOT_FOUND');
        const member = await client.query(`SELECT 1 FROM exchange_participants WHERE exchange_id=$1 AND user_id=$2`, [exchangeId, actorUserId]);
        if (!member.rows[0]) throw new Error('NOT_A_PARTICIPANT');
        if (!['ACCEPTED','IN_PROGRESS'].includes(ex.rows[0].state)) throw new Error('DISPUTE_NOT_ALLOWED');
        await client.query(`UPDATE exchanges SET state='DISPUTED',updated_at=now() WHERE id=$1`, [exchangeId]);
        await client.query(`INSERT INTO exchange_events(exchange_id,actor_user_id,event_type,event_data) VALUES($1,$2,'EXCHANGE_DISPUTED',$3::jsonb)`, [exchangeId, actorUserId, JSON.stringify({ reason: normalized, previousState: ex.rows[0].state })]);
        await client.query('COMMIT');
        return { id: exchangeId, state: 'DISPUTED', dispute: { openedByUserId: actorUserId, reason: normalized } };
      } catch (error) { try { await client.query('ROLLBACK'); } catch {} throw error; } finally { client.release(); }
    },
    async resolveExchangeDispute(exchangeId, adminUserId, decision, reason) {
      if (!['RESUME','CANCEL'].includes(decision)) throw new Error('INVALID_DISPUTE_DECISION');
      const note = typeof reason === 'string' ? reason.trim() : '';
      if (note.length < 10 || note.length > 1000) throw new Error('INVALID_DISPUTE_DECISION_REASON');
      const client = await pool.connect();
      try {
        await client.query('BEGIN');
        const ex = await client.query(`SELECT state FROM exchanges WHERE id=$1 FOR UPDATE`, [exchangeId]);
        if (!ex.rows[0] || ex.rows[0].state !== 'DISPUTED') throw new Error('DISPUTE_NOT_OPEN');
        const opened = await client.query(`SELECT event_data FROM exchange_events WHERE exchange_id=$1 AND event_type='EXCHANGE_DISPUTED' ORDER BY created_at DESC,id DESC LIMIT 1`, [exchangeId]);
        if (!opened.rows[0]) throw new Error('DISPUTE_NOT_OPEN');
        if (decision === 'RESUME') {
          const previousState = opened.rows[0].event_data?.previousState;
          if (!['ACCEPTED','IN_PROGRESS'].includes(previousState)) throw new Error('DISPUTE_CANNOT_RESUME');
          await client.query(`UPDATE exchanges SET state=$2,updated_at=now() WHERE id=$1`, [exchangeId, previousState]);
          await client.query(`UPDATE exchange_listing_transfers SET status='HANDED_OVER',disputed_at=NULL WHERE exchange_id=$1 AND status='DISPUTED'`, [exchangeId]);
        } else {
          const progressed = await client.query(`SELECT 1 FROM exchange_listing_transfers WHERE exchange_id=$1 AND status <> 'PENDING' LIMIT 1`, [exchangeId]);
          if (progressed.rows[0]) throw new Error('DISPUTE_CANCELLATION_REQUIRES_TRANSFER_RECONCILIATION');
          await client.query(`UPDATE listings l SET status='PUBLISHED',updated_at=now() FROM exchange_listings el WHERE el.exchange_id=$1 AND el.listing_id=l.id AND l.status='RESERVED'`, [exchangeId]);
          await client.query(`DELETE FROM listing_reservations WHERE exchange_id=$1`, [exchangeId]);
          await client.query(`UPDATE exchanges SET state='CANCELLED',updated_at=now() WHERE id=$1`, [exchangeId]);
        }
        await client.query(`INSERT INTO exchange_events(exchange_id,actor_user_id,event_type,event_data) VALUES($1,$2,'EXCHANGE_DISPUTE_RESOLVED',$3::jsonb)`, [exchangeId, adminUserId, JSON.stringify({ decision, reason: note })]);
        // Notify every participant; keep the administrator's confidential reasoning out of inbox payloads.
        await client.query(
          `INSERT INTO notification_outbox(user_id,event_type,payload)
           SELECT ep.user_id, 'EXCHANGE_UPDATED',
                  jsonb_build_object('exchangeId',$1::text,'event','EXCHANGE_DISPUTE_RESOLVED','decision',$2::text)
           FROM exchange_participants ep WHERE ep.exchange_id=$1`,
          [exchangeId, decision]
        );
        await client.query('COMMIT');
        return { id: exchangeId, state: decision === 'RESUME' ? opened.rows[0].event_data.previousState : 'CANCELLED', decision };
      } catch (error) { try { await client.query('ROLLBACK'); } catch {} throw error; } finally { client.release(); }
    },
    async rejectExchange(exchangeId, actorUserId) {
      const client = await pool.connect();
      try {
        await client.query('BEGIN');
        const exchange = await client.query(`SELECT state FROM exchanges WHERE id=$1 FOR UPDATE`, [exchangeId]);
        if (!exchange.rows[0]) throw new Error('EXCHANGE_NOT_FOUND');
        const member = await client.query(`SELECT 1 FROM exchange_participants WHERE exchange_id=$1 AND user_id=$2`, [exchangeId, actorUserId]);
        if (!member.rows[0]) throw new Error('NOT_A_PARTICIPANT');
        if (!['PROPOSED', 'NEGOTIATING'].includes(exchange.rows[0].state)) throw new Error('EXCHANGE_NOT_REJECTABLE');
        await assertActiveExchangeParticipants(client, exchangeId);
        await client.query(`UPDATE listings l SET status='PUBLISHED',updated_at=now() FROM exchange_listings el WHERE el.exchange_id=$1 AND el.listing_id=l.id AND l.status='RESERVED'`, [exchangeId]);
        await client.query(`DELETE FROM listing_reservations WHERE exchange_id=$1`, [exchangeId]);
        await client.query(`UPDATE exchanges SET state='REJECTED',updated_at=now() WHERE id=$1`, [exchangeId]);
        await client.query(`INSERT INTO exchange_events(exchange_id,actor_user_id,event_type) VALUES($1,$2,'EXCHANGE_REJECTED')`, [exchangeId, actorUserId]);
        await client.query('COMMIT');
        return { id: exchangeId, state: 'REJECTED' };
      } catch (error) { try { await client.query('ROLLBACK'); } catch {} throw error; }
      finally { client.release(); }
    },
    async cancelExchange(exchangeId, actorUserId) {
      const client=await pool.connect(); try { await client.query('BEGIN'); const ex=await client.query(`SELECT state FROM exchanges WHERE id=$1 FOR UPDATE`,[exchangeId]); if(!ex.rows[0]) throw new Error('EXCHANGE_NOT_FOUND');
        const member=await client.query(`SELECT 1 FROM exchange_participants WHERE exchange_id=$1 AND user_id=$2`,[exchangeId,actorUserId]); if(!member.rows[0]) throw new Error('NOT_A_PARTICIPANT');
        if(!['PROPOSED','NEGOTIATING','ACCEPTED','IN_PROGRESS'].includes(ex.rows[0].state)) throw new Error('EXCHANGE_NOT_CANCELLABLE');
        await assertActiveExchangeParticipants(client, exchangeId);
        const transfers = await client.query(`SELECT count(*)::int AS total FROM exchange_listing_transfers WHERE exchange_id=$1 AND status <> 'PENDING'`, [exchangeId]);
        if (transfers.rows[0]?.total > 0) throw new Error('EXCHANGE_CANCELLATION_REQUIRES_TRANSFER_RECONCILIATION');
        await client.query(`UPDATE listings l SET status='PUBLISHED',updated_at=now() FROM exchange_listings el WHERE el.exchange_id=$1 AND el.listing_id=l.id AND l.status='RESERVED'`,[exchangeId]);
        await client.query(`DELETE FROM listing_reservations WHERE exchange_id=$1`,[exchangeId]); await client.query(`UPDATE exchanges SET state='CANCELLED',updated_at=now() WHERE id=$1`,[exchangeId]);
        await client.query(`INSERT INTO exchange_events(exchange_id,actor_user_id,event_type) VALUES($1,$2,'EXCHANGE_CANCELLED')`,[exchangeId,actorUserId]); await client.query('COMMIT'); return {id:exchangeId,state:'CANCELLED'};
      } catch(e){try{await client.query('ROLLBACK')}catch{} throw e} finally{client.release()}
    }
  };
}
