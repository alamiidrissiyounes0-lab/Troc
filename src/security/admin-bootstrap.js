const BOOTSTRAP_LOCK_KEY = '1414677316';

export async function bootstrapFirstAdmin({ pool, email, confirmation }) {
  if (!pool || typeof pool.connect !== 'function') throw new Error('PG_TRANSACTION_POOL_REQUIRED');
  if (typeof email !== 'string' || email.trim().length < 3 || email.trim().length > 254) throw new Error('VALID_ADMIN_EMAIL_REQUIRED');
  if (confirmation !== 'I_UNDERSTAND_THIS_CREATES_THE_FIRST_TROC_ADMIN') throw new Error('BOOTSTRAP_CONFIRMATION_REQUIRED');
  const normalizedEmail = email.trim().toLowerCase();
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    await client.query('SELECT pg_advisory_xact_lock($1::bigint)', [BOOTSTRAP_LOCK_KEY]);
    const admins = await client.query("SELECT id FROM users WHERE role='ADMIN' LIMIT 1");
    if (admins.rowCount) throw new Error('ADMIN_ALREADY_EXISTS');
    const target = await client.query("SELECT id,account_status FROM users WHERE lower(email)=$1 FOR UPDATE", [normalizedEmail]);
    if (!target.rowCount) throw new Error('BOOTSTRAP_USER_NOT_FOUND');
    if (target.rows[0].account_status !== 'ACTIVE') throw new Error('BOOTSTRAP_USER_NOT_ACTIVE');
    const updated = await client.query("UPDATE users SET role='ADMIN' WHERE id=$1 AND role='MEMBER' RETURNING id", [target.rows[0].id]);
    if (updated.rowCount !== 1) throw new Error('BOOTSTRAP_ROLE_UPDATE_FAILED');
    await client.query(
      `INSERT INTO admin_role_events(target_user_id, actor_user_id, action, source)
       VALUES($1, NULL, 'BOOTSTRAP_GRANTED', 'FIRST_ADMIN_BOOTSTRAP')`,
      [target.rows[0].id]
    );
    await client.query('COMMIT');
    return { userId: target.rows[0].id, email: normalizedEmail, role: 'ADMIN' };
  } catch (error) {
    try { await client.query('ROLLBACK'); } catch {}
    throw error;
  } finally {
    client.release();
  }
}
