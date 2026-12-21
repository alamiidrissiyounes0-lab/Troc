// PostgreSQL maintenance operations for exchange expiry and leased notification delivery.
export function createPostgresExchangeMaintenance(pool) {
  if (!pool || typeof pool.query !== 'function') throw new TypeError('POSTGRES_POOL_REQUIRED');
  return {
    async expireDueExchanges({ limit = 100 } = {}) {
      const bounded = Math.max(1, Math.min(500, Number(limit) || 100));
      const result = await pool.query(`
        WITH due AS (
          SELECT id FROM exchanges
          WHERE state IN ('PROPOSED','NEGOTIATING','ACCEPTED')
            AND expires_at IS NOT NULL AND expires_at <= now()
          ORDER BY expires_at
          LIMIT $1
          FOR UPDATE SKIP LOCKED
        ), released AS (
          UPDATE listings l SET status='PUBLISHED', updated_at=now()
          FROM exchange_listings el, due
          WHERE el.exchange_id=due.id AND el.listing_id=l.id AND l.status='RESERVED'
          RETURNING l.id
        ), reservations AS (
          DELETE FROM listing_reservations lr USING due
          WHERE lr.exchange_id=due.id RETURNING lr.exchange_id
        ), expired AS (
          UPDATE exchanges e SET state='CANCELLED', updated_at=now()
          FROM due WHERE e.id=due.id
          RETURNING e.id
        ), logged AS (
          INSERT INTO exchange_events(exchange_id,event_type,event_data)
          SELECT id,'EXCHANGE_EXPIRED',jsonb_build_object('reason','DEADLINE_REACHED') FROM expired
          RETURNING exchange_id
        )
        SELECT id FROM expired ORDER BY id
      `, [bounded]);
      return { expiredCount: result.rowCount ?? result.rows.length, exchangeIds: result.rows.map(r => r.id) };
    },
    async getNotificationPreferences(userId) {
      const result = await pool.query(`SELECT COALESCE(p.messages_enabled,true) AS messages, COALESCE(p.exchange_updates_enabled,true) AS exchange_updates, COALESCE(p.community_updates_enabled,false) AS community_updates, COALESCE(p.marketing_enabled,false) AS marketing FROM users u LEFT JOIN notification_preferences p ON p.user_id=u.id WHERE u.id=$1`, [userId]);
      if (!result.rows[0]) return null;
      const r=result.rows[0]; return { userId, messages:r.messages, exchangeUpdates:r.exchange_updates, communityUpdates:r.community_updates, marketing:r.marketing, security:true };
    },
    async updateNotificationPreferences(userId, input) {
      const result = await pool.query(`INSERT INTO notification_preferences(user_id,messages_enabled,exchange_updates_enabled,community_updates_enabled,marketing_enabled)
        SELECT id,$2,$3,$4,$5 FROM users WHERE id=$1 AND account_status='ACTIVE'
        ON CONFLICT(user_id) DO UPDATE SET messages_enabled=EXCLUDED.messages_enabled, exchange_updates_enabled=EXCLUDED.exchange_updates_enabled, community_updates_enabled=EXCLUDED.community_updates_enabled, marketing_enabled=EXCLUDED.marketing_enabled, updated_at=now()
        RETURNING messages_enabled,exchange_updates_enabled,community_updates_enabled,marketing_enabled`, [userId,input.messages,input.exchangeUpdates,input.communityUpdates,input.marketing]);
      const r=result.rows[0]; if(!r) return null; return { userId, messages:r.messages_enabled, exchangeUpdates:r.exchange_updates_enabled, communityUpdates:r.community_updates_enabled, marketing:r.marketing_enabled, security:true };
    },
    async claimNotificationOutbox({ limit = 50, workerId = `worker-${process.pid}`, leaseSeconds = 300 } = {}) {
      const bounded = Math.max(1, Math.min(200, Number(limit) || 50));
      const lease = Math.max(30, Math.min(3600, Number(leaseSeconds) || 300));
      const result = await pool.query(`
        WITH picked AS (
          SELECT n.id FROM notification_outbox n
          JOIN users u ON u.id=n.user_id AND u.account_status='ACTIVE'
          WHERE ((n.status IN ('PENDING','RETRY') AND n.next_attempt_at <= now())
             OR (n.status='PROCESSING' AND n.lease_expires_at <= now()))
          ORDER BY n.created_at
          FOR UPDATE OF n SKIP LOCKED LIMIT $1
        )
        UPDATE notification_outbox n
        SET status='PROCESSING', attempts=attempts+1, updated_at=now(),
            locked_by=$2, lease_expires_at=now() + ($3::text || ' seconds')::interval
        FROM picked WHERE n.id=picked.id
        RETURNING n.id,n.user_id,n.event_type,n.payload,n.attempts,n.lease_expires_at
      `, [bounded, String(workerId).slice(0,120), lease]);
      return result.rows;
    },
    async isNotificationRecipientActive(userId) {
      const result = await pool.query(`SELECT 1 FROM users WHERE id=$1 AND account_status='ACTIVE' LIMIT 1`, [userId]);
      return Boolean(result.rows[0]);
    },
    async shouldDeliverNotification(userId, eventType) {
      const result = await pool.query(`SELECT
        CASE WHEN $2 LIKE 'SECURITY_%' THEN true
             WHEN $2='EXCHANGE_MESSAGE' THEN COALESCE(p.messages_enabled,true)
             WHEN $2='EXCHANGE_UPDATED' THEN COALESCE(p.exchange_updates_enabled,true)
             WHEN $2 LIKE 'COMMUNITY_%' THEN COALESCE(p.community_updates_enabled,false)
             WHEN $2 LIKE 'MARKETING_%' THEN COALESCE(p.marketing_enabled,false)
             ELSE true END AS allowed
        FROM users u LEFT JOIN notification_preferences p ON p.user_id=u.id
        WHERE u.id=$1 AND u.account_status='ACTIVE' LIMIT 1`, [userId, eventType]);
      return Boolean(result.rows[0]?.allowed);
    },
    async suppressNotificationOutbox(id, workerId) {
      const result = await pool.query(`UPDATE notification_outbox SET status='SUPPRESSED', updated_at=now(), locked_by=NULL, lease_expires_at=NULL
        WHERE id=$1 AND status='PROCESSING' AND locked_by=$2`, [id, workerId]);
      return (result.rowCount ?? 0) === 1;
    },
    async deferNotificationOutbox(id, workerId, delaySeconds = 900) {
      const delay = Math.max(60, Math.min(86400, Number(delaySeconds) || 900));
      const result = await pool.query(`UPDATE notification_outbox SET
        status='PENDING', attempts=GREATEST(attempts-1,0),
        next_attempt_at=now() + ($3::text || ' seconds')::interval,
        updated_at=now(), locked_by=NULL, lease_expires_at=NULL
        WHERE id=$1 AND status='PROCESSING' AND locked_by=$2`, [id, workerId, delay]);
      return (result.rowCount ?? 0) === 1;
    },
    async completeNotificationOutbox(id, workerId) {
      const result = await pool.query(`UPDATE notification_outbox
        SET status='SENT', sent_at=now(), updated_at=now(), locked_by=NULL, lease_expires_at=NULL
        WHERE id=$1 AND status='PROCESSING' AND ($2::text IS NULL OR locked_by=$2)`, [id, workerId ?? null]);
      return (result.rowCount ?? 0) === 1;
    },
    async retryNotificationOutbox(id, errorCode = 'DELIVERY_FAILED', workerId) {
      const result = await pool.query(`UPDATE notification_outbox SET
        status=CASE WHEN attempts >= 8 THEN 'DEAD' ELSE 'RETRY' END,
        last_error_code=$2,
        next_attempt_at=now() + LEAST(interval '6 hours', interval '30 seconds' * power(2, LEAST(attempts,10))),
        updated_at=now(), locked_by=NULL, lease_expires_at=NULL
        WHERE id=$1 AND status='PROCESSING' AND ($3::text IS NULL OR locked_by=$3)`,
      [id, String(errorCode).slice(0,80), workerId ?? null]);
      return (result.rowCount ?? 0) === 1;
    }
  };
}
