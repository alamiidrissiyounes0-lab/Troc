import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const migration = await readFile(new URL('../database/migrations/009_active_listing_claims.sql', import.meta.url), 'utf8');

test('active listing claims have a database-enforced unique listing key', () => {
  assert.match(migration, /listing_id uuid PRIMARY KEY REFERENCES listings\(id\)/);
  assert.match(migration, /INSERT INTO listing_active_claims\(listing_id, exchange_id\)/);
});

test('exchange listing insertion claims atomically and reports conflicts', () => {
  assert.match(migration, /BEFORE INSERT ON exchange_listings/);
  assert.match(migration, /LISTING_ALREADY_CLAIMED/);
});

test('claims are released on assignment removal and terminal exchange states', () => {
  assert.match(migration, /AFTER DELETE ON exchange_listings/);
  assert.match(migration, /'COMPLETED','CANCELLED','REJECTED'/);
  assert.match(migration, /DELETE FROM listing_active_claims WHERE exchange_id = NEW.id/);
});

test('migration refuses silent conflict resolution during backfill', () => {
  assert.match(migration, /WHERE e\.state IN \('PROPOSED','NEGOTIATING','ACCEPTED','IN_PROGRESS','DISPUTED'\)/);
  assert.doesNotMatch(migration, /ON CONFLICT/i);
});
