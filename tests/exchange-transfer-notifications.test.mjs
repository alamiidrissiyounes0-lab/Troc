import test from 'node:test';
import assert from 'node:assert/strict';
import { createMemoryRepository } from '../src/repositories/memory-repository.js';
import { attachMemoryExchangeWorkflow } from '../src/repositories/memory-exchange-workflow.js';

function setup() {
  const a='user-a', b='user-b', c='user-c', listingId='listing-a';
  const exchange={id:'exchange-1',initiatorUserId:a,state:'IN_PROGRESS',exchangeType:'CIRCULAR',participantIds:[a,b,c],participants:[{userId:a,order:1},{userId:b,order:2},{userId:c,order:3}],listingAssignments:[{listingId,offeredByUserId:a,recipientUserId:b},{listingId:'listing-c',offeredByUserId:c,recipientUserId:a}],transfers:[{listingId,offeredByUserId:a,recipientUserId:b,status:'PENDING',handedOverAt:null,receivedAt:null},{listingId:'listing-c',offeredByUserId:c,recipientUserId:a,status:'PENDING',handedOverAt:null,receivedAt:null}],events:[]};
  const repo=attachMemoryExchangeWorkflow(createMemoryRepository(),{exchanges:[exchange]});
  return {repo,a,b,c,listingId};
}

test('transfer hand-over queues private update notifications for other participants', async()=>{
  const {repo,a,b,c,listingId}=setup();
  await repo.handOverExchangeListing('exchange-1',listingId,a);
  const rows=repo.notificationOutboxStore;
  assert.equal(rows.length,2);
  assert.deepEqual(rows.map(x=>x.userId).sort(),[b,c]);
  assert.ok(rows.every(x=>x.eventType==='EXCHANGE_UPDATED' && x.payload.event==='LISTING_HANDED_OVER'));
});

test('receipt confirmation notifies other participants without exposing dispute or message content', async()=>{
  const {repo,a,b,c,listingId}=setup();
  await repo.handOverExchangeListing('exchange-1',listingId,a);
  repo.notificationOutboxStore.length=0;
  await repo.confirmExchangeListingReceipt('exchange-1',listingId,b,true);
  assert.deepEqual(repo.notificationOutboxStore.map(x=>x.userId).sort(),[a,c]);
  assert.ok(repo.notificationOutboxStore.every(x=>x.payload.event==='LISTING_RECEIVED' && !('reason' in x.payload)));
});

test('contested receipt queues update notifications to other participants', async()=>{
  const {repo,a,b,c,listingId}=setup();
  await repo.handOverExchangeListing('exchange-1',listingId,a);
  repo.notificationOutboxStore.length=0;
  await repo.confirmExchangeListingReceipt('exchange-1',listingId,b,false,'Je conteste la réception de ce bien car il ne correspond pas à ce qui avait été convenu.');
  assert.equal((await repo.getWorkflowExchange('exchange-1')).state,'DISPUTED');
  assert.deepEqual(repo.notificationOutboxStore.map(x=>x.userId).sort(),[a,c]);
  assert.ok(repo.notificationOutboxStore.every(x=>x.payload.event==='LISTING_TRANSFER_DISPUTED' && !('reason' in x.payload)));
});
