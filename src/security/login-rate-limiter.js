import { createHash } from 'node:crypto';

// Process-local defence in depth. Production deployments with multiple instances
// must replace this with a shared atomic limiter (for example Redis/PostgreSQL).
export function createLoginRateLimiter({ clock = () => Date.now(), windowMs = 15 * 60 * 1000, maxAttempts = 8, maxEntries = 10_000 } = {}) {
  if (!Number.isSafeInteger(windowMs) || windowMs < 1 || !Number.isSafeInteger(maxAttempts) || maxAttempts < 1 || !Number.isSafeInteger(maxEntries) || maxEntries < 1) {
    throw new Error('INVALID_LOGIN_LIMITER_CONFIG');
  }
  const buckets = new Map();
  const keyFor = (email, source) => createHash('sha256').update(`${String(email)}\0${String(source)}`).digest('hex');
  function prune(now) {
    for (const [key, bucket] of buckets) if (bucket.resetAt <= now) buckets.delete(key);
    while (buckets.size > maxEntries) buckets.delete(buckets.keys().next().value);
  }
  return {
    check(email, source = 'unknown') {
      const now = clock(); prune(now);
      const key = keyFor(email, source);
      const bucket = buckets.get(key);
      if (!bucket || bucket.resetAt <= now) return { allowed: true, key };
      if (bucket.attempts < maxAttempts) return { allowed: true, key };
      return { allowed: false, retryAfterSeconds: Math.max(1, Math.ceil((bucket.resetAt - now) / 1000)) };
    },
    recordFailure(key) {
      const now = clock(); prune(now);
      const current = buckets.get(key);
      if (!current || current.resetAt <= now) buckets.set(key, { attempts: 1, resetAt: now + windowMs });
      else current.attempts += 1;
    },
    reset(key) { buckets.delete(key); },
    get size() { return buckets.size; }
  };
}
