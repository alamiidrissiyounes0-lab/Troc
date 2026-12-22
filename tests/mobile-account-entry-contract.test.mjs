import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const source = await readFile(new URL('../mobile/lib/main.dart', import.meta.url), 'utf8');

test('mobile entry screen does not ship a fake API hostname', () => {
  assert.doesNotMatch(source, /https:\/\/api\.example\.com/);
  assert.match(source, /String\.fromEnvironment\('TROC_API_URL'\)/);
  assert.match(source, /Adresse HTTPS de l’API TROC/);
});

test('mobile entry screen exposes account creation and confirmation', () => {
  assert.match(source, /api\.register\(_email\.text\.trim\(\), _password\.text\)/);
  assert.match(source, /Confirmer le mot de passe/);
  assert.match(source, /Les deux mots de passe ne correspondent pas/);
  assert.match(source, /Créer mon compte/);
  assert.match(source, /J’ai déjà un compte/);
});

test('mobile account creation explains the server and password requirements', () => {
  assert.match(source, /12 caractères minimum, majuscule, minuscule et chiffre/);
  assert.match(source, /L’adresse officielle du serveur TROC n’est pas encore intégrée/);
});
