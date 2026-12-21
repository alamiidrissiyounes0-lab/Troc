import test from 'node:test';
import assert from 'node:assert/strict';
import { createMemoryRepository } from '../src/repositories/memory-repository.js';
import { attachMemoryExchangeWorkflow } from '../src/repositories/memory-exchange-workflow.js';

const past = '2020-01-01T00:00:00.000Z';

test('expiry cancels due exchanges and releases only reserved listings', async () => {
  const repository = createMemoryRepository({ listings: [
    { id: 'l1', ownerUserId: 'u1', status: 'RESERVED' },
    { id: 'l2', ownerUserId: 'u2', status: 'ARCHIVED' },
    { id: 'l3', ownerUserId: 'u3', status: 'PUBLISHED' }
  ] });
  attachMemoryExchangeWorkflow(repository, { exchanges: [
    { id: 'e1', state: 'ACCEPTED', expiresAt: past, listingAssignments: [
      { listingId: 'l1', offeredByUserId: 'u1' },
      { listingId: 'l2', offeredByUserId: 'u2' }
    ], events: [] },
    { id: 'e2', state: 'IN_PROGRESS', expiresAt: past, listingAssignments: [{ listingId: 'l3', offeredByUserId: 'u3' }], events: [] }
  ] });
  const result = await repository.expireDueExchanges({ now: new Date('2026-12-17T12:00:00Z') });
  assert.deepEqual(result, { expiredCount: 1, exchangeIds: ['e1'] });
  assert.equal((await repository.getListing('l1')).status, 'PUBLISHED');
  assert.equal((await repository.getListing('l2')).status, 'ARCHIVED');
  assert.equal((await repository.getListing('l3')).status, 'PUBLISHED');
});

test('expiry is idempotent and does not cancel active exchanges', async () => {
  const repository = createMemoryRepository();
  attachMemoryExchangeWorkflow(repository, { exchanges: [
    { id: 'e1', state: 'CANCELLED', expiresAt: past, listingAssignments: [], events: [] },
    { id: 'e2', state: 'IN_PROGRESS', expiresAt: past, listingAssignments: [], events: [] }
  ] });
  assert.equal((await repository.expireDueExchanges()).expiredCount, 0);
});
