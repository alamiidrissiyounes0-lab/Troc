import { createHash } from 'node:crypto';

/**
 * Cross-instance PostgreSQL login limiter.
 * Each check atomically reserves one attempt in a shared fixed window.
 * Successful authentication deletes the bucket. No process-local state is used.
 */
export function createPostgresLoginRateLimiter({ pool, clock = () => Date.now(), windowMs = 15 * 60 * 1000, maxAttempts = 8 }) {
  if (!pool || typeof pool.query !== 'function') throw new TypeError('POSTGRES_POOL_REQUIRED');
  if (!Number.isSafeInteger(windowMs) || windowMs < 1 || !Number.isSafeInteger(maxAttempts) || maxAttempts < 1) throw new Error('INVALID_LOGIN_LIMITER_CONFIG');
  const keyFor = (email, source) => createHash('sha256').update(`${String(email)}\0${String(source)}`).digest('hex');

  return {
    async check(identity, source = 'unknown') {
      const key = keyFor(identity, source);
      const result = await pool.query(
        `INSERT INTO auth_rate_limit_buckets(key_hash, attempts, reset_at, updated_at)
         VALUES($1, 1, now() + ($2::text || ' milliseconds')::interval, now())
         ON CONFLICT(key_hash) DO UPDATE SET
           attempts = CASE WHEN auth_rate_limit_buckets.reset_at <= now() THEN 1
                           ELSE LEAST(auth_rate_limit_buckets.attempts + 1, $3 + 1) END,
           reset_at = CASE WHEN auth_rate_limit_buckets.reset_at <= now()
                           THEN now() + ($2::text || ' milliseconds')::interval
                           ELSE auth_rate_limit_buckets.reset_at END,
           updated_at = now()
         RETURNING attempts, reset_at`,
        [key, windowMs, maxAttempts]
      );
      const row = result.rows[0];
      const allowed = Number(row.attempts) <= maxAttempts;
      return allowed
        ? { allowed: true, key }
        : { allowed: false, retryAfterSeconds: Math.max(1, Math.ceil((new Date(row.reset_at).getTime() - clock()) / 1000)) };
    },
    async recordFailure() {
      // The attempt is reserved atomically by check(), before password verification.
    },
    async reset(key) {
      if (typeof key !== 'string' || !/^[a-f0-9]{64}$/.test(key)) return;
      await pool.query('DELETE FROM auth_rate_limit_buckets WHERE key_hash=$1', [key]);
    }
  };
}
