import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
const html = await readFile(new URL('../web/index.html', import.meta.url), 'utf8');
const js = await readFile(new URL('../web/app.js', import.meta.url), 'utf8');
test('admin free-loan dispute workspace is separate and hidden by default', () => {
  assert.match(html, /id="open-admin-free-loan-disputes" hidden/);
  assert.match(html, /id="admin-free-loan-disputes-dialog"/);
  assert.match(js, /open-admin-free-loan-disputes.*role !== 'ADMIN'/);
});
test('admin free-loan dispute workspace loads events and exposes only supported decisions', () => {
  assert.match(js, /\/api\/v1\/admin\/free-loan-disputes\?limit=100&offset=0/);
  assert.match(js, /RESUME_WORKFLOW/);
  assert.match(js, /CLOSE_NOT_HANDED_OVER/);
  assert.match(js, /dispute\.events/);
  assert.match(js, /ITEM_ALREADY_HANDED_OVER/);
});
