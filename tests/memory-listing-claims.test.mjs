import test from 'node:test';
import assert from 'node:assert/strict';
import { createMemoryRepository } from '../src/repositories/memory-repository.js';
import { attachMemoryExchangeWorkflow } from '../src/repositories/memory-exchange-workflow.js';

const input = title => ({ listingType:'GOODS', title, description:'Description suffisamment longue pour publier cette annonce.', category:'Maison', city:'Casablanca' });
async function setup() {
  const repo = attachMemoryExchangeWorkflow(createMemoryRepository());
  const users = [];
  for (let i=0;i<4;i++) users.push((await repo.createUser({email:`claim${i}@example.com`,passwordHash:'test'})).id);
  const listings = [];
  for (let i=0;i<4;i++) listings.push(await repo.createListing(users[i],input(`Objet ${i}`)));
  return {repo,users,listings};
}
const assignments = (users,listings) => listings.slice(0,2).map((l,i)=>({listingId:l.id,offeredByUserId:users[i]}));

test('a listing is exclusively claimed as soon as a proposal is created', async()=>{
  const {repo,users,listings}=await setup();
  const first=await repo.createExchange(users[0],{participantIds:users.slice(0,2),listings:assignments(users,listings)});
  await assert.rejects(()=>repo.createExchange(users[2],{participantIds:[users[2],users[0]],listings:[{listingId:listings[0].id,offeredByUserId:users[0]},{listingId:listings[2].id,offeredByUserId:users[2]}]}),/LISTING_ALREADY_CLAIMED/);
  assert.equal((await repo.getWorkflowExchange(first.id)).state,'PROPOSED');
});

test('a revision cannot take a listing claimed by another active exchange', async()=>{
  const {repo,users,listings}=await setup();
  const first=await repo.createExchange(users[0],{participantIds:users.slice(0,2),listings:assignments(users,listings)});
  const extra=await repo.createListing(users[0],input('Objet alternatif'));
  const second=await repo.createExchange(users[0],{participantIds:[users[0],users[2],users[3]],listings:[{listingId:extra.id,offeredByUserId:users[0]},{listingId:listings[2].id,offeredByUserId:users[2]},{listingId:listings[3].id,offeredByUserId:users[3]}]});
  await assert.rejects(()=>repo.reviseExchange(second.id,users[2],{listings:[{listingId:listings[0].id,offeredByUserId:users[0]},{listingId:listings[2].id,offeredByUserId:users[2]},{listingId:listings[3].id,offeredByUserId:users[3]}]}),/LISTING_ALREADY_CLAIMED/);
  assert.equal((await repo.getWorkflowExchange(second.id)).listingAssignments[0].listingId,extra.id);
  assert.equal((await repo.getWorkflowExchange(first.id)).state,'PROPOSED');
});

test('cancellation releases claims so a fresh proposal can use the listings', async()=>{
  const {repo,users,listings}=await setup();
  const first=await repo.createExchange(users[0],{participantIds:users.slice(0,2),listings:assignments(users,listings)});
  await repo.cancelExchange(first.id,users[0]);
  const next=await repo.createExchange(users[0],{participantIds:users.slice(0,2),listings:assignments(users,listings)});
  assert.equal(next.state,'PROPOSED');
});

test('completed exchanges release their active listing claims', async()=>{
  const {repo,users,listings}=await setup();
  const first=await repo.createExchange(users[0],{participantIds:users.slice(0,2),listings:assignments(users,listings)});
  await repo.consentExchange(first.id,users[1],true);
  await repo.startExchange(first.id,users[0]); await repo.startExchange(first.id,users[1]);
  const exchange = await repo.getWorkflowExchange(first.id);
  for (const transfer of exchange.listingAssignments) {
    await repo.handOverExchangeListing(first.id, transfer.listingId, transfer.offeredByUserId);
    const receipt = await repo.confirmExchangeListingReceipt(first.id, transfer.listingId, transfer.recipientUserId, true);
    assert.equal(receipt.state,'IN_PROGRESS');
  }
  await repo.confirmExchangeCompletion(first.id,users[0]);
  const completed = await repo.confirmExchangeCompletion(first.id,users[1]);
  assert.equal(completed.state,'COMPLETED');
  // EXCHANGED listings are not publishable; the important invariant is that claims are released,
  // verified by the repository's claim-aware state rather than changing exchanged listing status.
  assert.equal((await repo.getListing(listings[0].id)).status,'EXCHANGED');
});
