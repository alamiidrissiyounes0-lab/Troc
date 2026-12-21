import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

test('mobile client exposes authenticated explicit proposal rejection', async () => {
  const api = await readFile(new URL('../mobile/lib/src/api_client.dart', import.meta.url), 'utf8');
  const ui = await readFile(new URL('../mobile/lib/main.dart', import.meta.url), 'utf8');
  assert.match(api, /POST', '\/api\/v1\/exchanges\/\$\{Uri\.encodeComponent\(exchangeId\)\}\/reject'/);
  assert.match(api, /authenticated: true/);
  assert.match(ui, /Refuser cette proposition/);
  assert.match(ui, /Confirmer le refus/);
  assert.match(ui, /_rejectExchange\(id\)/);
  assert.match(ui, /Les annonces sont libérées/);
});

test('server routes rejection through the workflow repository', async () => {
  const app = await readFile(new URL('../src/http/app.js', import.meta.url), 'utf8');
  const memory = await readFile(new URL('../src/repositories/memory-exchange-workflow.js', import.meta.url), 'utf8');
  const postgres = await readFile(new URL('../src/repositories/postgres-exchange-workflow.js', import.meta.url), 'utf8');
  assert.ok(app.includes('/reject$/'));
  assert.match(app, /repository\.rejectExchange/);
  assert.match(memory, /EXCHANGE_REJECTED/);
  assert.match(postgres, /DELETE FROM listing_reservations WHERE exchange_id=\$1/);
  assert.match(postgres, /state='REJECTED'/);
});
