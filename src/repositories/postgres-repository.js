// PostgreSQL adapter for the TROC 2.1 schema. The pool is injected to keep tests deterministic.
export function createPostgresRepository(pool) {
  if (!pool || typeof pool.query !== 'function' || typeof pool.connect !== 'function') {
    throw new TypeError('A PostgreSQL-compatible pool is required');
  }

  return {
    async getExchange(id) {
      const exchangeResult = await pool.query(
        `SELECT id, initiator_user_id, state, exchange_type, terms, expires_at, created_at, updated_at
         FROM exchanges WHERE id = $1`, [id]
      );
      if (!exchangeResult.rows[0]) return null;
      const [participants, events] = await Promise.all([
        pool.query(
          `SELECT user_id, participant_order, consented_at, ready_at, completion_confirmed_at
           FROM exchange_participants WHERE exchange_id = $1 ORDER BY participant_order`, [id]
        ),
        pool.query(
          `SELECT actor_user_id, event_type, event_data, created_at
           FROM exchange_events WHERE exchange_id = $1 ORDER BY created_at, id`, [id]
        )
      ]);
      const row = exchangeResult.rows[0];
      return {
        id: row.id,
        initiatorUserId: row.initiator_user_id,
        state: row.state,
        exchangeType: row.exchange_type,
        terms: row.terms,
        expiresAt: row.expires_at,
        createdAt: row.created_at,
        updatedAt: row.updated_at,
        participants: participants.rows.map(p => ({
          userId: p.user_id,
          order: p.participant_order,
          consentedAt: p.consented_at,
          readyAt: p.ready_at,
          completionConfirmedAt: p.completion_confirmed_at
        })),
        events: events.rows.map(e => ({
          actorId: e.actor_user_id,
          type: e.event_type,
          data: e.event_data,
          createdAt: e.created_at
        }))
      };
    },

    async saveExchange(exchange) {
      const client = await pool.connect();
      try {
        await client.query('BEGIN');
        const updated = await client.query(
          `UPDATE exchanges SET state = $2, updated_at = $3
           WHERE id = $1 RETURNING id, state, updated_at`,
          [exchange.id, exchange.state, exchange.updatedAt]
        );
        if (!updated.rows[0]) throw new Error('EXCHANGE_NOT_FOUND');
        const lastEvent = exchange.events?.at(-1);
        if (lastEvent) {
          await client.query(
            `INSERT INTO exchange_events(exchange_id, actor_user_id, event_type, event_data)
             VALUES ($1, $2, $3, $4::jsonb)`,
            [exchange.id, lastEvent.actorId ?? null, lastEvent.type, JSON.stringify({ state: lastEvent.state })]
          );
        }
        await client.query('COMMIT');
        return { ...exchange, state: updated.rows[0].state, updatedAt: updated.rows[0].updated_at };
      } catch (error) {
        try { await client.query('ROLLBACK'); } catch { /* preserve original error */ }
        throw error;
      } finally {
        client.release();
      }
    }
  };
}
