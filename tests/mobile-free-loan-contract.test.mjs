import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';

const root = resolve(import.meta.dirname, '..');

test('Android client exposes free-loan API and return-only workflow', async () => {
  const api = await readFile(resolve(root, 'mobile/lib/src/api_client.dart'), 'utf8');
  const app = await readFile(resolve(root, 'mobile/lib/main.dart'), 'utf8');
  assert.match(api, /createFreeLoanRequest/);
  assert.match(api, /\/api\/v1\/my\/free-loans/);
  assert.match(api, /actOnFreeLoan/);
  assert.match(app, /Prêts gratuits/);
  assert.match(app, /Demander le prêt gratuit/);
  assert.match(app, /CONFIRM_ITEM_RETURN/);
  assert.match(app, /Aucune contrepartie : seul le retour du même bien est attendu/);
  assert.match(app, /LOAN_FREE/);
});
