import { timingSafeEqual, createHash } from 'node:crypto';

/**
 * Authenticated HTTP entrypoint for an external scheduler.
 * All work is claimed/committed in PostgreSQL; overlapping invocations are safe
 * because expiry uses row locks and notification delivery uses leased SKIP LOCKED claims.
 */
export function createScheduledTasksHandler({ repository, notificationWorker = null, cleanupRateLimits = async () => 0, secret }) {
  if (!repository || typeof repository.expireDueExchanges !== 'function') throw new Error('SCHEDULED_TASK_REPOSITORY_REQUIRED');
  if (typeof secret !== 'string' || secret.length < 32) throw new Error('SCHEDULED_TASK_SECRET_REQUIRED');

  const expected = createHash('sha256').update(secret).digest();
  return async function handleScheduledTasks(request) {
    if (request.method !== 'POST') return new Response(null, { status: 405, headers: { allow: 'POST' } });
    const authorization = request.headers.get('authorization') ?? '';
    const suppliedToken = authorization.startsWith('Bearer ') ? authorization.slice(7) : '';
    const supplied = createHash('sha256').update(suppliedToken).digest();
    if (!timingSafeEqual(expected, supplied) || !suppliedToken) return new Response(null, { status: 404 });

    const [expiry, notifications, cleanedRateLimits] = await Promise.all([
      repository.expireDueExchanges({ limit: 100 }),
      notificationWorker ? notificationWorker.runOnce() : Promise.resolve({ claimed: 0, sent: 0, retried: 0, suppressed: 0 }),
      cleanupRateLimits()
    ]);
    return Response.json({ status: 'ok', expiredExchanges: expiry.expiredCount ?? 0, notifications, cleanedRateLimits });
  };
}
