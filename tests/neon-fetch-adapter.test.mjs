import test from 'node:test';
import assert from 'node:assert/strict';
import { createFetchHandler } from '../src/deployment/fetch-adapter.js';

test('Fetch adapter forwards method, path, headers and streamed request body', async () => {
  const fetchHandler = createFetchHandler(async (req, res) => {
    const chunks = [];
    for await (const chunk of req) chunks.push(chunk);
    res.writeHead(201, { 'content-type': 'application/json', connection: 'keep-alive' });
    res.end(JSON.stringify({
      method: req.method,
      url: req.url,
      authorization: req.headers.authorization,
      body: Buffer.concat(chunks).toString('utf8')
    }));
  });

  const response = await fetchHandler(new Request('https://troc.example/api/v1/test?mode=1', {
    method: 'POST',
    headers: { authorization: 'Bearer test-token', 'content-type': 'application/json' },
    body: JSON.stringify({ ok: true })
  }));

  assert.equal(response.status, 201);
  assert.equal(response.headers.get('content-type'), 'application/json');
  assert.equal(response.headers.get('connection'), null);
  assert.deepEqual(await response.json(), {
    method: 'POST',
    url: '/api/v1/test?mode=1',
    authorization: 'Bearer test-token',
    body: '{"ok":true}'
  });
});

test('Fetch adapter supports bodyless 204 responses', async () => {
  const fetchHandler = createFetchHandler(async (_req, res) => {
    res.writeHead(204, { 'cache-control': 'no-store' });
    res.end();
  });
  const response = await fetchHandler(new Request('https://troc.example/api/v1/logout', { method: 'POST' }));
  assert.equal(response.status, 204);
  assert.equal(await response.text(), '');
});

test('Fetch adapter keeps SSE responses open and cleans up on client cancellation', async () => {
  let responseClosed = false;
  let requestAborted = false;
  const fetchHandler = createFetchHandler(async (req, res) => {
    res.on('close', () => { responseClosed = true; });
    req.on('aborted', () => { requestAborted = true; });
    res.writeHead(200, { 'content-type': 'text/event-stream; charset=utf-8' });
    res.write(': connected\n\n');
  });

  const response = await fetchHandler(new Request('https://troc.example/api/v1/events'));
  assert.equal(response.status, 200);
  assert.equal(response.headers.get('content-type').includes('text/event-stream'), true);
  const reader = response.body.getReader();
  const first = await reader.read();
  assert.equal(new TextDecoder().decode(first.value), ': connected\n\n');
  await reader.cancel();
  assert.equal(responseClosed, true);
  assert.equal(requestAborted, true);
});


test('Fetch adapter uses the edge IP only when the caller explicitly enables trusted mode', async () => {
  const observed = [];
  const ordinary = createFetchHandler(async (req, res) => {
    observed.push(req.socket.remoteAddress);
    res.writeHead(204); res.end();
  });
  const trusted = createFetchHandler(async (req, res) => {
    observed.push(req.socket.remoteAddress);
    res.writeHead(204); res.end();
  }, { trustedClientIp: true });

  await ordinary(new Request('https://troc.example/api/health', {
    headers: { 'x-troc-client-ip': '203.0.113.10' }
  }));
  await trusted(new Request('https://troc.example/api/health', {
    headers: { 'x-troc-client-ip': '203.0.113.11' }
  }));
  await trusted(new Request('https://troc.example/api/health', {
    headers: { 'x-troc-client-ip': 'not-an-ip' }
  }));

  assert.deepEqual(observed, ['unknown', '203.0.113.11', 'unknown']);
});
