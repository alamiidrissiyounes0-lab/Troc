const ACTIVE = new Set(['REQUESTED','ACCEPTED','ITEM_HANDED_OVER','ITEM_RETURNED_PENDING_CONFIRMATION','DISPUTED']);
const TERMINAL = new Set(['COMPLETED','CANCELLED']);

export function createFreeLoan({ id, listingId, lenderUserId, borrowerUserId, loanDueAt, now = new Date() }) {
  if (!id || !listingId || !lenderUserId || !borrowerUserId || lenderUserId === borrowerUserId) throw new Error('INVALID_LOAN_PARTICIPANTS');
  const nowMs = Date.parse(now); const dueMs = Date.parse(loanDueAt);
  if (!Number.isFinite(nowMs) || !Number.isFinite(dueMs) || dueMs <= nowMs) throw new Error('INVALID_LOAN_DUE_DATE');
  const at = new Date(nowMs).toISOString();
  return { id, listingId, lenderUserId, borrowerUserId, loanDueAt: new Date(dueMs).toISOString(), state: 'REQUESTED', itemHandedOverAt: null, itemReturnReportedAt: null, itemReturnedAt: null, completedAt: null, disputeReason: null, disputePreviousState: null, events: [{ type: 'FREE_LOAN_REQUESTED', actorUserId: borrowerUserId, at }] };
}

export function transitionFreeLoan(loan, { actorUserId, action, reason, now = new Date() } = {}) {
  if (!loan || !ACTIVE.has(loan.state)) throw new Error('LOAN_NOT_ACTIVE');
  if (![loan.lenderUserId, loan.borrowerUserId].includes(actorUserId)) throw new Error('FORBIDDEN');
  const nowMs = Date.parse(now); if (!Number.isFinite(nowMs)) throw new Error('INVALID_LOAN_ACTION_DATE');
  const next = structuredClone(loan); const at = new Date(nowMs).toISOString();
  const lender = actorUserId === loan.lenderUserId;
  const move = (state, role, target, event) => {
    if (loan.state !== state || (role === 'LENDER' && !lender) || (role === 'BORROWER' && lender)) throw new Error('INVALID_LOAN_TRANSITION');
    next.state = target; next.events.push({ type: event, actorUserId, at });
  };
  switch (action) {
    case 'ACCEPT': move('REQUESTED','LENDER','ACCEPTED','FREE_LOAN_ACCEPTED'); break;
    case 'REJECT': move('REQUESTED','LENDER','CANCELLED','FREE_LOAN_REJECTED'); break;
    case 'HAND_OVER_ITEM': move('ACCEPTED','LENDER','ITEM_HANDED_OVER','FREE_LOAN_ITEM_HANDED_OVER'); next.itemHandedOverAt = at; break;
    case 'REPORT_ITEM_RETURN': move('ITEM_HANDED_OVER','BORROWER','ITEM_RETURNED_PENDING_CONFIRMATION','FREE_LOAN_ITEM_RETURN_REPORTED'); next.itemReturnReportedAt = at; break;
    case 'CONFIRM_ITEM_RETURN': move('ITEM_RETURNED_PENDING_CONFIRMATION','LENDER','COMPLETED','FREE_LOAN_ITEM_RETURN_CONFIRMED'); next.itemReturnedAt = at; next.completedAt = at; break;
    case 'DISPUTE':
      if (loan.state === 'DISPUTED') throw new Error('LOAN_DISPUTE_ALREADY_OPEN');
      if (typeof reason !== 'string' || reason.trim().length < 10 || reason.trim().length > 1000) throw new Error('INVALID_DISPUTE_REASON');
      next.disputePreviousState = loan.state; next.state = 'DISPUTED'; next.disputeReason = reason.trim(); next.events.push({ type:'FREE_LOAN_DISPUTED', actorUserId, at }); break;
    case 'CANCEL':
      if (!lender || !['REQUESTED','ACCEPTED'].includes(loan.state)) throw new Error('INVALID_LOAN_TRANSITION');
      next.state = 'CANCELLED'; next.events.push({ type:'FREE_LOAN_CANCELLED', actorUserId, at }); break;
    default: throw new Error('UNKNOWN_LOAN_ACTION');
  }
  return next;
}
export const isFreeLoanActive = loan => Boolean(loan && ACTIVE.has(loan.state));
export const isFreeLoanTerminal = loan => Boolean(loan && TERMINAL.has(loan.state));


export function resolveFreeLoanDispute(loan, { adminUserId, decision, reason, now = new Date() } = {}) {
  if (!loan || loan.state !== 'DISPUTED') throw new Error('DISPUTE_NOT_OPEN');
  if (!adminUserId) throw new Error('ADMIN_REQUIRED');
  if (!['RESUME_WORKFLOW', 'CLOSE_NOT_HANDED_OVER'].includes(decision)) throw new Error('INVALID_DISPUTE_DECISION');
  const note = typeof reason === 'string' ? reason.trim() : '';
  if (note.length < 5 || note.length > 500) throw new Error('INVALID_ADMIN_DECISION_REASON');
  const atMs = Date.parse(now); if (!Number.isFinite(atMs)) throw new Error('INVALID_LOAN_ACTION_DATE');
  if (decision === 'CLOSE_NOT_HANDED_OVER' && !['REQUESTED', 'ACCEPTED'].includes(loan.disputePreviousState)) throw new Error('ITEM_ALREADY_HANDED_OVER');
  const next = structuredClone(loan);
  next.state = decision === 'RESUME_WORKFLOW' ? loan.disputePreviousState : 'CANCELLED';
  next.disputeReason = null; next.disputePreviousState = null;
  next.events.push({ type: decision === 'RESUME_WORKFLOW' ? 'FREE_LOAN_DISPUTE_RESUMED' : 'FREE_LOAN_DISPUTE_CLOSED_NOT_HANDED_OVER', actorUserId: adminUserId, reason: note, at: new Date(atMs).toISOString() });
  return next;
}
