import test from 'node:test';
import assert from 'node:assert/strict';
import { createNeonObjectPhotoStorage } from '../src/services/neon-object-photo-storage.js';

const png = Buffer.from([137,80,78,71,13,10,26,10,0,0,0,0]);
const config = {
  endpoint: 'https://br-test.storage.example.neon.tech',
  region: 'us-east-2',
  bucket: 'troc-photos',
  accessKeyId: 'test-access-key',
  secretAccessKey: 'test-secret-key',
  now: () => new Date('2026-12-22T18:00:00.000Z')
};

test('stores, retrieves and deletes private images through signed S3-compatible requests', async () => {
  const calls = [];
  const fetchImpl = async (url, options) => {
    calls.push({ url: String(url), ...options });
    if (options.method === 'GET') return { ok: true, arrayBuffer: async () => png };
    return { ok: true };
  };
  const storage = createNeonObjectPhotoStorage({ ...config, fetchImpl });
  const saved = await storage.put({ bytes: png, declaredContentType: 'image/png' });
  assert.equal(saved.contentType, 'image/png');
  assert.equal(saved.byteSize, png.length);
  assert.match(saved.storageKey, /^[0-9a-f-]{36}\.png$/);
  assert.deepEqual(await storage.get(saved.storageKey), png);
  await storage.remove(saved.storageKey);
  assert.deepEqual(calls.map((call) => call.method), ['PUT', 'GET', 'DELETE']);
  for (const call of calls) {
    assert.match(call.headers.authorization, /^AWS4-HMAC-SHA256 Credential=test-access-key\//);
    assert.match(call.headers.authorization, /SignedHeaders=content-type;host;x-amz-content-sha256;x-amz-date|SignedHeaders=host;x-amz-content-sha256;x-amz-date/);
    assert.match(call.url, new RegExp('/troc-photos/' + saved.storageKey.replace('.', '\\.')));
  }
});

test('rejects invalid image signatures before making network requests', async () => {
  let calls = 0;
  const storage = createNeonObjectPhotoStorage({ ...config, fetchImpl: async () => { calls++; return { ok: true }; } });
  await assert.rejects(storage.put({ bytes: Buffer.from('not an image'), declaredContentType: 'image/png' }), { message: 'PHOTO_CONTENT_MISMATCH' });
  assert.equal(calls, 0);
});

test('rejects unsafe keys and incomplete storage configuration', async () => {
  const storage = createNeonObjectPhotoStorage({ ...config, fetchImpl: async () => ({ ok: true }) });
  await assert.rejects(storage.get('../private'), { message: 'INVALID_PHOTO_KEY' });
  await assert.rejects(storage.remove('other-user-file.png'), { message: 'INVALID_PHOTO_KEY' });
  assert.throws(() => createNeonObjectPhotoStorage({ endpoint: config.endpoint }), { message: 'NEON_OBJECT_STORAGE_CONFIG_REQUIRED' });
});

test('requires HTTPS endpoint', () => {
  assert.throws(() => createNeonObjectPhotoStorage({ ...config, endpoint: 'http://localhost:9000' }), { message: 'INVALID_NEON_OBJECT_STORAGE_ENDPOINT' });
});
