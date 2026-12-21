import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
const html = await readFile(new URL('../web/index.html', import.meta.url), 'utf8');
const js = await readFile(new URL('../web/app.js', import.meta.url), 'utf8');
const css = await readFile(new URL('../web/styles.css', import.meta.url), 'utf8');
test('notification center exposes accessible category filters for transfer and dispute events', () => {
  assert.match(html, /id="notifications-category"/);
  assert.match(html, /value="TRANSFERS"/);
  assert.match(html, /value="DISPUTES"/);
  assert.match(html, /value="MESSAGES"/);
  assert.match(js, /notificationCategory/);
  assert.match(js, /category: notificationCategory/);
  assert.match(js, /notifications-category.*addEventListener\('change'/);
  assert.match(css, /notification-filter-group/);
});
