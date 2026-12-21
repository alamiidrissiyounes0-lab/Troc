import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

test('transfer confirmation migration creates constrained per-listing delivery records and backfills existing exchanges', async () => {
  const sql = await readFile(new URL('../database/migrations/023_exchange_transfer_confirmations.sql', import.meta.url), 'utf8');
  assert.match(sql, /CREATE TABLE exchange_listing_transfers/);
  assert.match(sql, /'PENDING','HANDED_OVER','RECEIVED','DISPUTED'/);
  assert.match(sql, /FOREIGN KEY \(exchange_id, listing_id, offered_by_user_id, recipient_user_id\)[\s\S]*REFERENCES exchange_listings/);
  assert.match(sql, /INSERT INTO exchange_listing_transfers[\s\S]*SELECT exchange_id, listing_id, offered_by_user_id, recipient_user_id[\s\S]*FROM exchange_listings/);
  assert.match(sql, /handed_over_at IS NOT NULL/);
  assert.match(sql, /received_at IS NOT NULL/);
});

test('HTTP exposes separate owner hand-over and recipient receipt actions', async () => {
  const source = await readFile(new URL('../src/http/app.js', import.meta.url), 'utf8');
  assert.match(source, /transfers\\\/\(\[\^\/\]\+\)\\\/\(hand-over\|receipt\)/);
  assert.match(source, /handOverExchangeListing/);
  assert.match(source, /confirmExchangeListingReceipt/);
});
