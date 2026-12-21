const SAFE_ERROR_CODE = /^[A-Z0-9_]{1,80}$/;

function errorCode(error) {
  const candidate = typeof error?.code === 'string' ? error.code : 'DELIVERY_FAILED';
  return SAFE_ERROR_CODE.test(candidate) ? candidate : 'DELIVERY_FAILED';
}

// Delivers leased outbox records through an injected provider. Delivery is at-least-once:
// a provider may accept a push immediately before a worker crash and lease expiry.
export function createNotificationDeliveryWorker({ repository, provider, workerId = `push-${process.pid}`, batchSize = 25, leaseSeconds = 300 }) {
  const required = ['claimNotificationOutbox', 'completeNotificationOutbox', 'retryNotificationOutbox'];
  if (!repository || required.some(name => typeof repository[name] !== 'function')) throw new Error('NOTIFICATION_OUTBOX_REPOSITORY_REQUIRED');
  if (!provider || typeof provider.deliver !== 'function') throw new Error('NOTIFICATION_PROVIDER_REQUIRED');
  let running = false;

  async function runOnce() {
    if (running) return { claimed: 0, sent: 0, retried: 0, busy: true };
    running = true;
    const result = { claimed: 0, sent: 0, retried: 0, suppressed: 0, stale: 0, busy: false };
    try {
      const rows = await repository.claimNotificationOutbox({ limit: batchSize, workerId, leaseSeconds });
      result.claimed = rows.length;
      for (const row of rows) {
        const userId = row.user_id ?? row.userId;
        try {
          // Re-check immediately before delivery: a suspension may have happened
          // after the outbox row was claimed.
          if (typeof repository.isNotificationRecipientActive === 'function'
              && !(await repository.isNotificationRecipientActive(userId))) {
            const deferred = typeof repository.deferNotificationOutbox === 'function'
              ? await repository.deferNotificationOutbox(row.id, workerId, 900)
              : await repository.retryNotificationOutbox(row.id, 'RECIPIENT_NOT_ACTIVE', workerId);
            if (deferred) result.retried += 1; else result.stale += 1;
            continue;
          }
          const eventType = row.event_type ?? row.eventType;
          if (typeof repository.shouldDeliverNotification === 'function'
              && !(await repository.shouldDeliverNotification(userId, eventType))) {
            const suppressed = typeof repository.suppressNotificationOutbox === 'function'
              ? await repository.suppressNotificationOutbox(row.id, workerId)
              : await repository.retryNotificationOutbox(row.id, 'PREFERENCE_SUPPRESSION_UNAVAILABLE', workerId);
            if (suppressed && typeof repository.suppressNotificationOutbox === 'function') result.suppressed += 1;
            else if (suppressed) result.retried += 1; else result.stale += 1;
            continue;
          }
          await provider.deliver({ id: row.id, userId, eventType, payload: row.payload });
          const completed = await repository.completeNotificationOutbox(row.id, workerId);
          if (completed) result.sent += 1; else result.stale += 1;
        } catch (error) {
          const retried = await repository.retryNotificationOutbox(row.id, errorCode(error), workerId);
          if (retried) result.retried += 1; else result.stale += 1;
        }
      }
      return result;
    } finally { running = false; }
  }
  return { runOnce };
}

export function startNotificationDeliveryWorker({ repository, provider, intervalMs = 15_000, onError = () => {}, ...options }) {
  const worker = createNotificationDeliveryWorker({ repository, provider, ...options });
  let stopped = false;
  let running = false;
  const tick = async () => {
    if (stopped || running) return;
    running = true;
    try { await worker.runOnce(); }
    catch (error) { onError(error); }
    finally { running = false; }
  };
  const timer = setInterval(tick, Math.max(5_000, intervalMs));
  timer.unref?.();
  void tick();
  return () => { stopped = true; clearInterval(timer); };
}
