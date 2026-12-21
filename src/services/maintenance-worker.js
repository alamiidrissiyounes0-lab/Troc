// Lightweight process-local scheduler. Use one worker instance per deployment.
export function startMaintenanceWorker({ repository, intervalMs = 60_000, onError = () => {} }) {
  if (!repository || typeof repository.expireDueExchanges !== 'function') throw new Error('EXPIRY_REPOSITORY_REQUIRED');
  let running = false;
  const tick = async () => {
    if (running) return;
    running = true;
    try { await repository.expireDueExchanges({ limit: 100 }); }
    catch (error) { onError(error); }
    finally { running = false; }
  };
  const timer = setInterval(tick, Math.max(5_000, intervalMs));
  timer.unref?.();
  void tick();
  return () => clearInterval(timer);
}
