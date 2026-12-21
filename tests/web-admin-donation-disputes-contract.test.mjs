import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
const html = await readFile(new URL('../web/index.html', import.meta.url), 'utf8');
const js = await readFile(new URL('../web/app.js', import.meta.url), 'utf8');
test('web admin dispute panel is hidden by default and only exposed for ADMIN role', () => {
  assert.match(html, /id="open-admin-disputes" hidden/);
  assert.match(html, /id="admin-disputes-dialog"/);
  assert.match(js, /currentUser\?\.role !== 'ADMIN'/);
  assert.match(js, /\/api\/v1\/admin\/donation-disputes\?limit=100&offset=0/);
});
test('web admin panel requires a reason and offers only the two supported decisions', () => {
  assert.match(js, /\['RESUME', 'Reprendre le parcours'\]/);
  assert.match(js, /\['CANCEL', 'Annuler le don'\]/);
  assert.match(js, /reason\.trim\(\)\.length < 10/);
  assert.match(js, /api\/v1\/admin\/donation-disputes/);
});
