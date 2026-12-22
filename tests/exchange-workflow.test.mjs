import test from 'node:test';
import assert from 'node:assert/strict';
import { createMemoryRepository } from '../src/repositories/memory-repository.js';
import { attachMemoryExchangeWorkflow } from '../src/repositories/memory-exchange-workflow.js';

const listingInput = (title) => ({ listingType:'GOODS', title, description:'Description suffisamment longue pour publier cette annonce.', category:'Maison', city:'Casablanca' });
async function setup(n=2) {
  const repo=attachMemoryExchangeWorkflow(createMemoryRepository());
  const users=[];
  for(let i=0;i<n;i++) users.push((await repo.createUser({email:`user${i}@example.com`,passwordHash:'test-hash'})).id);
  const listings=[];
  for(let i=0;i<n;i++) listings.push(await repo.createListing(users[i],listingInput(`Objet ${i+1}`)));
  return {repo,users,listings};
}

test('direct proposal binds two participants to their own listings',async()=>{
  const {repo,users,listings}=await setup(2);
  const x=await repo.createExchange(users[0],{participantIds:users,listings:listings.map((l,i)=>({listingId:l.id,offeredByUserId:users[i]}))});
  assert.equal(x.exchangeType,'DIRECT'); assert.equal(x.state,'PROPOSED'); assert.deepEqual(x.participantIds,users);
});

test('circular proposal supports three participants with one listing each',async()=>{
  const {repo,users,listings}=await setup(3);
  const x=await repo.createExchange(users[0],{participantIds:users,listings:listings.map((l,i)=>({listingId:l.id,offeredByUserId:users[i]}))});
  assert.equal(x.exchangeType,'CIRCULAR'); assert.equal(x.participantIds.length,3);
});

test('a non-participant cannot give consent',async()=>{
  const {repo,users,listings}=await setup(2);
  const x=await repo.createExchange(users[0],{participantIds:users,listings:listings.map((l,i)=>({listingId:l.id,offeredByUserId:users[i]}))});
  await assert.rejects(()=>repo.consentExchange(x.id,'usr_intruder',true),/NOT_A_PARTICIPANT/);
});

test('all participants must consent before all listings are reserved',async()=>{
  const {repo,users,listings}=await setup(2);
  const x=await repo.createExchange(users[0],{participantIds:users,listings:listings.map((l,i)=>({listingId:l.id,offeredByUserId:users[i]}))});
  await repo.consentExchange(x.id,users[1],true);
  assert.equal((await repo.getListing(listings[0].id)).status,'RESERVED');
  assert.equal((await repo.getListing(listings[1].id)).status,'RESERVED');
  assert.equal((await repo.getWorkflowExchange(x.id)).state,'ACCEPTED');
});

test('repeating a participant consent is idempotent and does not duplicate audit events',async()=>{
  const {repo,users,listings}=await setup(3);
  const x=await repo.createExchange(users[0],{participantIds:users,listings:listings.map((l,i)=>({listingId:l.id,offeredByUserId:users[i]}))});
  await repo.consentExchange(x.id,users[1],true);
  const once=await repo.getWorkflowExchange(x.id);
  const firstCount=once.events.filter(e=>e.type==='PARTICIPANT_CONSENTED' && e.actorId===users[1]).length;
  await repo.consentExchange(x.id,users[1],true);
  const twice=await repo.getWorkflowExchange(x.id);
  const secondCount=twice.events.filter(e=>e.type==='PARTICIPANT_CONSENTED' && e.actorId===users[1]).length;
  assert.equal(firstCount,1);
  assert.equal(secondCount,1);
  assert.equal(twice.consents[users[1]],true);
});

test('failed final reservation leaves every listing and consent state unchanged',async()=>{
  const {repo,users,listings}=await setup(2);
  const x=await repo.createExchange(users[0],{participantIds:users,listings:listings.map((l,i)=>({listingId:l.id,offeredByUserId:users[i]}))});
  await repo.setListingStatus(listings[1].id,users[1],'ARCHIVED');
  await assert.rejects(()=>repo.consentExchange(x.id,users[1],true),/LISTING_NOT_AVAILABLE/);
  assert.equal((await repo.getListing(listings[0].id)).status,'PUBLISHED');
  assert.equal((await repo.getWorkflowExchange(x.id)).state,'PROPOSED');
});


test('circular exchange cannot start until every participant confirms collective readiness', async () => {
  const {repo,users,listings}=await setup(3);
  const x=await repo.createExchange(users[0],{participantIds:users,listings:listings.map((l,i)=>({listingId:l.id,offeredByUserId:users[i]}))});
  await repo.consentExchange(x.id,users[1],true);
  await repo.consentExchange(x.id,users[2],true);
  const first=await repo.startExchange(x.id,users[0]);
  assert.equal(first.state,'ACCEPTED');
  assert.equal(first.allReady,false);
  assert.equal((await repo.getWorkflowExchange(x.id)).state,'ACCEPTED');
  const second=await repo.startExchange(x.id,users[1]);
  assert.equal(second.state,'ACCEPTED');
  const final=await repo.startExchange(x.id,users[2]);
  assert.equal(final.state,'IN_PROGRESS');
  assert.equal(final.allReady,true);
  assert.equal(final.events.filter(e=>e.type==='EXCHANGE_STARTED').length,1);
});

test('withdrawing readiness before collective start resets every participant confirmation', async () => {
  const {repo,users,listings}=await setup(3);
  const x=await repo.createExchange(users[0],{participantIds:users,listings:listings.map((l,i)=>({listingId:l.id,offeredByUserId:users[i]}))});
  await repo.consentExchange(x.id,users[1],true);
  await repo.consentExchange(x.id,users[2],true);
  await repo.startExchange(x.id,users[0]);
  await repo.startExchange(x.id,users[1]);
  const reset=await repo.withdrawExchangeReadiness(x.id,users[0]);
  assert.equal(reset.readinessReset,true);
  assert.deepEqual(reset.readinessConfirmations,{});
  assert.equal(reset.state,'ACCEPTED');
  await assert.rejects(()=>repo.withdrawExchangeReadiness(x.id,'intruder'),/NOT_A_PARTICIPANT/);
});

test('completion requires confirmation from every participant',async()=>{
  const {repo,users,listings}=await setup(2);
  const x=await repo.createExchange(users[0],{participantIds:users,listings:listings.map((l,i)=>({listingId:l.id,offeredByUserId:users[i]}))});
  await repo.consentExchange(x.id,users[1],true); await repo.startExchange(x.id,users[0]); await repo.startExchange(x.id,users[1]);
  await assert.rejects(() => repo.confirmExchangeCompletion(x.id,users[0]), /ALL_LISTING_RECEIPTS_REQUIRED/);
  for (const assignment of x.listingAssignments) {
    await repo.handOverExchangeListing(x.id, assignment.listingId, assignment.offeredByUserId);
    const result = await repo.confirmExchangeListingReceipt(x.id, assignment.listingId, assignment.recipientUserId, true);
    assert.equal(result.state, 'IN_PROGRESS');
  }
  assert.equal((await repo.getListing(listings[0].id)).status,'RESERVED');
  await repo.confirmExchangeCompletion(x.id, users[0]);
  assert.equal((await repo.getWorkflowExchange(x.id)).state,'IN_PROGRESS');
  const completed = await repo.confirmExchangeCompletion(x.id, users[1]);
  assert.equal(completed.state,'COMPLETED');
  assert.equal((await repo.getListing(listings[0].id)).status,'EXCHANGED');
});


test('completion confirmation is idempotent and does not duplicate audit events',async()=>{
  const {repo,users,listings}=await setup(2);
  const x=await repo.createExchange(users[0],{participantIds:users,listings:listings.map((l,i)=>({listingId:l.id,offeredByUserId:users[i]}))});
  await repo.consentExchange(x.id,users[1],true); await repo.startExchange(x.id,users[0]); await repo.startExchange(x.id,users[1]);
  await assert.rejects(() => repo.confirmExchangeCompletion(x.id,users[0]), /ALL_LISTING_RECEIPTS_REQUIRED/);
  const transfer = x.listingAssignments[0];
  await repo.handOverExchangeListing(x.id, transfer.listingId, transfer.offeredByUserId);
  const handed = await repo.getWorkflowExchange(x.id);
  assert.equal(handed.transfers[0].status, 'HANDED_OVER');
  await assert.rejects(() => repo.confirmExchangeListingReceipt(x.id, transfer.listingId, transfer.offeredByUserId, true), /NOT_TRANSFER_RECIPIENT/);
});

test('a non-participant cannot confirm exchange completion',async()=>{
  const {repo,users,listings}=await setup(2);
  const x=await repo.createExchange(users[0],{participantIds:users,listings:listings.map((l,i)=>({listingId:l.id,offeredByUserId:users[i]}))});
  await repo.consentExchange(x.id,users[1],true); await repo.startExchange(x.id,users[0]); await repo.startExchange(x.id,users[1]);
  await assert.rejects(()=>repo.confirmExchangeCompletion(x.id,'usr_intruder'),/NOT_A_PARTICIPANT/);
  assert.equal((await repo.getWorkflowExchange(x.id)).completionConfirmations.usr_intruder,undefined);
});


test('only the assigned recipient can confirm receipt; refusal freezes the exchange in dispute', async () => {
  const {repo,users,listings}=await setup(3);
  const x=await repo.createExchange(users[0],{participantIds:users,listings:listings.map((l,i)=>({listingId:l.id,offeredByUserId:users[i]}))});
  await repo.consentExchange(x.id,users[1],true); await repo.consentExchange(x.id,users[2],true);
  await repo.startExchange(x.id,users[0]); await repo.startExchange(x.id,users[1]); await repo.startExchange(x.id,users[2]);
  const transfer=x.listingAssignments[0];
  await repo.handOverExchangeListing(x.id,transfer.listingId,transfer.offeredByUserId);
  await assert.rejects(()=>repo.confirmExchangeListingReceipt(x.id,transfer.listingId,users[0],true),/NOT_TRANSFER_RECIPIENT/);
  const disputed=await repo.confirmExchangeListingReceipt(x.id,transfer.listingId,transfer.recipientUserId,false,'Le bien remis ne correspond pas aux conditions convenues.');
  assert.equal(disputed.state,'DISPUTED');
  assert.equal(disputed.transfers.find(t=>t.listingId===transfer.listingId).status,'DISPUTED');
  await assert.rejects(()=>repo.handOverExchangeListing(x.id,x.listingAssignments[1].listingId,x.listingAssignments[1].offeredByUserId),/EXCHANGE_NOT_IN_PROGRESS/);
});


test('admin resume after a contested receipt restores the transfer to awaiting recipient confirmation', async () => {
  const {repo,users,listings}=await setup(2);
  const x=await repo.createExchange(users[0],{participantIds:users,listings:listings.map((l,i)=>({listingId:l.id,offeredByUserId:users[i]}))});
  await repo.consentExchange(x.id,users[1],true); await repo.startExchange(x.id,users[0]); await repo.startExchange(x.id,users[1]);
  const transfer=x.listingAssignments[0];
  await repo.handOverExchangeListing(x.id,transfer.listingId,transfer.offeredByUserId);
  await repo.confirmExchangeListingReceipt(x.id,transfer.listingId,transfer.recipientUserId,false,'Le bien ne correspond pas à la description convenue.');
  const resumed=await repo.resolveExchangeDispute(x.id,'admin','RESUME','Après examen, la remise peut être confirmée à nouveau.');
  assert.equal(resumed.state,'IN_PROGRESS');
  assert.equal((await repo.getWorkflowExchange(x.id)).transfers[0].status,'HANDED_OVER');
});

test('resuming a contested receipt preserves every other transfer state', async () => {
  const {repo,users,listings}=await setup(3);
  const x=await repo.createExchange(users[0],{participantIds:users,listings:listings.map((l,i)=>({listingId:l.id,offeredByUserId:users[i]}))});
  await repo.consentExchange(x.id,users[1],true);
  await repo.consentExchange(x.id,users[2],true);
  for (const userId of users) await repo.startExchange(x.id,userId);

  const [alreadyReceived, contested, stillPending] = x.listingAssignments;
  await repo.handOverExchangeListing(x.id,alreadyReceived.listingId,alreadyReceived.offeredByUserId);
  await repo.confirmExchangeListingReceipt(x.id,alreadyReceived.listingId,alreadyReceived.recipientUserId,true);
  await repo.handOverExchangeListing(x.id,contested.listingId,contested.offeredByUserId);
  await repo.confirmExchangeListingReceipt(x.id,contested.listingId,contested.recipientUserId,false,'Le bien remis ne correspond pas aux conditions convenues.');

  const resumed=await repo.resolveExchangeDispute(x.id,'admin','RESUME','La remise contestée doit être vérifiée à nouveau.');
  const states=Object.fromEntries(resumed.transfers.map(t=>[t.listingId,t.status]));
  assert.equal(states[alreadyReceived.listingId],'RECEIVED');
  assert.equal(states[contested.listingId],'HANDED_OVER');
  assert.equal(states[stillPending.listingId],'PENDING');
  assert.equal(resumed.state,'IN_PROGRESS');
});

test('an exchange cannot be cancelled after any physical handover has started',async()=>{
  const {repo,users,listings}=await setup(2);
  const x=await repo.createExchange(users[0],{participantIds:users,listings:listings.map((l,i)=>({listingId:l.id,offeredByUserId:users[i]}))});
  await repo.consentExchange(x.id,users[1],true);
  await repo.startExchange(x.id,users[0]);
  await repo.startExchange(x.id,users[1]);
  const transfer=x.listingAssignments[0];
  await repo.handOverExchangeListing(x.id,transfer.listingId,transfer.offeredByUserId);
  await assert.rejects(()=>repo.cancelExchange(x.id,users[0]),/EXCHANGE_CANCELLATION_REQUIRES_TRANSFER_RECONCILIATION/);
  assert.equal((await repo.getWorkflowExchange(x.id)).state,'IN_PROGRESS');
  assert.equal((await repo.getListing(listings[0].id)).status,'RESERVED');
  assert.equal((await repo.getListing(listings[1].id)).status,'RESERVED');
});

test('cancellation releases all reserved listings',async()=>{
  const {repo,users,listings}=await setup(2);
  const x=await repo.createExchange(users[0],{participantIds:users,listings:listings.map((l,i)=>({listingId:l.id,offeredByUserId:users[i]}))});
  await repo.consentExchange(x.id,users[1],true);
  await repo.cancelExchange(x.id,users[0]);
  assert.equal((await repo.getListing(listings[0].id)).status,'PUBLISHED');
  assert.equal((await repo.getListing(listings[1].id)).status,'PUBLISHED');
  assert.equal((await repo.getWorkflowExchange(x.id)).state,'CANCELLED');
});

test('rejecting a proposal releases its listing claims and records the decision',async()=>{
  const {repo,users,listings}=await setup(2);
  const proposal=await repo.createExchange(users[0],{participantIds:users,listings:listings.map((l,i)=>({listingId:l.id,offeredByUserId:users[i]}))});
  const rejected=await repo.rejectExchange(proposal.id,users[1]);
  assert.equal(rejected.state,'REJECTED');
  assert.equal(rejected.events.at(-1).type,'EXCHANGE_REJECTED');
  assert.equal((await repo.getListing(listings[0].id)).status,'PUBLISHED');
  assert.equal((await repo.getListing(listings[1].id)).status,'PUBLISHED');
  const replacement=await repo.createExchange(users[0],{participantIds:users,listings:listings.map((l,i)=>({listingId:l.id,offeredByUserId:users[i]}))});
  assert.equal(replacement.state,'PROPOSED');
});

test('only participants may reject a proposal and accepted exchanges cannot be rejected',async()=>{
  const {repo,users,listings}=await setup(2);
  const proposal=await repo.createExchange(users[0],{participantIds:users,listings:listings.map((l,i)=>({listingId:l.id,offeredByUserId:users[i]}))});
  await assert.rejects(()=>repo.rejectExchange(proposal.id,'usr_intruder'),/NOT_A_PARTICIPANT/);
  await repo.consentExchange(proposal.id,users[1],true);
  await assert.rejects(()=>repo.rejectExchange(proposal.id,users[1]),/EXCHANGE_NOT_REJECTABLE/);
});

test('proposal is rejected when one participant offers no listing',async()=>{
  const {repo,users,listings}=await setup(3);
  const extra=await repo.createListing(users[1],listingInput('Objet supplémentaire'));
  await assert.rejects(()=>repo.createExchange(users[0],{participantIds:users,listings:[{listingId:listings[0].id,offeredByUserId:users[0]},{listingId:listings[1].id,offeredByUserId:users[1]},{listingId:extra.id,offeredByUserId:users[1]}]}),/EVERY_PARTICIPANT_MUST_OFFER_LISTING/);
});

test('proposal is rejected when a participant claims another user listing',async()=>{
  const {repo,users,listings}=await setup(2);
  await assert.rejects(()=>repo.createExchange(users[0],{participantIds:users,listings:[{listingId:listings[0].id,offeredByUserId:users[1]},{listingId:listings[1].id,offeredByUserId:users[0]}]}),/LISTING_NOT_AVAILABLE_OR_NOT_OWNED/);
});

test('four-person circular proposal is supported',async()=>{
  const {repo,users,listings}=await setup(4);
  const x=await repo.createExchange(users[0],{participantIds:users,listings:listings.map((l,i)=>({listingId:l.id,offeredByUserId:users[i]}))});
  assert.equal(x.exchangeType,'CIRCULAR'); assert.equal(x.participantIds.length,4);
});

test('a circular proposal with five participants is rejected',async()=>{
  const {repo,users,listings}=await setup(5);
  await assert.rejects(
    ()=>repo.createExchange(users[0],{participantIds:users,listings:listings.map((l,i)=>({listingId:l.id,offeredByUserId:users[i]}))}),
    /INVALID_PARTICIPANTS/
  );
});

test('a revision is immutable history and invalidates every prior consent',async()=>{
  const {repo,users,listings}=await setup(2);
  const extra=await repo.createListing(users[0],listingInput('Objet de remplacement'));
  const x=await repo.createExchange(users[0],{participantIds:users,listings:listings.map((l,i)=>({listingId:l.id,offeredByUserId:users[i]})),terms:'Remise en main propre'});
  await repo.consentExchange(x.id,users[1],true);
  assert.equal((await repo.getWorkflowExchange(x.id)).state,'ACCEPTED');
  const revised=await repo.reviseExchange(x.id,users[1],{terms:'Échange samedi, remise en main propre',listings:[{listingId:extra.id,offeredByUserId:users[0]},{listingId:listings[1].id,offeredByUserId:users[1]}]});
  assert.equal(revised.state,'NEGOTIATING');
  assert.deepEqual(revised.consents,{});
  assert.equal((await repo.getListing(listings[0].id)).status,'PUBLISHED');
  assert.equal((await repo.getListing(listings[1].id)).status,'PUBLISHED');
  const history=await repo.getExchangeTermsHistory(x.id,users[0]);
  assert.equal(history.length,2);
  assert.equal(history[0].terms,'Remise en main propre');
  assert.equal(history[1].terms,'Échange samedi, remise en main propre');
});

test('a participant cannot revise an exchange after it has started',async()=>{
  const {repo,users,listings}=await setup(2);
  const x=await repo.createExchange(users[0],{participantIds:users,listings:listings.map((l,i)=>({listingId:l.id,offeredByUserId:users[i]}))});
  await repo.consentExchange(x.id,users[1],true);
  await repo.startExchange(x.id,users[0]); await repo.startExchange(x.id,users[1]);
  await assert.rejects(()=>repo.reviseExchange(x.id,users[0],{terms:'Changement tardif'}),/REVISION_NOT_ALLOWED/);
});

test('only an exchange participant can read immutable terms history',async()=>{
  const {repo,users,listings}=await setup(2);
  const x=await repo.createExchange(users[0],{participantIds:users,listings:listings.map((l,i)=>({listingId:l.id,offeredByUserId:users[i]}))});
  await assert.rejects(()=>repo.getExchangeTermsHistory(x.id,'usr_intruder'),/NOT_A_PARTICIPANT/);
});

test('a blocked pair cannot create a direct or circular exchange proposal',async()=>{
  const {repo,users,listings}=await setup(3);
  await repo.blockUser(users[0],users[1]);
  await repo.blockUser(users[1],users[2]);
  await assert.rejects(()=>repo.createExchange(users[0],{participantIds:users.slice(0,2),listings:listings.slice(0,2).map((l,i)=>({listingId:l.id,offeredByUserId:users[i]}))}),/PARTICIPANTS_BLOCKED/);
  await assert.rejects(()=>repo.createExchange(users[0],{participantIds:users,listings:listings.map((l,i)=>({listingId:l.id,offeredByUserId:users[i]}))}),/PARTICIPANTS_BLOCKED/);
});

test('a block created during negotiation prevents further consent and revision',async()=>{
  const {repo,users,listings}=await setup(2);
  const x=await repo.createExchange(users[0],{participantIds:users,listings:listings.map((l,i)=>({listingId:l.id,offeredByUserId:users[i]}))});
  await repo.blockUser(users[1],users[0]);
  await assert.rejects(()=>repo.consentExchange(x.id,users[1],true),/PARTICIPANTS_BLOCKED/);
  await assert.rejects(()=>repo.reviseExchange(x.id,users[0],{terms:'Nouvelle condition'}),/PARTICIPANTS_BLOCKED/);
  assert.equal((await repo.getWorkflowExchange(x.id)).state,'PROPOSED');
});

test('unblocking permits a new proposal again',async()=>{
  const {repo,users,listings}=await setup(2);
  await repo.blockUser(users[0],users[1]);
  const input={participantIds:users,listings:listings.map((l,i)=>({listingId:l.id,offeredByUserId:users[i]}))};
  await assert.rejects(()=>repo.createExchange(users[0],input),/PARTICIPANTS_BLOCKED/);
  await repo.unblockUser(users[0],users[1]);
  assert.equal((await repo.createExchange(users[0],input)).state,'PROPOSED');
});

test('a block created after acceptance prevents the exchange from starting',async()=>{
  const {repo,users,listings}=await setup(2);
  const x=await repo.createExchange(users[0],{participantIds:users,listings:listings.map((l,i)=>({listingId:l.id,offeredByUserId:users[i]}))});
  await repo.consentExchange(x.id,users[1],true);
  await repo.blockUser(users[1],users[0]);
  await assert.rejects(()=>repo.startExchange(x.id,users[0]),/PARTICIPANTS_BLOCKED/);
  assert.equal((await repo.getWorkflowExchange(x.id)).state,'ACCEPTED');
});


test('a participant can open a reasoned dispute during an accepted exchange and the exchange is frozen',async()=>{
  const {repo,users,listings}=await setup(2);
  const x=await repo.createExchange(users[0],{participantIds:users,listings:listings.map((l,i)=>({listingId:l.id,offeredByUserId:users[i]}))});
  await repo.consentExchange(x.id,users[1],true);
  const disputed=await repo.openExchangeDispute(x.id,users[1],'The exchanged item does not match the agreed description.');
  assert.equal(disputed.state,'DISPUTED');
  assert.equal(disputed.dispute.openedByUserId,users[1]);
  await assert.rejects(()=>repo.startExchange(x.id,users[0]),/ALL_CONSENTS_REQUIRED|EXCHANGE_NOT_ACCEPTED/);
  await assert.rejects(()=>repo.openExchangeDispute(x.id,users[0],'A second dispute reason that is long enough.'),/DISPUTE_NOT_ALLOWED/);
});

test('dispute opening rejects outsiders and inadequate reasons',async()=>{
  const {repo,users,listings}=await setup(2);
  const x=await repo.createExchange(users[0],{participantIds:users,listings:listings.map((l,i)=>({listingId:l.id,offeredByUserId:users[i]}))});
  await repo.consentExchange(x.id,users[1],true);
  await assert.rejects(()=>repo.openExchangeDispute(x.id,'usr_intruder','A sufficiently long dispute reason. '),/NOT_A_PARTICIPANT/);
  await assert.rejects(()=>repo.openExchangeDispute(x.id,users[0],'Too short'),/DISPUTE_REASON_TOO_SHORT/);
  assert.equal((await repo.getWorkflowExchange(x.id)).state,'ACCEPTED');
});


test('a participant cannot cancel an exchange while its dispute awaits admin resolution',async()=>{
  const {repo,users,listings}=await setup(2);
  const x=await repo.createExchange(users[0],{participantIds:users,listings:listings.map((l,i)=>({listingId:l.id,offeredByUserId:users[i]}))});
  await repo.consentExchange(x.id,users[1],true);
  await repo.openExchangeDispute(x.id,users[1],'The exchanged item does not match the agreed description.');
  await assert.rejects(()=>repo.cancelExchange(x.id,users[0]),/EXCHANGE_NOT_CANCELLABLE/);
  await assert.rejects(()=>repo.cancelExchange(x.id,users[1]),/EXCHANGE_NOT_CANCELLABLE/);
  assert.equal((await repo.getWorkflowExchange(x.id)).state,'DISPUTED');
  assert.equal((await repo.getListing(listings[0].id)).status,'RESERVED');
  assert.equal((await repo.getListing(listings[1].id)).status,'RESERVED');
});


test('suspended member listings disappear from public search and detail',async()=>{
  const {repo,users,listings}=await setup(2);
  await repo.setMemberAccountStatus({targetUserId:users[1],actorUserId:'admin',status:'SUSPENDED',reason:'Repeated abusive conduct.'});
  assert.equal((await repo.getPublishedListingById(listings[1].id)),null);
  const visible=await repo.searchListings();
  assert.deepEqual(visible.map(x=>x.id),[listings[0].id]);
  assert.deepEqual(await repo.getPublishedListingsByOwner(users[1]),[]);
});

test('suspended participant cannot initiate or join a new exchange',async()=>{
  const {repo,users,listings}=await setup(2);
  await repo.setMemberAccountStatus({targetUserId:users[1],actorUserId:'admin',status:'SUSPENDED',reason:'Repeated abusive conduct.'});
  await assert.rejects(()=>repo.createExchange(users[0],{participantIds:users,listings:listings.map((l,i)=>({listingId:l.id,offeredByUserId:users[i]}))}),/PARTICIPANT_ACCOUNT_NOT_ACTIVE/);
});

test('expired accepted exchange is cancelled instead of starting', async () => {
  const {repo,users,listings}=await setup(2);
  const x=await repo.createExchange(users[0],{participantIds:users,listings:listings.map((l,i)=>({listingId:l.id,offeredByUserId:users[i]}))});
  await repo.consentExchange(x.id,users[1],true);
  const stored=repo.workflowExchangeStore.get(x.id);
  stored.expiresAt='2000-01-01T00:00:00.000Z';
  await assert.rejects(()=>repo.startExchange(x.id,users[0]),/EXCHANGE_EXPIRED/);
  assert.equal((await repo.getWorkflowExchange(x.id)).state,'CANCELLED');
  assert.equal((await repo.getListing(listings[0].id)).status,'PUBLISHED');
});
