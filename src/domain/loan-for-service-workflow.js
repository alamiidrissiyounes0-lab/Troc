const ACTIVE = new Set(['REQUESTED', 'ACCEPTED', 'ITEM_HANDED_OVER', 'ITEM_RETURNED_PENDING_CONFIRMATION', 'ITEM_RETURNED', 'SERVICE_REPORTED', 'DISPUTED']);
const TERMINAL = new Set(['COMPLETED', 'CANCELLED']);

export function createLoanForService({ id, listingId, lenderUserId, borrowerUserId, serviceDescription, loanDueAt, serviceDueAt, now = new Date() }) {
  if (!id || !listingId || !lenderUserId || !borrowerUserId || lenderUserId === borrowerUserId) throw new Error('INVALID_LOAN_PARTICIPANTS');
  if (typeof serviceDescription !== 'string' || serviceDescription.trim().length < 10 || serviceDescription.trim().length > 1000) throw new Error('INVALID_LOAN_SERVICE_DESCRIPTION');
  const nowMs = Date.parse(now);
  const loanDue = Date.parse(loanDueAt); const serviceDue = Date.parse(serviceDueAt);
  if (!Number.isFinite(nowMs) || !Number.isFinite(loanDue) || !Number.isFinite(serviceDue) || loanDue <= nowMs || serviceDue < loanDue) throw new Error('INVALID_LOAN_DUE_DATES');
  const at = new Date(nowMs).toISOString();
  return { id, listingId, lenderUserId, borrowerUserId, serviceDescription: serviceDescription.trim(), loanDueAt: new Date(loanDue).toISOString(), serviceDueAt: new Date(serviceDue).toISOString(), state: 'REQUESTED', itemHandedOverAt: null, itemReturnReportedAt: null, itemReturnedAt: null, serviceReportedAt: null, completedAt: null, disputeReason: null, disputePreviousState: null, events: [{ type: 'LOAN_REQUESTED', actorUserId: borrowerUserId, at }] };
}

export function transitionLoanForService(loan, { actorUserId, action, reason, now = new Date() } = {}) {
  if (!loan || !ACTIVE.has(loan.state)) throw new Error('LOAN_NOT_ACTIVE');
  if (![loan.lenderUserId, loan.borrowerUserId].includes(actorUserId)) throw new Error('FORBIDDEN');
  const nowMs = Date.parse(now);
  if (!Number.isFinite(nowMs)) throw new Error('INVALID_LOAN_ACTION_DATE');
  const next = structuredClone(loan); const at = new Date(nowMs).toISOString();
  const isLender = actorUserId === loan.lenderUserId;
  const move = (allowedState, requiredRole, newState, event) => {
    if (loan.state !== allowedState || (requiredRole === 'LENDER' && !isLender) || (requiredRole === 'BORROWER' && isLender)) throw new Error('INVALID_LOAN_TRANSITION');
    next.state = newState; next.events.push({ type: event, actorUserId, at });
  };
  switch (action) {
    case 'ACCEPT': move('REQUESTED', 'LENDER', 'ACCEPTED', 'LOAN_ACCEPTED'); break;
    case 'REJECT': move('REQUESTED', 'LENDER', 'CANCELLED', 'LOAN_REJECTED'); break;
    case 'HAND_OVER_ITEM': move('ACCEPTED', 'LENDER', 'ITEM_HANDED_OVER', 'LOAN_ITEM_HANDED_OVER'); next.itemHandedOverAt = at; break;
    case 'REPORT_ITEM_RETURN': move('ITEM_HANDED_OVER', 'BORROWER', 'ITEM_RETURNED_PENDING_CONFIRMATION', 'LOAN_ITEM_RETURN_REPORTED'); next.itemReturnReportedAt = at; break;
    case 'CONFIRM_ITEM_RETURN': move('ITEM_RETURNED_PENDING_CONFIRMATION', 'LENDER', 'ITEM_RETURNED', 'LOAN_ITEM_RETURN_CONFIRMED'); next.itemReturnedAt = at; break;
    case 'REPORT_SERVICE_DONE':
      if (loan.state !== 'ITEM_RETURNED' || isLender) throw new Error('INVALID_LOAN_TRANSITION');
      next.state = 'SERVICE_REPORTED'; next.serviceReportedAt = at; next.events.push({ type: 'LOAN_SERVICE_REPORTED', actorUserId, at }); break;
    case 'CONFIRM_SERVICE_DONE': move('SERVICE_REPORTED', 'LENDER', 'COMPLETED', 'LOAN_SERVICE_CONFIRMED'); next.completedAt = at; break;
    case 'DISPUTE':
      if (loan.state === 'DISPUTED') throw new Error('LOAN_DISPUTE_ALREADY_OPEN');
      next.disputePreviousState = loan.state;
      if (typeof reason !== 'string' || reason.trim().length < 10 || reason.trim().length > 1000) throw new Error('INVALID_DISPUTE_REASON');
      next.state = 'DISPUTED'; next.disputeReason = reason.trim(); next.events.push({ type: 'LOAN_DISPUTED', actorUserId, at }); break;
    case 'CANCEL':
      if (!isLender || !['REQUESTED', 'ACCEPTED'].includes(loan.state)) throw new Error('INVALID_LOAN_TRANSITION');
      next.state = 'CANCELLED'; next.events.push({ type: 'LOAN_CANCELLED', actorUserId, at }); break;
    default: throw new Error('UNKNOWN_LOAN_ACTION');
  }
  return next;
}

export function isLoanForServiceActive(loan) { return Boolean(loan && ACTIVE.has(loan.state)); }
export function isLoanForServiceTerminal(loan) { return Boolean(loan && TERMINAL.has(loan.state)); }


export function resolveLoanForServiceDispute(loan, { adminUserId, decision, reason, now = new Date() } = {}) {
  if (!loan || loan.state !== 'DISPUTED') throw new Error('DISPUTE_NOT_OPEN');
  if (!adminUserId) throw new Error('ADMIN_REQUIRED');
  if (!['RESUME_WORKFLOW', 'CLOSE_BEFORE_HANDOVER'].includes(decision)) throw new Error('INVALID_DISPUTE_DECISION');
  const note = typeof reason === 'string' ? reason.trim() : '';
  if (note.length < 5 || note.length > 500) throw new Error('INVALID_ADMIN_DECISION_REASON');
  const atMs = Date.parse(now);
  if (!Number.isFinite(atMs)) throw new Error('INVALID_LOAN_ACTION_DATE');
  if (decision === 'CLOSE_BEFORE_HANDOVER' && !['REQUESTED', 'ACCEPTED'].includes(loan.disputePreviousState)) throw new Error('ITEM_ALREADY_HANDED_OVER');
  const next = structuredClone(loan);
  next.state = decision === 'RESUME_WORKFLOW' ? loan.disputePreviousState : 'CANCELLED';
  next.disputeReason = null;
  next.disputePreviousState = null;
  next.events.push({ type: decision === 'RESUME_WORKFLOW' ? 'LOAN_DISPUTE_RESUMED' : 'LOAN_DISPUTE_CLOSED_BEFORE_HANDOVER', actorUserId: adminUserId, reason: note, at: new Date(atMs).toISOString() });
  return next;
}
