import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const html = await readFile(new URL('../web/index.html', import.meta.url), 'utf8');
const js = await readFile(new URL('../web/app.js', import.meta.url), 'utf8');
const css = await readFile(new URL('../web/styles.css', import.meta.url), 'utf8');

test('web client exposes a private my-listings dialog and authenticated entry point', () => {
  assert.match(html, /id="open-my-listings" hidden>Mes annonces/);
  assert.match(html, /id="my-listings-dialog"/);
  assert.match(html, /id="my-listings-content"/);
  assert.match(js, /api\('\/api\/v1\/my\/listings\?limit=50'\)/);
  assert.match(js, /myListingsDialog\.showModal\(\)/);
});

test('my-listings controls only publish, archive or republish the current owner listing through the status API', () => {
  assert.match(js, /\/api\/v1\/listings\/\$\{encodeURIComponent\(listing\.id\)\}\/status/);
  assert.match(js, /change\('Archiver', 'ARCHIVED'\)/);
  assert.match(js, /change\('Republier', 'PUBLISHED'/);
  assert.match(js, /change\('Publier', 'PUBLISHED'/);
  assert.match(js, /myListingsDialog\.close\(\)/);
  assert.match(css, /\.my-listings-content/);
  assert.match(css, /\.my-listing-state/);
});
