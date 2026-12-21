export const MAX_EXCHANGE_PARTICIPANTS = 4;

const STATES = new Set(['PROPOSED','NEGOTIATING','ACCEPTED','IN_PROGRESS','COMPLETED','CANCELLED','REJECTED','DISPUTED']);

export function validateExchangeProposal({ initiatorUserId, participantIds, listings }) {
  if (!initiatorUserId || !Array.isArray(participantIds) || !Array.isArray(listings)) return fail('INVALID_PROPOSAL');
  const ids = [...new Set(participantIds)];
  if (ids.length !== participantIds.length || !ids.includes(initiatorUserId) || ids.length < 2 || ids.length > MAX_EXCHANGE_PARTICIPANTS) return fail('INVALID_PARTICIPANTS');
  if (ids.length === 2 && listings.length < 2) return fail('INSUFFICIENT_LISTINGS');
  if (ids.length > 2 && listings.length < ids.length) return fail('INSUFFICIENT_LISTINGS');
  if (listings.some(x => !x || !x.listingId || !ids.includes(x.offeredByUserId))) return fail('INVALID_LISTING_ASSIGNMENT');
  if (new Set(listings.map(x => x.listingId)).size !== listings.length) return fail('DUPLICATE_LISTING');
  if (ids.some(id => !listings.some(x => x.offeredByUserId === id))) return fail('EVERY_PARTICIPANT_MUST_OFFER_LISTING');
  return { valid: true, participantIds: ids, exchangeType: ids.length === 2 ? 'DIRECT' : 'CIRCULAR' };
}

export function canConsent(exchange, actorUserId) {
  if (!exchange || !exchange.participantIds.includes(actorUserId)) return fail('NOT_A_PARTICIPANT');
  if (!['PROPOSED','NEGOTIATING'].includes(exchange.state)) return fail('CONSENT_CLOSED');
  return { allowed: true };
}

export function canConfirmCompletion(exchange, actorUserId) {
  if (!exchange || !exchange.participantIds.includes(actorUserId)) return fail('NOT_A_PARTICIPANT');
  if (exchange.state !== 'IN_PROGRESS') return fail('EXCHANGE_NOT_IN_PROGRESS');
  return { allowed: true };
}

export function allParticipantsConsented(exchange) {
  return exchange.participantIds.every(id => exchange.consents?.[id] === true);
}

export function allParticipantsConfirmed(exchange) {
  return exchange.participantIds.every(id => exchange.completionConfirmations?.[id] === true);
}

function fail(code) { return { valid: false, allowed: false, code }; }

export function validateDisputeReason(reason) {
  if (typeof reason !== 'string') return fail('DISPUTE_REASON_REQUIRED');
  const normalized = reason.trim();
  if (normalized.length < 20) return fail('DISPUTE_REASON_TOO_SHORT');
  if (normalized.length > 2000) return fail('DISPUTE_REASON_TOO_LONG');
  return { valid: true, reason: normalized };
}

// Assign each offered listing to the next participant in the agreed circular order.
export function assignExchangeRecipients(participantIds, listings) {
  if (!Array.isArray(participantIds) || participantIds.length < 2 || participantIds.length > MAX_EXCHANGE_PARTICIPANTS || !Array.isArray(listings)) throw new Error('INVALID_EXCHANGE_ROUTE');
  const nextByOwner = new Map(participantIds.map((id, index) => [id, participantIds[(index + 1) % participantIds.length]]));
  return listings.map((assignment) => {
    const recipientUserId = nextByOwner.get(assignment.offeredByUserId);
    if (!recipientUserId) throw new Error('INVALID_LISTING_ASSIGNMENT');
    if (assignment.recipientUserId && assignment.recipientUserId !== recipientUserId) throw new Error('INVALID_EXCHANGE_RECIPIENT');
    return { ...assignment, recipientUserId };
  });
}
