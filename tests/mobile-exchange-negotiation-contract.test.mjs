import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

test('mobile exchange negotiation uses authenticated revision and history endpoints', async () => {
  const api = await readFile(new URL('../mobile/lib/src/api_client.dart', import.meta.url), 'utf8');
  const ui = await readFile(new URL('../mobile/lib/main.dart', import.meta.url), 'utf8');
  assert.match(api, /PUT', '\/api\/v1\/exchanges\/\$\{Uri\.encodeComponent\(exchangeId\)\}\/revision'/);
  assert.match(api, /GET', '\/api\/v1\/exchanges\/\$\{Uri\.encodeComponent\(exchangeId\)\}\/terms-history'/);
  assert.match(api, /authenticated: true/);
  assert.match(ui, /Négocier les conditions/);
  assert.match(ui, /Historique des conditions/);
  assert.match(ui, /Les accords précédents sont réinitialisés/);
});


test('mobile exchange revision can replace only the current member listing', async () => {
  const api = await readFile(new URL('../mobile/lib/src/api_client.dart', import.meta.url), 'utf8');
  const ui = await readFile(new URL('../mobile/lib/main.dart', import.meta.url), 'utf8');
  assert.match(api, /List<Map<String, String>>\? listings/);
  assert.match(api, /if \(listings != null\) 'listings': listings/);
  assert.match(ui, /Votre annonce dans cet échange/);
  assert.match(ui, /Remplacer par :/);
  assert.match(ui, /offeredByUserId'\]\?\.toString\(\) != widget\.userId/);
  assert.match(ui, /revisedAssignments\.add\(\{'listingId': selectedListingId!, 'offeredByUserId': widget\.userId\}\)/);
  assert.match(ui, /Les annonces des autres participants seront conservées/);
});
