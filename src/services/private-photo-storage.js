import { randomUUID } from 'node:crypto';
import { mkdir, open, readFile, rm } from 'node:fs/promises';
import { basename, resolve, sep } from 'node:path';

const SIGNATURES = new Map([
  ['image/jpeg', (b) => b.length >= 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff],
  ['image/png', (b) => b.length >= 8 && b.subarray(0, 8).equals(Buffer.from([137,80,78,71,13,10,26,10]))],
  ['image/webp', (b) => b.length >= 12 && b.toString('ascii', 0, 4) === 'RIFF' && b.toString('ascii', 8, 12) === 'WEBP']
]);
const EXTENSIONS = new Map([['image/jpeg', '.jpg'], ['image/png', '.png'], ['image/webp', '.webp']]);

export function createPrivatePhotoStorage({ rootDirectory, maxBytes = 8 * 1024 * 1024 } = {}) {
  if (typeof rootDirectory !== 'string' || !rootDirectory.trim()) throw new Error('PHOTO_STORAGE_ROOT_REQUIRED');
  const root = resolve(rootDirectory);
  return {
    async put({ bytes, declaredContentType } = {}) {
      if (!Buffer.isBuffer(bytes) || bytes.length < 1 || bytes.length > maxBytes) throw new Error('INVALID_PHOTO_SIZE');
      const detector = SIGNATURES.get(declaredContentType);
      if (!detector || !detector(bytes)) throw new Error('PHOTO_CONTENT_MISMATCH');
      await mkdir(root, { recursive: true, mode: 0o700 });
      const id = randomUUID();
      const filename = `${id}${EXTENSIONS.get(declaredContentType)}`;
      const target = resolve(root, filename);
      if (!target.startsWith(`${root}${sep}`)) throw new Error('INVALID_PHOTO_KEY');
      const handle = await open(target, 'wx', 0o600);
      try { await handle.writeFile(bytes); } catch (error) { await handle.close(); await rm(target, { force: true }); throw error; }
      await handle.close();
      return Object.freeze({ id, storageKey: filename, contentType: declaredContentType, byteSize: bytes.length });
    },
    async get(storageKey) {
      if (typeof storageKey !== 'string' || basename(storageKey) !== storageKey || !/^[0-9a-f-]{36}\.(jpg|png|webp)$/.test(storageKey)) throw new Error('INVALID_PHOTO_KEY');
      const path = resolve(root, storageKey);
      if (!path.startsWith(`${root}${sep}`)) throw new Error('INVALID_PHOTO_KEY');
      return readFile(path);
    },
    async remove(storageKey) {
      if (typeof storageKey !== 'string' || basename(storageKey) !== storageKey || !/^[0-9a-f-]{36}\.(jpg|png|webp)$/.test(storageKey)) throw new Error('INVALID_PHOTO_KEY');
      const path = resolve(root, storageKey);
      if (!path.startsWith(`${root}${sep}`)) throw new Error('INVALID_PHOTO_KEY');
      await rm(path, { force: true });
    }
  };
}
