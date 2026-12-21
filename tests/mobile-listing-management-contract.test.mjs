import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

test('Flutter mobile client exposes owner listing edit and archive actions through existing API routes', async () => {
  const api = await readFile(new URL('../mobile/lib/src/api_client.dart', import.meta.url), 'utf8');
  const app = await readFile(new URL('../mobile/lib/main.dart', import.meta.url), 'utf8');
  assert.match(api, /_request\('PUT', '\/api\/v1\/listings\/\$\{Uri\.encodeComponent\(id\)\}'/);
  assert.match(api, /_request\('PATCH', '\/api\/v1\/listings\/\$\{Uri\.encodeComponent\(id\)\}\/status'/);
  assert.match(app, /Future<void> _editListing\(Map value\)/);
  assert.match(app, /Future<void> _archiveListing\(Map value\)/);
  assert.match(app, /Modifier/);
  assert.match(app, /Archiver/);
});
