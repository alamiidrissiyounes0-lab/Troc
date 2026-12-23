import test from 'node:test';
import assert from 'node:assert/strict';
import { createScheduledTasksHandler } from '../src/deployment/scheduled-tasks.js';

const invocationId = 'test-invocation-123';
const payload = {
  version: 1,
  invocation_id: invocationId,
  trigger: { type: 'schedule', id: 'trigger-test', name: 'troc-maintenance' },
  data: { scheduled_at: '2026-12-22T20:00:00Z' }
};
const triggerHeaders = {
  'content-type': 'application/json',
  'x-neon-trigger-invocation-id': invocationId
};

test('scheduled endpoint rejects requests without a Neon trigger delivery', async () => {
  let calls = 0;
  const handler = createScheduledTasksHandler({
    repository: { async expireDueExchanges() { calls++; return { expiredCount: 0 }; } }
  });
  const response = await handler(new Request('https://example.test/internal/scheduled-tasks', { method: 'POST' }));
  assert.equal(response.status, 401);
  assert.equal(calls, 0);
});

test('scheduled endpoint rejects mismatched Neon invocation identifiers', async () => {
  let calls = 0;
  const handler = createScheduledTasksHandler({
    repository: { async expireDueExchanges() { calls++; return { expiredCount: 0 }; } }
  });
  const response = await handler(new Request('https://example.test/internal/scheduled-tasks', {
    method: 'POST',
    headers: { ...triggerHeaders, 'x-neon-trigger-invocation-id': 'different-id' },
    body: JSON.stringify(payload)
  }));
  assert.equal(response.status, 401);
  assert.equal(calls, 0);
});

test('scheduled endpoint invokes durable maintenance for a verified schedule trigger', async () => {
  const calls = [];
  const handler = createScheduledTasksHandler({
    repository: { async expireDueExchanges(options) { calls.push(['expiry', options.limit]); return { expiredCount: 2 }; } },
    notificationWorker: { async runOnce() { calls.push(['notifications']); return { claimed: 3, sent: 3 }; } },
    async cleanupRateLimits() { calls.push(['cleanup']); return 4; }
  });
  const response = await handler(new Request('https://example.test/internal/scheduled-tasks', {
    method: 'POST', headers: triggerHeaders, body: JSON.stringify(payload)
  }));
  assert.equal(response.status, 200);
  assert.deepEqual(calls, [['expiry', 100], ['notifications'], ['cleanup']]);
  assert.deepEqual(await response.json(), {
    status: 'ok', invocationId, expiredExchanges: 2,
    notifications: { claimed: 3, sent: 3 }, cleanedRateLimits: 4
  });
});

test('scheduled endpoint is POST-only', async () => {
  const handler = createScheduledTasksHandler({
    repository: { async expireDueExchanges() { return { expiredCount: 0 }; } }
  });
  const response = await handler(new Request('https://example.test/internal/scheduled-tasks', { method: 'GET' }));
  assert.equal(response.status, 405);
});
