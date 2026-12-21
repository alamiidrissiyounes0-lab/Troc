import { randomUUID } from 'node:crypto';

const ACTIVE = new Set(['REQUESTED','ACCEPTED','HANDED_OVER','DISPUTED']);
export function createDonationRequest({id=randomUUID(),listingId,ownerUserId,recipientUserId,now=new Date()}={}) {
  if (!id || !listingId || !ownerUserId || !recipientUserId || ownerUserId===recipientUserId) throw new Error('INVALID_DONATION_PARTICIPANTS');
  const at=new Date(now).toISOString();
  return {id,listingId,ownerUserId,recipientUserId,state:'REQUESTED',handedOverAt:null,receivedAt:null,disputeReason:null,createdAt:at,updatedAt:at,events:[{type:'DONATION_REQUESTED',actorUserId:recipientUserId,at}]};
}
export function transitionDonation(current,{actorUserId,action,reason,now=new Date()}={}) {
  if (!current || !ACTIVE.has(current.state)) throw new Error('DONATION_NOT_ACTIVE');
  if (![current.ownerUserId,current.recipientUserId].includes(actorUserId)) throw new Error('FORBIDDEN');
  const owner=actorUserId===current.ownerUserId, next=structuredClone(current), at=new Date(now).toISOString();
  const move=(state,role,newState,event)=>{if(current.state!==state || (role==='OWNER'&&!owner)||(role==='RECIPIENT'&&owner)) throw new Error('INVALID_DONATION_TRANSITION'); next.state=newState; next.events.push({type:event,actorUserId,at});};
  switch(action){
    case 'ACCEPT': move('REQUESTED','OWNER','ACCEPTED','DONATION_ACCEPTED'); break;
    case 'REJECT': move('REQUESTED','OWNER','REJECTED','DONATION_REJECTED'); break;
    case 'HAND_OVER': move('ACCEPTED','OWNER','HANDED_OVER','DONATION_HANDED_OVER'); next.handedOverAt=at; break;
    case 'CONFIRM_RECEIPT': move('HANDED_OVER','RECIPIENT','COMPLETED','DONATION_RECEIVED'); next.receivedAt=at; break;
    case 'DISPUTE': if(current.state==='DISPUTED') throw new Error('DONATION_DISPUTE_ALREADY_OPEN'); next.disputePreviousState=current.state; if(typeof reason!=='string'||reason.trim().length<10||reason.trim().length>1000) throw new Error('INVALID_DISPUTE_REASON'); next.state='DISPUTED'; next.disputeReason=reason.trim(); next.events.push({type:'DONATION_DISPUTED',actorUserId,at}); break;
    case 'CANCEL': if(current.state!=='REQUESTED'||owner) throw new Error('INVALID_DONATION_TRANSITION'); next.state='CANCELLED'; next.events.push({type:'DONATION_CANCELLED',actorUserId,at}); break;
    default: throw new Error('UNKNOWN_DONATION_ACTION');
  }
  next.updatedAt=at; return next;
}
