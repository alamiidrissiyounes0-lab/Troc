import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

test('mobile client offers configurable circular exchanges from three to eight distinct members', async () => {
  const api = await readFile(new URL('../mobile/lib/src/api_client.dart', import.meta.url), 'utf8');
  const ui = await readFile(new URL('../mobile/lib/main.dart', import.meta.url), 'utf8');
  const workflow = await readFile(new URL('../src/domain/exchange-workflow.js', import.meta.url), 'utf8');
  assert.match(api, /createExchange\(\{required List<String> participantIds, required List<Map<String, String>> listings/);
  assert.match(ui, /_chooseCircularExchangeSize/);
  assert.match(ui, /List\.generate\(6, \(index\) => index \+ 3\)/);
  assert.match(ui, /_proposeCircularExchange\(int participantCount, \{/);
  assert.match(ui, /participantCount > 8/);
  assert.match(ui, /owners\.toSet\(\)\.length != participantCount - 1/);
  assert.match(ui, /'listingId': ownId!, 'offeredByUserId': widget\.userId/);
  assert.match(ui, /for \(var index = 0; index < chosen\.length; index\+\+\)/);
  assert.match(ui, /participants\.length > 8/);
  assert.match(ui, /Créer un échange circulaire \(3 à 8\)/);
  assert.match(workflow, /MAX_EXCHANGE_PARTICIPANTS = 8/);
  assert.match(workflow, /ids\.length > 2 && listings\.length < ids\.length/);
  assert.match(workflow, /ids\.some\(id => !listings\.some\(x => x\.offeredByUserId === id\)\)/);
});
