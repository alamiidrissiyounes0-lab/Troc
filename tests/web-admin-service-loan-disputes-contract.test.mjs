import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

test('web admin exposes service-loan dispute queue and decision journal', async () => {
  const [html, app] = await Promise.all([
    readFile(new URL('../web/index.html', import.meta.url), 'utf8'),
    readFile(new URL('../web/app.js', import.meta.url), 'utf8')
  ]);
  assert.match(html, /id="open-admin-service-loan-disputes"/);
  assert.match(html, /id="admin-service-loan-disputes-dialog"/);
  assert.match(app, /function loadAdminServiceLoanDisputes/);
  assert.match(app, /\/api\/v1\/admin\/loan-for-service-disputes\?limit=100/);
  assert.match(app, /\/api\/v1\/admin\/loan-for-service-decisions\?limit=50/);
  assert.match(app, /CLOSE_BEFORE_HANDOVER/);
  assert.match(app, /RESUME_WORKFLOW/);
  assert.match(app, /open-admin-service-loan-disputes/);
});
