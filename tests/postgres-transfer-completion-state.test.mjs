import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const source = await readFile(new URL('../src/repositories/postgres-exchange-workflow.js', import.meta.url), 'utf8');

test('PostgreSQL receipt confirmation never closes an exchange by itself', () => {
  const receipt = source.slice(source.indexOf('async confirmExchangeListingReceipt'), source.indexOf('async confirmExchangeCompletion'));
  assert.match(receipt, /state: received \? resultingState : 'DISPUTED'/);
  assert.match(receipt, /All physical receipts are required before the final collective/);
  assert.doesNotMatch(receipt, /UPDATE exchanges SET state='COMPLETED'/);
  assert.doesNotMatch(receipt, /UPDATE listings l SET status='EXCHANGED'/);
});

test('PostgreSQL final completion requires every receipt and every participant confirmation', () => {
  const completion = source.slice(source.indexOf('async confirmExchangeCompletion'), source.indexOf('async openExchangeDispute'));
  assert.match(completion, /ALL_LISTING_RECEIPTS_REQUIRED/);
  assert.match(completion, /completion_confirmed_at/);
  assert.match(completion, /UPDATE exchanges SET state='COMPLETED'/);
});

test('PostgreSQL dispute resume only restores transfers explicitly marked DISPUTED', () => {
  assert.match(source, /UPDATE exchange_listing_transfers SET status='HANDED_OVER',disputed_at=NULL WHERE exchange_id=\$1 AND status='DISPUTED'/);
});
