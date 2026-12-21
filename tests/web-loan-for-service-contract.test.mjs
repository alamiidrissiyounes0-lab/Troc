import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const app = readFileSync(new URL('../web/app.js', import.meta.url), 'utf8');
const html = readFileSync(new URL('../web/index.html', import.meta.url), 'utf8');

test('web listing detail exposes a loan request only to another authenticated member', () => {
  assert.match(app, /listing\.listingMode === 'LOAN_FOR_SERVICE'[\s\S]*currentUser\?\.id[\s\S]*currentUser\.id !== listing\.ownerUserId[\s\S]*listing\.status === 'PUBLISHED'/);
  assert.match(app, /showLoanRequestForm\(listing, content\)/);
});

test('web loan request requires both agreed due dates and the advertised service', () => {
  assert.match(app, /serviceDescription: listing\.loanServiceDescription/);
  assert.match(app, /loanDueAt: new Date\(loanDate\.value\)\.toISOString\(\)/);
  assert.match(app, /serviceDueAt: new Date\(serviceDate\.value\)\.toISOString\(\)/);
  assert.match(app, /Le propriétaire doit encore l’accepter/);
});

test('web personal loan area exposes workflow actions and dispute reporting', () => {
  assert.match(html, /id="open-loans"/);
  assert.match(html, /id="loans-dialog"/);
  for (const action of ['ACCEPT', 'HAND_OVER_ITEM', 'REPORT_ITEM_RETURN', 'CONFIRM_ITEM_RETURN', 'REPORT_SERVICE_DONE', 'CONFIRM_SERVICE_DONE', 'DISPUTE']) assert.ok(app.includes(action), `missing ${action}`);
});
