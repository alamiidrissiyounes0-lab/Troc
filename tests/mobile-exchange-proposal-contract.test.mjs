import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const api = await readFile(new URL('../mobile/lib/src/api_client.dart', import.meta.url), 'utf8');
const app = await readFile(new URL('../mobile/lib/main.dart', import.meta.url), 'utf8');
const workflow = await readFile(new URL('../src/http/app.js', import.meta.url), 'utf8');
const policy = await readFile(new URL('../src/domain/exchange-workflow.js', import.meta.url), 'utf8');

test('mobile direct proposal uses authenticated existing exchange endpoint', () => {
  assert.match(api, /createExchange\(\{required List<String> participantIds/);
  assert.match(api, /POST', '\/api\/v1\/exchanges', authenticated: true/);
  assert.match(app, /_proposeDirectExchange\(Map targetListing\)/);
  assert.ok(app.includes('participantIds: [widget.userId, ownerId]'));
  assert.match(app, /'listingId': targetId, 'offeredByUserId': ownerId/);
  assert.match(app, /'listingId': selectedId!, 'offeredByUserId': widget.userId/);
  assert.match(workflow, /repository\.createExchange\(actor\.id, body/);
  assert.match(policy, /EVERY_PARTICIPANT_MUST_OFFER_LISTING/);
});

test('mobile proposal explains voluntary physical handoff and safer meeting practices', () => {
  assert.match(app, /lieu public et sûr/);
  assert.match(app, /Aucune livraison n’est imposée par TROC/);
  assert.match(app, /Ne partagez pas votre adresse personnelle/);
});
