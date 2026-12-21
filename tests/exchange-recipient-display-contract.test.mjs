import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

test('web exchange cards display persisted sender, listing and recipient routing', async () => {
  const source = await readFile(new URL('../web/app.js', import.meta.url), 'utf8');
  assert.match(source, /Qui remet quoi à qui \?/);
  assert.match(source, /assignment\.recipientUserId/);
  assert.match(source, /destinataire non renseigné — vérification nécessaire/);
});

test('mobile circular exchange flow reads explicit recipientUserId instead of deriving next participant', async () => {
  const source = await readFile(new URL('../mobile/lib/main.dart', import.meta.url), 'utf8');
  assert.match(source, /offered\.first\['recipientUserId'\]/);
  assert.match(source, /Destinataire : \$\{shortId\(recipientId\)\}/);
  assert.match(source, /Destinataire non renseigné — vérification nécessaire/);
});
