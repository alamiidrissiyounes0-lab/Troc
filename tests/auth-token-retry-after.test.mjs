import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

test('native token login sends Retry-After when throttled', async () => {
  const source = await readFile(new URL('../src/http/app.js', import.meta.url), 'utf8');
  const tokenRoute = source.split("url.pathname === '/api/v1/auth/token'")[1].split("url.pathname === '/api/v1/auth/login'")[0];
  assert.match(tokenRoute, /writeHead\(429/);
  assert.match(tokenRoute, /'retry-after': String\(result\.retryAfterSeconds\)/);
  assert.match(tokenRoute, /retryAfterSeconds: result\.retryAfterSeconds/);
});
