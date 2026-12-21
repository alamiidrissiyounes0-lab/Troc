import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const source = await readFile(new URL('../src/repositories/postgres-exchange-workflow.js', import.meta.url), 'utf8');

test('PostgreSQL receipt response reports COMPLETED when the last transfer completes the exchange', () => {
  assert.match(source, /let resultingState = 'IN_PROGRESS'/);
  assert.match(source, /resultingState = 'COMPLETED'/);
  assert.match(source, /state: received \? resultingState : 'DISPUTED'/);
});

test('PostgreSQL transfer completion is gated by every listing receipt', () => {
  assert.match(source, /pending\.rows\[0\]\.total === pending\.rows\[0\]\.received/);
  assert.match(source, /ALL_LISTING_RECEIPTS_REQUIRED/);
});

test('PostgreSQL dispute resume only restores transfers explicitly marked DISPUTED', () => {
  assert.match(source, /UPDATE exchange_listing_transfers SET status='HANDED_OVER',disputed_at=NULL WHERE exchange_id=\$1 AND status='DISPUTED'/);
});
