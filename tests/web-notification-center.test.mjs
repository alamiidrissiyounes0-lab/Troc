import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
const html = await readFile(new URL('../web/index.html', import.meta.url), 'utf8');
const js = await readFile(new URL('../web/app.js', import.meta.url), 'utf8');
const css = await readFile(new URL('../web/styles.css', import.meta.url), 'utf8');
test('notification center exposes authenticated entry point and accessible dialog', () => {
  assert.match(html, /id="open-notifications" hidden/);
  assert.match(html, /id="notification-count"/);
  assert.match(html, /id="notifications-dialog"/);
  assert.match(html, /id="notifications-list"[^>]*aria-live="polite"/);
});
test('notification center uses scoped API actions and safe text rendering', () => {
  assert.match(js, /\/api\/v1\/notifications\?/);
  assert.match(js, /\/api\/v1\/notifications\/read-all/);
  assert.match(js, /\/api\/v1\/notifications\/\$\{encodeURIComponent\(item\.id\)\}\/read/);
  assert.match(js, /make\('p', 'notification-item-message', notificationText\(item\)\)/);
  assert.doesNotMatch(js, /innerHTML\s*=/);
});
test('notification center provides unread filter, pagination and responsive styling', () => {
  assert.match(js, /notificationUnreadOnly/);
  assert.match(js, /notificationOffset/);
  assert.match(css, /\.notifications-dialog/);
  assert.match(css, /\.notification-item\.is-unread/);
});

test('exchange notifications open the matching exchange and its private conversation', () => {
  assert.match(js, /payload\.exchangeId/);
  assert.match(js, /data-exchange-id/);
  assert.match(js, /Ouvrir cet échange/);
  assert.match(js, /messageToggle\?\.click\(\)/);
  assert.match(js, /notificationsDialog\.close\(\)/);
});
