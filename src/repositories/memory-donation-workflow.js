import { createDonationRequest, transitionDonation } from '../domain/donation-workflow.js';
import { randomUUID } from 'node:crypto';
export function attachMemoryDonationWorkflow(repository){
 const donations=new Map();
 const adminDecisions=repository.adminAuditDecisions??=[];
 repository.createDonationRequest=async(recipientUserId,listingId)=>{
  const listing=await repository.getListing(listingId);
  if(!listing||listing.status!=='PUBLISHED'||listing.listingMode!=='DONATION') throw new Error('DONATION_LISTING_UNAVAILABLE');
  if(listing.ownerUserId===recipientUserId) throw new Error('INVALID_DONATION_PARTICIPANTS');
  const item=createDonationRequest({id:randomUUID(),listingId,ownerUserId:listing.ownerUserId,recipientUserId}); donations.set(item.id,item); return structuredClone(item);
 };
 repository.listMyDonations=async userId=>[...donations.values()].filter(x=>x.ownerUserId===userId||x.recipientUserId===userId).sort((a,b)=>b.createdAt.localeCompare(a.createdAt)).map(x=>structuredClone(x));
 repository.listAdminDisputedDonations=async({limit=30,offset=0}={})=>[...donations.values()].filter(x=>x.state==='DISPUTED').sort((a,b)=>b.updatedAt.localeCompare(a.updatedAt)).slice(Math.max(0,Number(offset)||0),Math.max(0,Number(offset)||0)+Math.max(1,Math.min(100,Number(limit)||30))).map(x=>({id:x.id,listingId:x.listingId,ownerUserId:x.ownerUserId,recipientUserId:x.recipientUserId,state:x.state,reason:x.disputeReason,previousState:x.disputePreviousState??null,openedAt:x.updatedAt}));
 repository.resolveDonationDispute=async(id,adminUserId,decision,reason)=>{const x=donations.get(id);if(!x||x.state!=='DISPUTED')throw new Error('DISPUTE_NOT_OPEN');if(!['RESUME','CANCEL'].includes(decision))throw new Error('INVALID_DISPUTE_DECISION');const note=typeof reason==='string'?reason.trim():'';if(note.length<10||note.length>1000)throw new Error('INVALID_DISPUTE_DECISION_REASON');const previous=x.disputePreviousState;if(!['REQUESTED','ACCEPTED','HANDED_OVER'].includes(previous))throw new Error('DISPUTE_CANNOT_RESUME');if(decision==='CANCEL'&&previous==='HANDED_OVER')throw new Error('DONATION_ALREADY_HANDED_OVER');if(decision==='CANCEL'&&previous==='ACCEPTED'){try{await repository.setListingStatus(x.listingId,x.ownerUserId,'PUBLISHED')}catch{throw new Error('DONATION_LISTING_NOT_RELEASABLE')}}const at=new Date().toISOString();x.state=decision==='RESUME'?previous:'CANCELLED';x.resolvedAt=at;x.resolvedByUserId=adminUserId;x.resolutionDecision=decision;x.resolutionReason=note;x.updatedAt=at;x.events.push({type:'DONATION_DISPUTE_RESOLVED',actorUserId:adminUserId,at});adminDecisions.push({category:'DONATION',eventId:id,targetId:id,adminUserId,action:decision,reason:note,createdAt:at});repository.notificationOutboxStore??=[];for(const userId of [x.ownerUserId,x.recipientUserId])repository.notificationOutboxStore.push({userId,eventType:'DONATION_UPDATED',payload:{donationId:id,event:'DONATION_DISPUTE_RESOLVED',decision},status:'PENDING',createdAt:at});return structuredClone({id,state:x.state,decision,resolvedByUserId:adminUserId,resolvedAt:at})};
 repository.actOnDonation=async(id,actorUserId,action,reason)=>{
  const current=donations.get(id); if(!current) throw new Error('DONATION_NOT_FOUND');
  const next=transitionDonation(current,{actorUserId,action,reason});
  if(action==='DISPUTE')next.disputePreviousState=current.state;
  if(action==='ACCEPT'&&!repository.claimDonationListing?.(current.listingId,current.ownerUserId)) throw new Error('DONATION_LISTING_UNAVAILABLE');
  if(action==='REJECT'||action==='CANCEL') { /* listing remains published */ }
  if(action==='CONFIRM_RECEIPT') repository.completeDonationListing?.(current.listingId,current.ownerUserId);
  donations.set(id,next); return structuredClone(next);
 };
 return repository;
}
