/**
 * Serverless-safe exchange message subscription.
 *
 * PostgreSQL LISTEN requires a pinned connection for the lifetime of the stream.
 * Neon Functions instances are ephemeral, so use short, bounded polling queries
 * instead. The high-water mark is captured before the subscription is returned;
 * every message committed after that point is delivered in ascending ID order.
 */
export function createPostgresPollingMessageSubscription({ pool, intervalMs = 1200, batchSize = 250 }) {
  if (!pool || typeof pool.query !== 'function') throw new TypeError('POSTGRES_POOL_REQUIRED');
  if (!Number.isSafeInteger(intervalMs) || intervalMs < 250 || intervalMs > 30_000) throw new Error('INVALID_POLL_INTERVAL');
  if (!Number.isSafeInteger(batchSize) || batchSize < 1 || batchSize > 1000) throw new Error('INVALID_POLL_BATCH_SIZE');

  return async function subscribeExchangeMessages(exchangeId, actorUserId, listener) {
    if (typeof listener !== 'function') throw new Error('MESSAGE_LISTENER_REQUIRED');

    const member = await pool.query(
      `SELECT 1 FROM exchange_participants ep
       JOIN users u ON u.id=ep.user_id
       WHERE ep.exchange_id=$1 AND ep.user_id=$2 AND u.account_status='ACTIVE'`,
      [exchangeId, actorUserId]
    );
    if (!member.rows[0]) {
      const exists = await pool.query('SELECT 1 FROM exchanges WHERE id=$1', [exchangeId]);
      throw new Error(exists.rows[0] ? 'NOT_A_PARTICIPANT' : 'EXCHANGE_NOT_FOUND');
    }

    const highWater = await pool.query(
      'SELECT COALESCE(MAX(id), 0)::text AS id FROM exchange_messages WHERE exchange_id=$1',
      [exchangeId]
    );
    let lastSeenId = String(highWater.rows[0]?.id ?? '0');
    let active = true;
    let timer = null;

    const poll = async () => {
      if (!active) return;
      try {
        const result = await pool.query(
          `SELECT m.id::text AS "messageId", m.exchange_id AS "exchangeId",
                  m.sender_user_id AS "senderUserId"
           FROM exchange_messages m
           WHERE m.exchange_id=$1 AND m.id>$2::bigint
             AND EXISTS (
               SELECT 1 FROM exchange_participants ep
               JOIN users u ON u.id=ep.user_id
               WHERE ep.exchange_id=m.exchange_id AND ep.user_id=$3
                 AND u.account_status='ACTIVE'
             )
           ORDER BY m.id ASC LIMIT $4`,
          [exchangeId, lastSeenId, actorUserId, batchSize]
        );
        for (const row of result.rows) {
          if (!active) break;
          lastSeenId = String(row.messageId);
          try { listener(row); } catch { /* a disconnected consumer must not break polling */ }
        }
      } catch {
        // Transient database failures are retried on the next bounded poll.
      } finally {
        if (active) timer = setTimeout(poll, intervalMs);
      }
    };

    timer = setTimeout(poll, intervalMs);
    return async () => {
      if (!active) return;
      active = false;
      if (timer) clearTimeout(timer);
    };
  };
}
