export function createPostgresAuthRepository(pool) {
  if (!pool || typeof pool.query !== 'function') throw new Error('PG_POOL_REQUIRED');
  return {
    async setMemberAccountStatus({ targetUserId, actorUserId, status, reason, now = new Date() }) {
      if (!['ACTIVE','SUSPENDED'].includes(status)) throw new Error('INVALID_ACCOUNT_STATUS_ACTION');
      if (targetUserId === actorUserId) throw new Error('CANNOT_CHANGE_OWN_ACCOUNT_STATUS');
      const client = await pool.connect();
      try {
        await client.query('BEGIN');
        await client.query("SELECT pg_advisory_xact_lock(hashtext('troc-admin-account-status'))");
        const target = await client.query('SELECT id, role, account_status FROM users WHERE id=$1 FOR UPDATE', [targetUserId]);
        if (!target.rows[0]) throw new Error('ACCOUNT_NOT_FOUND');
        if (target.rows[0].role === 'ADMIN') throw new Error('ADMIN_ACCOUNT_STATUS_REQUIRES_DBA');
        const expected = status === 'SUSPENDED' ? 'ACTIVE' : 'SUSPENDED';
        if (target.rows[0].account_status !== expected) throw new Error('ACCOUNT_STATUS_CONFLICT');
        const updated = await client.query('UPDATE users SET account_status=$2, updated_at=$3 WHERE id=$1 AND account_status=$4 RETURNING id, account_status', [targetUserId, status, now, expected]);
        if ((updated.rowCount ?? 0) !== 1) throw new Error('ACCOUNT_STATUS_CONFLICT');
        await client.query('INSERT INTO admin_account_events(target_user_id,actor_user_id,action,reason) VALUES($1,$2,$3,$4)', [targetUserId, actorUserId, status === 'SUSPENDED' ? 'SUSPENDED' : 'REACTIVATED', reason]);
        await client.query('COMMIT');
        return { userId: targetUserId, accountStatus: status };
      } catch (error) { try { await client.query('ROLLBACK'); } catch {} throw error; }
      finally { client.release(); }
    },
    async createUser({ email, passwordHash }) {
      try {
        const { rows } = await pool.query(
          `INSERT INTO users(email, password_hash, account_status) VALUES($1,$2,'ACTIVE') RETURNING id,email,account_status`,
          [email, passwordHash]
        );
        return mapUser(rows[0]);
      } catch (error) { if (error.code === '23505') error.code = 'USER_EXISTS'; throw error; }
    },
    async findUserById(userId) {
      const { rows } = await pool.query('SELECT id,email,password_hash,account_status,role FROM users WHERE id=$1 LIMIT 1', [userId]);
      return rows[0] ? mapUser(rows[0]) : null;
    },
    async updatePasswordAndRevokeSessions(userId, passwordHash, expectedPasswordHash, now) {
      if (typeof pool.connect !== 'function') throw new Error('PG_TRANSACTION_CLIENT_REQUIRED');
      const client = await pool.connect();
      try {
        await client.query('BEGIN');
        const updated = await client.query("UPDATE users SET password_hash=$2 WHERE id=$1 AND account_status='ACTIVE' AND password_hash=$3 RETURNING id", [userId, passwordHash, expectedPasswordHash]);
        if ((updated.rowCount ?? 0) !== 1) { await client.query('ROLLBACK'); return false; }
        await client.query('UPDATE user_sessions SET revoked_at=$2 WHERE user_id=$1 AND revoked_at IS NULL', [userId, now]);
        await client.query('COMMIT');
        return true;
      } catch (error) { try { await client.query('ROLLBACK'); } catch {} throw error; }
      finally { client.release(); }
    },
    async findUserByEmail(email) {
      const { rows } = await pool.query('SELECT id,email,password_hash,account_status,role FROM users WHERE email=$1 LIMIT 1', [email]);
      return rows[0] ? mapUser(rows[0]) : null;
    },
    async createSession({ userId, tokenHash, expiresAt }) {
      await pool.query('INSERT INTO user_sessions(user_id,token_hash,expires_at) VALUES($1,$2,$3)', [userId, tokenHash, expiresAt]);
    },
    async findActiveSession(tokenHash, now) {
      const { rows } = await pool.query(
        `SELECT u.id,u.email,u.account_status,u.role FROM user_sessions s JOIN users u ON u.id=s.user_id
         WHERE s.token_hash=$1 AND s.revoked_at IS NULL AND s.expires_at>$2
           AND u.account_status='ACTIVE' LIMIT 1`, [tokenHash, now]
      );
      return rows[0] ? mapUser(rows[0]) : null;
    },
    async revokeSession(tokenHash, now) {
      await pool.query('UPDATE user_sessions SET revoked_at=$2 WHERE token_hash=$1 AND revoked_at IS NULL', [tokenHash, now]);
    },
    async listUserSessions(userId, now) {
      const { rows } = await pool.query(
        `SELECT id,created_at,expires_at FROM user_sessions WHERE user_id=$1 AND revoked_at IS NULL AND expires_at>$2 ORDER BY created_at DESC`, [userId, now]
      );
      return rows.map(row => ({ id:row.id, createdAt:row.created_at, expiresAt:row.expires_at }));
    },
    async revokeUserSession(userId, sessionId, now) {
      const result = await pool.query(
        'UPDATE user_sessions SET revoked_at=$3 WHERE user_id=$1 AND id=$2 AND revoked_at IS NULL AND expires_at>$3', [userId, sessionId, now]
      );
      return (result.rowCount ?? 0) === 1;
    },
    async revokeAllSessions(userId, now) {
      const result = await pool.query(
        'UPDATE user_sessions SET revoked_at=$2 WHERE user_id=$1 AND revoked_at IS NULL', [userId, now]
      );
      return result.rowCount ?? 0;
    }
  };
}
function mapUser(row) {
  return { id: row.id, email: row.email, passwordHash: row.password_hash, accountStatus: row.account_status, role: row.role ?? 'MEMBER' };
}
