const ALLOWED = new Set(['INTERESTED', 'NOT_INTERESTED', 'HIDE_LISTING']);

export function createPostgresSwapFeedbackRepository(pool) {
  if (!pool || typeof pool.query !== 'function') throw new TypeError('A PostgreSQL-compatible pool is required');
  return {
    async setSwapFeedback({ userId, listingId, feedback }) {
      if (!ALLOWED.has(feedback)) throw new Error('INVALID_SWAP_FEEDBACK');
      const result = await pool.query(
        `INSERT INTO swap_member_feedback(user_id, listing_id, feedback)
         SELECT $1, l.id, $3 FROM listings l
         WHERE l.id=$2 AND l.owner_user_id<>$1 AND l.status='PUBLISHED' AND l.listing_mode='EXCHANGE'
         ON CONFLICT(user_id, listing_id) DO UPDATE SET feedback=EXCLUDED.feedback, updated_at=now()
         RETURNING listing_id, feedback, updated_at`, [userId, listingId, feedback]
      );
      if (!result.rows[0]) throw new Error('SWAP_FEEDBACK_TARGET_NOT_FOUND');
      const row = result.rows[0];
      return { listingId: row.listing_id, feedback: row.feedback, updatedAt: row.updated_at };
    },
    async listSwapFeedback(userId) {
      const result = await pool.query(
        `SELECT listing_id, feedback, updated_at FROM swap_member_feedback WHERE user_id=$1`, [userId]
      );
      return result.rows.map(row => ({ listingId: row.listing_id, feedback: row.feedback, updatedAt: row.updated_at }));
    },
    async deleteSwapFeedback({ userId, listingId }) {
      const result = await pool.query('DELETE FROM swap_member_feedback WHERE user_id=$1 AND listing_id=$2 RETURNING listing_id', [userId, listingId]);
      return Boolean(result.rows[0]);
    }
  };
}
