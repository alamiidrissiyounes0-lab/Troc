import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const app = readFileSync(new URL('../web/app.js', import.meta.url), 'utf8');
const html = readFileSync(new URL('../web/index.html', import.meta.url), 'utf8');
test('web client offers free loan as a separate goods-only listing mode', () => {
  assert.match(html, /value="LOAN_FREE">Prêter gratuitement/);
  assert.match(app, /mode === 'LOAN_FREE'/);
  assert.match(app, /LOAN_FREE: 'PRÊT GRATUIT/);
  assert.match(app, /Prêt gratuit : aucun service, paiement ou échange n’est demandé/);
});
test('web listing detail permits a free-loan request by another authenticated member', () => {
  assert.match(app, /listing\.listingMode === 'LOAN_FREE'[\s\S]*currentUser\?\.id[\s\S]*currentUser\.id !== listing\.ownerUserId[\s\S]*listing\.status === 'PUBLISHED'/);
  assert.match(app, /showFreeLoanRequestForm\(listing, content\)/);
  assert.match(app, /free-loan-requests/);
  assert.match(app, /loanDueAt/);
});
test('web personal free-loan area supports return-only workflow and dispute reporting', () => {
  assert.match(html, /id="open-free-loans"/);
  assert.match(html, /id="free-loans-dialog"/);
  assert.match(app, /\/api\/v1\/my\/free-loans/);
  assert.match(app, /HAND_OVER_ITEM/);
  assert.match(app, /REPORT_ITEM_RETURN/);
  assert.match(app, /CONFIRM_ITEM_RETURN/);
});
