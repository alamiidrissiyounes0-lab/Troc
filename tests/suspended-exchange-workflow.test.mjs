import test from 'node:test';
import assert from 'node:assert/strict';
import { createMemoryRepository } from '../src/repositories/memory-repository.js';
import { attachMemoryExchangeWorkflow } from '../src/repositories/memory-exchange-workflow.js';

const listing = title => ({ listingType:'GOODS', title, description:'Description suffisamment longue pour publier cette annonce.', category:'Maison', city:'Casablanca' });

async function setup() {
  const repo = attachMemoryExchangeWorkflow(createMemoryRepository({ users:[{id:'admin',role:'ADMIN',accountStatus:'ACTIVE'}] }));
  const a = await repo.createUser({email:'suspended-a@troc.test',passwordHash:'hash'});
  const b = await repo.createUser({email:'suspended-b@troc.test',passwordHash:'hash'});
  const la = await repo.createListing(a.id, listing('Table'));
  const lb = await repo.createListing(b.id, listing('Chaise'));
  const exchange = await repo.createExchange(a.id, { participantIds:[a.id,b.id], listings:[{listingId:la.id,offeredByUserId:a.id},{listingId:lb.id,offeredByUserId:b.id}] });
  return {repo,a,b,la,lb,exchange};
}

async function suspend(repo, userId) {
  await repo.setMemberAccountStatus({targetUserId:userId,actorUserId:'admin',status:'SUSPENDED',reason:'Suspension de contrôle pour test du workflow.'});
}

test('suspension freezes consent and revision in an existing proposal without releasing claims', async () => {
  const {repo,a,b,exchange,la,lb} = await setup();
  await suspend(repo,b.id);
  await assert.rejects(() => repo.consentExchange(exchange.id,a.id,true), /EXCHANGE_PARTICIPANT_ACCOUNT_NOT_ACTIVE/);
  await assert.rejects(() => repo.reviseExchange(exchange.id,a.id,{terms:'Nouvelles conditions de test'}), /EXCHANGE_PARTICIPANT_ACCOUNT_NOT_ACTIVE/);
  assert.equal((await repo.getWorkflowExchange(exchange.id)).state,'PROPOSED');
  assert.equal((await repo.getListing(la.id)).status,'PUBLISHED');
  assert.equal((await repo.getListing(lb.id)).status,'PUBLISHED');
});

test('suspension freezes completion and participant cancellation after an exchange has started', async () => {
  const {repo,a,b,exchange,la,lb} = await setup();
  await repo.consentExchange(exchange.id,b.id,true);
  await repo.startExchange(exchange.id,a.id); await repo.startExchange(exchange.id,b.id);
  await suspend(repo,b.id);
  await assert.rejects(() => repo.confirmExchangeCompletion(exchange.id,a.id), /EXCHANGE_PARTICIPANT_ACCOUNT_NOT_ACTIVE/);
  await assert.rejects(() => repo.cancelExchange(exchange.id,a.id), /EXCHANGE_PARTICIPANT_ACCOUNT_NOT_ACTIVE/);
  const current = await repo.getWorkflowExchange(exchange.id);
  assert.equal(current.state,'IN_PROGRESS');
  assert.deepEqual(current.completionConfirmations,{});
  assert.equal((await repo.getListing(la.id)).status,'RESERVED');
  assert.equal((await repo.getListing(lb.id)).status,'RESERVED');
});

test('a suspended participant can be reactivated and the frozen exchange can resume', async () => {
  const {repo,a,b,exchange} = await setup();
  await repo.consentExchange(exchange.id,b.id,true);
  await repo.startExchange(exchange.id,a.id); await repo.startExchange(exchange.id,b.id);
  await suspend(repo,b.id);
  await assert.rejects(() => repo.confirmExchangeCompletion(exchange.id,a.id), /EXCHANGE_PARTICIPANT_ACCOUNT_NOT_ACTIVE/);
  await repo.setMemberAccountStatus({targetUserId:b.id,actorUserId:'admin',status:'ACTIVE',reason:'Réactivation après vérification du compte.'});
  const current = await repo.getWorkflowExchange(exchange.id);
  for (const transfer of current.listingAssignments) {
    await repo.handOverExchangeListing(exchange.id, transfer.listingId, transfer.offeredByUserId);
    const result = await repo.confirmExchangeListingReceipt(exchange.id, transfer.listingId, transfer.recipientUserId, true);
    assert.equal(result.state, 'IN_PROGRESS');
  }
  await repo.confirmExchangeCompletion(exchange.id,a.id);
  const completed = await repo.confirmExchangeCompletion(exchange.id,b.id);
  assert.equal(completed.state,'COMPLETED');
});

test('PostgreSQL workflow checks and share-locks every participant before member actions', async () => {
  const { readFile } = await import('node:fs/promises');
  const source = await readFile(new URL('../src/repositories/postgres-exchange-workflow.js', import.meta.url), 'utf8');
  assert.match(source, /account_status='ACTIVE' FOR SHARE OF u/);
  assert.equal((source.match(/await assertActiveExchangeParticipants\(client, exchangeId\)/g) ?? []).length, 6);
});
