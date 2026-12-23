import test from 'node:test';
import assert from 'node:assert/strict';
import worker from '../edge/cloudflare-worker/src/index.js';

const originalFetch = globalThis.fetch;

test.afterEach(() => {
  globalThis.fetch = originalFetch;
});

test('Worker fails closed when origin configuration is incomplete', async () => {
  const response = await worker.fetch(new Request('https://edge.example/api/health'), {});
  assert.equal(response.status, 503);
  assert.deepEqual(await response.json(), { error: 'EDGE_CONFIGURATION_MISSING' });
});

test('Worker rejects the internal scheduled-task route from public traffic', async () => {
  const response = await worker.fetch(new Request('https://edge.example/internal/scheduled-tasks'), {
    NEON_ORIGIN_URL: 'https://neon.example',
    TROC_ORIGIN_SECRET: 'test-secret'
  });
  assert.equal(response.status, 404);
});

test('Worker requires the Cloudflare-observed client IP', async () => {
  const response = await worker.fetch(new Request('https://edge.example/api/health'), {
    NEON_ORIGIN_URL: 'https://neon.example',
    TROC_ORIGIN_SECRET: 'test-secret'
  });
  assert.equal(response.status, 400);
  assert.deepEqual(await response.json(), { error: 'CLIENT_IP_UNAVAILABLE' });
});

test('Worker overwrites spoofable identity headers and proxies method, query and body', async () => {
  let forwarded;
  globalThis.fetch = async request => {
    forwarded = request;
    return new Response('proxied', { status: 202 });
  };

  const response = await worker.fetch(new Request('https://edge.example/api/v1/listings?limit=4', {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      'cf-connecting-ip': '203.0.113.7',
      'x-troc-client-ip': '198.51.100.9',
      'x-troc-edge-secret': 'attacker-value'
    },
    body: JSON.stringify({ title: 'Bicycle' })
  }), {
    NEON_ORIGIN_URL: 'https://neon.example/function',
    TROC_ORIGIN_SECRET: 'server-secret'
  });

  assert.equal(response.status, 202);
  assert.equal(await response.text(), 'proxied');
  assert.equal(forwarded.url, 'https://neon.example/function/api/v1/listings?limit=4');
  assert.equal(forwarded.method, 'POST');
  assert.equal(forwarded.headers.get('x-troc-client-ip'), '203.0.113.7');
  assert.equal(forwarded.headers.get('x-troc-edge-secret'), 'server-secret');
  assert.equal(forwarded.headers.get('content-type'), 'application/json');
  assert.deepEqual(await forwarded.json(), { title: 'Bicycle' });
});

test('Worker does not forward request bodies for GET or HEAD', async () => {
  let forwarded;
  globalThis.fetch = async request => {
    forwarded = request;
    return new Response(null, { status: 204 });
  };

  const response = await worker.fetch(new Request('https://edge.example/api/health', {
    headers: { 'cf-connecting-ip': '203.0.113.8' }
  }), {
    NEON_ORIGIN_URL: 'https://neon.example',
    TROC_ORIGIN_SECRET: 'server-secret'
  });

  assert.equal(response.status, 204);
  assert.equal(forwarded.method, 'GET');
  assert.equal(forwarded.body, null);
});
