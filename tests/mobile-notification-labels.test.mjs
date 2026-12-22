import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

test('mobile notification center explains exchange transfer and dispute events in French', async () => {
  const ui = await readFile(new URL('../mobile/lib/main.dart', import.meta.url), 'utf8');
  const expected = [
    'LISTING_HANDED_OVER',
    'LISTING_RECEIVED',
    'LISTING_TRANSFER_DISPUTED',
    'EXCHANGE_DISPUTE_RESOLVED'
  ];
  for (const event of expected) assert.match(ui, new RegExp(`'${event}'\\s*:`));
});

test('mobile notification labels retain loan and donation lifecycle coverage', async () => {
  const ui = await readFile(new URL('../mobile/lib/main.dart', import.meta.url), 'utf8');
  for (const event of [
    'DONATION_REQUESTED',
    'DONATION_ACCEPTED',
    'DONATION_REJECTED',
    'DONATION_HANDED_OVER',
    'DONATION_RECEIVED',
    'DONATION_DISPUTED',
    'DONATION_DISPUTE_RESOLVED',
    'LOAN_REQUESTED',
    'LOAN_DISPUTED'
  ]) assert.match(ui, new RegExp(`'${event}'\\s*:`));
});
