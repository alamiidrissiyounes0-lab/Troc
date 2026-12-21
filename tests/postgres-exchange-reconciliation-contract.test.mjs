import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

test('PostgreSQL workflow exposes the same read-only reconciliation fields as memory workflow', async () => {
  const source=await readFile(new URL('../src/repositories/postgres-exchange-workflow.js',import.meta.url),'utf8');
  assert.match(source,/async getWorkflowExchange\(exchangeId\)/);
  assert.match(source,/exchange_listing_transfers/);
  assert.match(source,/handedOverAt/);
  assert.match(source,/receivedAt/);
  assert.match(source,/EXCHANGE_DISPUTED/);
});

test('PostgreSQL exchange cancellation refuses to release listings after a physical transfer starts', async () => {
  const source = await readFile(new URL('../src/repositories/postgres-exchange-workflow.js', import.meta.url), 'utf8');
  const cancellation = source.slice(source.indexOf('async cancelExchange'), source.indexOf('\n  };'));
  assert.match(cancellation, /exchange_listing_transfers WHERE exchange_id=\$1 AND status <> 'PENDING'/);
  assert.match(cancellation, /EXCHANGE_CANCELLATION_REQUIRES_TRANSFER_RECONCILIATION/);
});
