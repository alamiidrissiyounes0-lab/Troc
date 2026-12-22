import test from 'node:test';
import assert from 'node:assert/strict';
import { createScheduledTasksHandler } from '../src/deployment/scheduled-tasks.js';

test('scheduled endpoint rejects unauthorized requests and does not run jobs', async () => {
  let calls = 0;
  const handler = createScheduledTasksHandler({ repository: { async expireDueExchanges() { calls++; return { expiredCount: 0 }; } }, secret: 'x'.repeat(40) });
  const response = await handler(new Request('https://example.test/internal/scheduled-tasks', { method: 'POST' }));
  assert.equal(response.status, 404);
  assert.equal(calls, 0);
});

test('scheduled endpoint invokes database-backed maintenance and notification delivery', async () => {
  const calls = [];
  const secret = 's'.repeat(40);
  const handler = createScheduledTasksHandler({
    repository: { async expireDueExchanges(options) { calls.push(['expiry', options.limit]); return { expiredCount: 2 }; } },
    notificationWorker: { async runOnce() { calls.push(['notifications']); return { claimed: 3, sent: 3 }; } },
    async cleanupRateLimits() { calls.push(['cleanup']); return 4; },
    secret
  });
  const response = await handler(new Request('https://example.test/internal/scheduled-tasks', { method: 'POST', headers: { authorization: `Bearer ${secret}` } }));
  assert.equal(response.status, 200);
  assert.deepEqual(calls, [['expiry', 100], ['notifications'], ['cleanup']]);
  assert.deepEqual(await response.json(), { status: 'ok', expiredExchanges: 2, notifications: { claimed: 3, sent: 3 }, cleanedRateLimits: 4 });
});
