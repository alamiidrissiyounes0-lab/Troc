export const EXCHANGE_STATES = Object.freeze([
  'PROPOSED', 'NEGOTIATING', 'ACCEPTED', 'IN_PROGRESS',
  'COMPLETED', 'CANCELLED', 'REJECTED', 'DISPUTED'
]);

const transitions = Object.freeze({
  PROPOSED: ['NEGOTIATING', 'ACCEPTED', 'REJECTED', 'CANCELLED'],
  NEGOTIATING: ['ACCEPTED', 'REJECTED', 'CANCELLED'],
  ACCEPTED: ['IN_PROGRESS', 'CANCELLED', 'DISPUTED'],
  IN_PROGRESS: ['COMPLETED', 'CANCELLED', 'DISPUTED'],
  COMPLETED: [], CANCELLED: [], REJECTED: [], DISPUTED: []
});

export function evaluateTransition(exchange, nextState, actorId) {
  if (!exchange || typeof exchange !== 'object') return deny('EXCHANGE_NOT_FOUND');
  if (!EXCHANGE_STATES.includes(nextState)) return deny('UNKNOWN_STATE');
  if (!exchange.participantIds?.includes(actorId)) return deny('NOT_A_PARTICIPANT');
  if (!transitions[exchange.state]?.includes(nextState)) return deny('TRANSITION_NOT_ALLOWED');
  if (nextState === 'ACCEPTED') {
    const consents = exchange.consents ?? {};
    const allConsented = exchange.participantIds.every(id => consents[id] === true);
    if (!allConsented) return deny('CONSENT_REQUIRED_FROM_EVERY_PARTICIPANT');
  }
  if (nextState === 'COMPLETED') {
    const confirmations = exchange.completionConfirmations ?? {};
    const allConfirmed = exchange.participantIds.every(id => confirmations[id] === true);
    if (!allConfirmed) return deny('COMPLETION_CONFIRMATION_REQUIRED_FROM_EVERY_PARTICIPANT');
  }
  if (exchange.state === 'DISPUTED') return deny('DISPUTE_BLOCKS_TRANSITION');
  return { allowed: true, code: 'OK' };
}
function deny(code) { return { allowed: false, code }; }
