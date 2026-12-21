// Durable, user-scoped in-app notification history.
export function createPostgresNotificationInbox(pool) {
  if (!pool || typeof pool.query !== 'function') throw new TypeError('POSTGRES_POOL_REQUIRED');
  return {
    async listNotifications(userId, { limit = 20, offset = 0, unreadOnly = false, category = 'ALL' } = {}) {
      const safeLimit = Math.min(50, Math.max(1, Number.parseInt(limit, 10) || 20));
      const safeOffset = Math.max(0, Number.parseInt(offset, 10) || 0);
      const result = await pool.query(
        `SELECT id, event_type, payload, created_at, read_at
         FROM notification_inbox WHERE user_id=$1 AND ($2::boolean=false OR read_at IS NULL)
           AND ($3::text='ALL' OR
             ($3::text='TRANSFERS' AND (payload->>'event' IN ('LISTING_HANDED_OVER','LISTING_RECEIVED') OR (payload->>'event' LIKE 'FREE_LOAN_%' AND payload->>'event' NOT LIKE '%DISPUT%'))) OR
             ($3::text='DISPUTES' AND (payload->>'event' LIKE '%DISPUT%' OR event_type LIKE '%DISPUT%')) OR
             ($3::text='MESSAGES' AND event_type LIKE '%MESSAGE%') OR
             ($3::text='OTHER' AND COALESCE(payload->>'event','') NOT IN ('LISTING_HANDED_OVER','LISTING_RECEIVED') AND COALESCE(payload->>'event','') NOT LIKE 'FREE_LOAN_%' AND COALESCE(payload->>'event','') NOT LIKE '%DISPUT%' AND event_type NOT LIKE '%MESSAGE%'))
         ORDER BY created_at DESC, id DESC LIMIT $4 OFFSET $5`,
        [userId, Boolean(unreadOnly), ['ALL','TRANSFERS','DISPUTES','MESSAGES','OTHER'].includes(category) ? category : 'ALL', safeLimit, safeOffset]);
      return result.rows.map(row => ({ id: String(row.id), eventType: row.event_type, payload: row.payload, createdAt: row.created_at, readAt: row.read_at }));
    },
    async markNotificationRead(userId, notificationId) {
      const result = await pool.query(`UPDATE notification_inbox SET read_at=COALESCE(read_at,now()) WHERE id=$1 AND user_id=$2 RETURNING id`, [notificationId, userId]);
      return result.rowCount === 1;
    },
    async markAllNotificationsRead(userId) {
      const result = await pool.query(`UPDATE notification_inbox SET read_at=now() WHERE user_id=$1 AND read_at IS NULL`, [userId]);
      return result.rowCount;
    },
    async countUnreadNotifications(userId) {
      const result = await pool.query(`SELECT count(*)::int AS count FROM notification_inbox WHERE user_id=$1 AND read_at IS NULL`, [userId]);
      return result.rows[0]?.count ?? 0;
    }
  };
}
