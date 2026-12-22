import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const web = readFileSync(new URL('../web/app.js', import.meta.url), 'utf8');
const mobile = readFileSync(new URL('../mobile/lib/main.dart', import.meta.url), 'utf8');
const api = readFileSync(new URL('../mobile/lib/src/api_client.dart', import.meta.url), 'utf8');

test('web exposes owner-only hand-over and recipient-only receipt controls from persisted transfer state', () => {
  assert.match(web, /transfer\.status === 'PENDING' && ownerId === currentUser\.id/);
  assert.match(web, /transfer\.status === 'HANDED_OVER' && recipientId === currentUser\.id/);
  assert.match(web, /'Confirmer la réception'/);
  assert.match(web, /'Contester'/);
  assert.match(web, /transfers\/\$\{encodeURIComponent\(listingId\)\}\/\$\{action\}/);
});

test('Flutter client exposes separate transfer actions and role-gated controls', () => {
  assert.match(api, /handOverExchangeListing\(String exchangeId, String listingId\)/);
  assert.match(api, /confirmExchangeListingReceipt\(String exchangeId, String listingId/);
  assert.match(mobile, /ownerId == widget\.userId/);
  assert.match(mobile, /recipientId == widget\.userId/);
  assert.match(mobile, /_contestListingReceipt/);
  assert.match(mobile, /Remises et réceptions/);
});

test('Flutter exposes final collective completion only after every transfer is received', () => {
  assert.match(api, /confirmExchangeCompletion\(String exchangeId\)/);
  assert.match(api, /confirm-completion/);
  assert.match(mobile, /completionConfirmations/);
  assert.match(mobile, /allReceived/);
  assert.match(mobile, /Confirmer la fin de l'échange/);
});
