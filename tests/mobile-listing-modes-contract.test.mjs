import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const ui = await readFile(new URL('../mobile/lib/main.dart', import.meta.url), 'utf8');
const api = await readFile(new URL('../mobile/lib/src/api_client.dart', import.meta.url), 'utf8');

test('Flutter new-publication and edit forms both offer the two loan modes', () => {
  const publish = ui.slice(ui.indexOf('Future<void> _publishListing()'), ui.indexOf('Future<void> _editListing('));
  const edit = ui.slice(ui.indexOf('Future<void> _editListing('), ui.indexOf('Future<void> _archiveListing('));
  assert.match(publish, /value: 'EXCHANGE'.*Échanger/s);
  assert.match(publish, /value: 'DONATION'.*Donner gratuitement, sans contrepartie/s);
  assert.match(publish, /value: 'LOAN_FREE'.*Prêter gratuitement, avec restitution/s);
  assert.match(publish, /value: 'LOAN_FOR_SERVICE'.*Prêter un bien contre un service/s);
  assert.match(publish, /Service attendu en contrepartie/);
  assert.match(publish, /loanServiceDescription: mode == 'LOAN_FOR_SERVICE'/);
  assert.match(edit, /value: 'LOAN_FOR_SERVICE'/);
});

test('Flutter API sends listing mode and loan service terms and supports mode filtering', () => {
  assert.match(api, /String\? listingMode/);
  assert.match(api, /query\['listingMode'\] = listingMode\.trim\(\)/);
  assert.match(api, /'listingMode': listingMode/);
  assert.match(api, /'loanServiceDescription': loanServiceDescription\.trim\(\)/);
});
