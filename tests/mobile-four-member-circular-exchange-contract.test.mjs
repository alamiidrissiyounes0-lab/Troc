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

test('mobile circular exchange selector exposes only three or four participants', async () => {
  const ui = await readFile(new URL('../mobile/lib/main.dart', import.meta.url), 'utf8');
  assert.match(ui, /List\.generate\(2, \(index\) => index \+ 3\)/);
  assert.match(ui, /participantCount > 4/);
});

test('configuring a suggested circular SWAP never offers more than four participants', async () => {
  const ui = await readFile(new URL('../mobile/lib/main.dart', import.meta.url), 'utf8');
  assert.match(ui, /\.clamp\(3, 4\)\.toInt\(\)/);
  assert.doesNotMatch(ui, /\.clamp\(3, 8\)\.toInt\(\)/);
});
