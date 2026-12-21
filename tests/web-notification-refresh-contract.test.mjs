import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const app = await readFile(new URL('../web/app.js', import.meta.url), 'utf8');

test('notification inbox refreshes from durable REST while open and visible', () => {
  assert.match(app, /function startNotificationRefresh\(\)/);
  assert.match(app, /window\.setInterval\([\s\S]*?15000\)/);
  assert.match(app, /document\.visibilityState !== 'visible'/);
  assert.match(app, /!notificationsDialog\.open/);
  assert.match(app, /void loadNotifications\(\)/);
});

test('notification refresh timer is stopped when dialog closes and on logout', () => {
  assert.match(app, /notificationsDialog\.addEventListener\('close', stopNotificationRefresh\)/);
  assert.match(app, /notificationsDialog\.close\(\)/);
  assert.match(app, /window\.clearInterval\(notificationRefreshTimer\)/);
});

test('notification inbox refreshes after a suspended tab becomes visible', () => {
  assert.match(app, /document\.addEventListener\('visibilitychange'[\s\S]*?document\.visibilityState === 'visible'[\s\S]*?loadNotifications/);
});
