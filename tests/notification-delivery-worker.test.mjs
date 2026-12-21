import test from 'node:test';
import assert from 'node:assert/strict';
import { createNotificationDeliveryWorker } from '../src/services/notification-delivery-worker.js';
import { createHttpNotificationProvider } from '../src/services/http-notification-provider.js';

function fakeRepository(rows = []) {
  const calls = [];
  return { calls,
    async claimNotificationOutbox(args) { calls.push(['claim', args]); return rows; },
    async completeNotificationOutbox(id, workerId) { calls.push(['complete', id, workerId]); return true; },
    async retryNotificationOutbox(id, code, workerId) { calls.push(['retry', id, code, workerId]); return true; }
  };
}

test('delivery worker claims a bounded batch and marks successful pushes sent', async () => {
  const repository = fakeRepository([{ id: 'n1', user_id: 'u2', event_type: 'EXCHANGE_MESSAGE', payload: { exchangeId: 'e1' } }]);
  const delivered = [];
  const worker = createNotificationDeliveryWorker({ repository, provider: { async deliver(item) { delivered.push(item); } }, workerId: 'worker-a', batchSize: 10 });
  const result = await worker.runOnce();
  assert.deepEqual(result, { claimed: 1, sent: 1, retried: 0, suppressed: 0, stale: 0, busy: false });
  assert.equal(delivered[0].userId, 'u2');
  assert.deepEqual(repository.calls.at(-1), ['complete', 'n1', 'worker-a']);
});

test('provider errors schedule retry using a sanitized error code', async () => {
  const repository = fakeRepository([{ id: 'n2', userId: 'u3', eventType: 'EXCHANGE_MESSAGE', payload: {} }]);
  const worker = createNotificationDeliveryWorker({ repository, provider: { async deliver() { const e = new Error('contains secret'); e.code = 'GATEWAY_UNAVAILABLE'; throw e; } }, workerId: 'worker-b' });
  const result = await worker.runOnce();
  assert.equal(result.retried, 1);
  assert.deepEqual(repository.calls.at(-1), ['retry', 'n2', 'GATEWAY_UNAVAILABLE', 'worker-b']);
});

test('provider adapter requires HTTPS and sends an idempotency key without message text', async () => {
  assert.throws(() => createHttpNotificationProvider({ endpoint: 'http://example.com/push' }), /MUST_USE_HTTPS/);
  let request;
  const provider = createHttpNotificationProvider({ endpoint: 'https://push.example.test/events', bearerToken: 'secret', fetchImpl: async (url, init) => { request = { url, init }; return { ok: true }; } });
  await provider.deliver({ id: 'outbox-1', userId: 'u1', eventType: 'EXCHANGE_MESSAGE', payload: { exchangeId: 'e1', messageId: 'm1' } });
  assert.equal(request.init.headers['idempotency-key'], 'outbox-1');
  assert.doesNotMatch(request.init.body, /private message body/i);
});

test('worker rejects incomplete adapters', () => {
  assert.throws(() => createNotificationDeliveryWorker({ repository: {}, provider: { deliver() {} } }), /OUTBOX_REPOSITORY_REQUIRED/);
  assert.throws(() => createNotificationDeliveryWorker({ repository: fakeRepository(), provider: {} }), /PROVIDER_REQUIRED/);
});

test('suspended notification recipients are deferred without calling the provider', async () => {
  const calls = [];
  const repository = {
    async claimNotificationOutbox() { return [{ id: 'n-suspended', user_id: 'u-suspended', event_type: 'EXCHANGE_MESSAGE', payload: {} }]; },
    async isNotificationRecipientActive(userId) { calls.push(['active', userId]); return false; },
    async deferNotificationOutbox(id, workerId, delay) { calls.push(['defer', id, workerId, delay]); return true; },
    async completeNotificationOutbox() { assert.fail('must not complete suspended notification'); },
    async retryNotificationOutbox() { assert.fail('must defer, not consume retries'); }
  };
  let delivered = 0;
  const worker = createNotificationDeliveryWorker({ repository, provider: { async deliver() { delivered += 1; } }, workerId: 'worker-suspension' });
  const result = await worker.runOnce();
  assert.equal(delivered, 0);
  assert.equal(result.retried, 1);
  assert.deepEqual(calls, [['active', 'u-suspended'], ['defer', 'n-suspended', 'worker-suspension', 900]]);
});


test('disabled notification category is suppressed without provider delivery', async () => {
  const calls = [];
  const repository = {
    async claimNotificationOutbox() { return [{ id:'n-disabled', user_id:'u1', event_type:'EXCHANGE_MESSAGE', payload:{} }]; },
    async isNotificationRecipientActive() { return true; },
    async shouldDeliverNotification(userId, eventType) { calls.push(['preference',userId,eventType]); return false; },
    async suppressNotificationOutbox(id, workerId) { calls.push(['suppress',id,workerId]); return true; },
    async completeNotificationOutbox() { assert.fail('suppressed notification must not be marked sent'); },
    async retryNotificationOutbox() { assert.fail('suppressed notification must not consume retries'); }
  };
  let delivered=0;
  const worker=createNotificationDeliveryWorker({repository,provider:{async deliver(){delivered++;}},workerId:'worker-pref'});
  const result=await worker.runOnce();
  assert.equal(delivered,0);
  assert.equal(result.suppressed,1);
  assert.deepEqual(calls,[['preference','u1','EXCHANGE_MESSAGE'],['suppress','n-disabled','worker-pref']]);
});

test('mandatory security notifications bypass optional preferences', async () => {
  const calls=[];
  const repository={
    async claimNotificationOutbox(){return [{id:'n-security',user_id:'u1',event_type:'SECURITY_LOGIN_ALERT',payload:{}}];},
    async isNotificationRecipientActive(){return true;},
    async shouldDeliverNotification(userId,eventType){calls.push(eventType);return true;},
    async completeNotificationOutbox(){return true;},
    async retryNotificationOutbox(){return true;}
  };
  const worker=createNotificationDeliveryWorker({repository,provider:{async deliver(){}},workerId:'worker-security'});
  const result=await worker.runOnce();
  assert.equal(result.sent,1);
  assert.deepEqual(calls,['SECURITY_LOGIN_ALERT']);
});
