import { parseTriggerDelivery } from '@neon/functions/triggers';

/**
 * Runs durable maintenance only for an authenticated Neon Function Trigger.
 * Neon strips client-supplied x-neon-* headers before forwarding a request;
 * parseTriggerDelivery verifies the delivery header and matching invocation ID.
 */
export function createScheduledTasksHandler({ repository, notificationWorker = null, cleanupRateLimits = async () => 0 }) {
  if (!repository || typeof repository.expireDueExchanges !== 'function') throw new Error('SCHEDULED_TASK_REPOSITORY_REQUIRED');

  return async function handleScheduledTasks(request) {
    if (request.method !== 'POST') return new Response(null, { status: 405, headers: { allow: 'POST' } });
    const parsed = await parseTriggerDelivery(request);
    if (!parsed.ok) return new Response(parsed.error, { status: parsed.error === 'invalid_body' ? 400 : 401 });
    if (parsed.invocation.type !== 'schedule') return new Response('schedule_trigger_required', { status: 400 });

    const [expiry, notifications, cleanedRateLimits] = await Promise.all([
      repository.expireDueExchanges({ limit: 100 }),
      notificationWorker ? notificationWorker.runOnce() : Promise.resolve({ claimed: 0, sent: 0, retried: 0, suppressed: 0 }),
      cleanupRateLimits()
    ]);
    return Response.json({
      status: 'ok',
      invocationId: parsed.invocation.invocationId,
      expiredExchanges: expiry.expiredCount ?? 0,
      notifications,
      cleanedRateLimits
    });
  };
}
