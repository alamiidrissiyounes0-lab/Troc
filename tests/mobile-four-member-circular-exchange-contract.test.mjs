import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

test('mobile circular exchange selector prevents repeated owners and listing assignments', async () => {
  const ui = await readFile(new URL('../mobile/lib/main.dart', import.meta.url), 'utf8');
  assert.match(ui, /excludedOwners = <String>/);
  assert.match(ui, /owners\.toSet\(\)\.length != participantCount - 1/);
  assert.match(ui, /listingIds\.toSet\(\)\.length != participantCount - 1/);
  assert.match(ui, /participantIds: \[widget\.userId, \.\.\.owners\]/);
});
