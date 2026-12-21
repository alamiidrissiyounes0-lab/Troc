import test from 'node:test';
import assert from 'node:assert/strict';
import { createMemoryRepository } from '../src/repositories/memory-repository.js';
import { attachMemoryExchangeWorkflow } from '../src/repositories/memory-exchange-workflow.js';

const listing = (id, ownerUserId, listingMode) => ({ id, ownerUserId, listingType: 'GOODS', listingMode, title: id, description: 'Description suffisamment longue pour le test.', category: 'Maison', city: 'Casablanca', status: 'PUBLISHED', createdAt: new Date().toISOString() });

test('un don ne peut pas être engagé dans un échange classique', async () => {
  const repo = createMemoryRepository({ users: [{ id: 'u1', accountStatus: 'ACTIVE' }, { id: 'u2', accountStatus: 'ACTIVE' }], listings: [listing('l1', 'u1', 'DONATION'), listing('l2', 'u2', 'EXCHANGE')] });
  attachMemoryExchangeWorkflow(repo);
  await assert.rejects(() => repo.createExchange('u1', { participantIds: ['u1','u2'], listings: [{ listingId: 'l1', offeredByUserId: 'u1' }, { listingId: 'l2', offeredByUserId: 'u2' }] }), /LISTING_MODE_NOT_EXCHANGE/);
});

test('un prêt contre service ne peut pas être engagé dans un échange classique', async () => {
  const repo = createMemoryRepository({ users: [{ id: 'u1', accountStatus: 'ACTIVE' }, { id: 'u2', accountStatus: 'ACTIVE' }], listings: [listing('l1', 'u1', 'LOAN_FOR_SERVICE'), listing('l2', 'u2', 'EXCHANGE')] });
  attachMemoryExchangeWorkflow(repo);
  await assert.rejects(() => repo.createExchange('u1', { participantIds: ['u1','u2'], listings: [{ listingId: 'l1', offeredByUserId: 'u1' }, { listingId: 'l2', offeredByUserId: 'u2' }] }), /LISTING_MODE_NOT_EXCHANGE/);
});
