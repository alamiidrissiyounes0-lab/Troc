import test from 'node:test';
import assert from 'node:assert/strict';
import { createMemoryRepository } from '../src/repositories/memory-repository.js';
import { attachMemoryDonationWorkflow } from '../src/repositories/memory-donation-workflow.js';
import { createDonationRequest, transitionDonation } from '../src/domain/donation-workflow.js';
const listing={id:'lst_gift',ownerUserId:'giver',listingType:'GOODS',listingMode:'DONATION',title:'Table',description:'Table en bon état',category:'Maison',city:'Casablanca',status:'PUBLISHED',createdAt:'2030-01-01T00:00:00.000Z'};
const setup=()=>attachMemoryDonationWorkflow(createMemoryRepository({listings:[structuredClone(listing)]}));
test('donation requests only apply to published donation listings and never require a service',async()=>{const r=setup();const d=await r.createDonationRequest('recipient','lst_gift');assert.equal(d.state,'REQUESTED');assert.equal(d.serviceDescription,undefined);await assert.rejects(()=>r.createDonationRequest('giver','lst_gift'),/INVALID_DONATION_PARTICIPANTS/);await assert.rejects(()=>r.createDonationRequest('x','missing'),/DONATION_LISTING_UNAVAILABLE/)});
test('owner accepts and hands over; recipient confirms receipt and listing closes',async()=>{const r=setup();const d=await r.createDonationRequest('recipient','lst_gift');await assert.rejects(()=>r.actOnDonation(d.id,'recipient','ACCEPT'),/INVALID_DONATION_TRANSITION/);await r.actOnDonation(d.id,'giver','ACCEPT');assert.equal((await r.getListing('lst_gift')).status,'RESERVED');await r.actOnDonation(d.id,'giver','HAND_OVER');const done=await r.actOnDonation(d.id,'recipient','CONFIRM_RECEIPT');assert.equal(done.state,'COMPLETED');assert.equal((await r.getListing('lst_gift')).status,'EXCHANGED')});
test('recipient may cancel a pending request; owner may reject without reserving the listing',async()=>{const r=setup();const a=await r.createDonationRequest('recipient','lst_gift');await r.actOnDonation(a.id,'recipient','CANCEL');assert.equal((await r.getListing('lst_gift')).status,'PUBLISHED');const b=await r.createDonationRequest('recipient2','lst_gift');await r.actOnDonation(b.id,'giver','REJECT');assert.equal((await r.getListing('lst_gift')).status,'PUBLISHED')});
test('either participant may dispute; outsider is forbidden',async()=>{const r=setup();const d=await r.createDonationRequest('recipient','lst_gift');await assert.rejects(()=>r.actOnDonation(d.id,'stranger','DISPUTE','Un problème suffisamment long'),/FORBIDDEN/);const disputed=await r.actOnDonation(d.id,'recipient','DISPUTE','Le don ne correspond pas à la description');assert.equal(disputed.state,'DISPUTED')});


test('a donation dispute preserves its prior state and cannot be overwritten by a second dispute', () => {
 const requested=createDonationRequest({id:'d2',listingId:'l2',ownerUserId:'owner',recipientUserId:'recipient',now:'2030-01-01'});
 const disputed=transitionDonation(requested,{actorUserId:'recipient',action:'DISPUTE',reason:'Le descriptif ne correspond pas à la réalité',now:'2030-01-02'});
 assert.equal(disputed.disputePreviousState,'REQUESTED');
 assert.throws(()=>transitionDonation(disputed,{actorUserId:'owner',action:'DISPUTE',reason:'Autre signalement suffisamment long',now:'2030-01-03'}),/DONATION_DISPUTE_ALREADY_OPEN/);
});
