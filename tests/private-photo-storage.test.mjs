import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, readdir, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createPrivatePhotoStorage } from '../src/services/private-photo-storage.js';

const png = Buffer.from([137,80,78,71,13,10,26,10,0,0,0,0]);

test('stores and retrieves a private PNG using a generated opaque key', async () => {
  const root = await mkdtemp(join(tmpdir(), 'troc-photo-'));
  try {
    const storage = createPrivatePhotoStorage({ rootDirectory: root });
    const saved = await storage.put({ bytes: png, declaredContentType: 'image/png' });
    assert.equal(saved.contentType, 'image/png');
    assert.equal(saved.byteSize, png.length);
    assert.deepEqual(await storage.get(saved.storageKey), png);
    assert.equal((await readdir(root)).length, 1);
  } finally { await rm(root, { recursive: true, force: true }); }
});

test('rejects declared content type that does not match file signature', async () => {
  const root = await mkdtemp(join(tmpdir(), 'troc-photo-'));
  try {
    const storage = createPrivatePhotoStorage({ rootDirectory: root });
    await assert.rejects(storage.put({ bytes: png, declaredContentType: 'image/jpeg' }), { message: 'PHOTO_CONTENT_MISMATCH' });
    assert.deepEqual(await readdir(root).catch(() => []), []);
  } finally { await rm(root, { recursive: true, force: true }); }
});

test('rejects traversal keys and invalid payload sizes', async () => {
  const root = await mkdtemp(join(tmpdir(), 'troc-photo-'));
  try {
    const storage = createPrivatePhotoStorage({ rootDirectory: root, maxBytes: 8 });
    await assert.rejects(storage.put({ bytes: Buffer.alloc(9), declaredContentType: 'image/png' }), { message: 'INVALID_PHOTO_SIZE' });
    await assert.rejects(storage.get('../secret'), { message: 'INVALID_PHOTO_KEY' });
    await assert.rejects(storage.remove('../secret'), { message: 'INVALID_PHOTO_KEY' });
  } finally { await rm(root, { recursive: true, force: true }); }
});

test('refuses to start without an explicit private storage root', () => {
  assert.throws(() => createPrivatePhotoStorage(), { message: 'PHOTO_STORAGE_ROOT_REQUIRED' });
});
