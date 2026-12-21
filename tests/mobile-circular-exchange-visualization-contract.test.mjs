import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

test('mobile circular exchanges display the participant-to-participant chain and consent progress', async () => {
  const ui = await readFile(new URL('../mobile/lib/main.dart', import.meta.url), 'utf8');
  assert.match(ui, /Widget _circularExchangeFlow\(Map<String, dynamic> value\)/);
  assert.match(ui, /offered\.first\['recipientUserId'\]/);
  assert.match(ui, /offeredByUserId/);
  assert.match(ui, /Chaîne circulaire proposée/);
  assert.match(ui, /Accords : \$acceptedCount/);
  assert.match(ui, /Les noms complets et les coordonnées privées ne sont pas affichés ici/);
});
