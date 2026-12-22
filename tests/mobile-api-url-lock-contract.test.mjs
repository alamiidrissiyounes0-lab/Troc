import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const source = await readFile(new URL('../mobile/lib/main.dart', import.meta.url), 'utf8');

test('a build-time API URL is authoritative for account entry', () => {
  assert.match(source, /static const _configuredApiUrl = String\.fromEnvironment\('TROC_API_URL'\)/);
  assert.match(source, /configuredUrl\.isNotEmpty \? configuredUrl : \(widget\.requireConfiguredApi \? '' : _url\.text\.trim\(\)\)/);
});

test('the production API URL cannot be edited in the mobile app', () => {
  assert.match(source, /if \(widget\.requireConfiguredApi && _configuredApiUrl\.trim\(\)\.isEmpty\)/);
  assert.match(source, /Configuration du serveur indisponible/);
  assert.match(source, /Configuration technique/);
  assert.match(source, /Réservée à la version de développement/);
});

test('development can still configure an HTTPS endpoint before deployment', () => {
  assert.match(source, /uri\.scheme != 'https'/);
  assert.match(source, /TextField\(controller: _url/);
});
