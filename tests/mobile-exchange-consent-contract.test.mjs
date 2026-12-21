import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const api = await readFile(new URL('../mobile/lib/src/api_client.dart', import.meta.url), 'utf8');
const app = await readFile(new URL('../mobile/lib/main.dart', import.meta.url), 'utf8');
const http = await readFile(new URL('../src/http/app.js', import.meta.url), 'utf8');
const memory = await readFile(new URL('../src/repositories/memory-exchange-workflow.js', import.meta.url), 'utf8');
const postgres = await readFile(new URL('../src/repositories/postgres-exchange-workflow.js', import.meta.url), 'utf8');

test('mobile participant consent calls the authenticated consent endpoint explicitly', () => {
  assert.match(api, /consentToExchange\(String exchangeId\)/);
  assert.match(api, /POST.*api\/v1\/exchanges.*consent.*authenticated: true/);
  assert.match(app, /_consentToExchange\(String exchangeId\)/);
  assert.match(app, /Donner mon accord/);
  assert.match(app, /consents\[widget\.userId\] == true/);
  assert.match(http, /\/consent/);
});

test('exchange inbox shows the offered listings before asking for consent', () => {
  assert.match(app, /listingAssignments/);
  assert.match(app, /listing\['title'\]/);
  assert.match(memory, /title: listing\?\.title/);
  assert.match(postgres, /'title',l\.title,'city',l\.city/);
});
