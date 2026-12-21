import { randomUUID } from 'node:crypto';
import { createFreeLoan, transitionFreeLoan, resolveFreeLoanDispute } from '../domain/free-loan-workflow.js';

export function attachMemoryFreeLoanWorkflow(repository) {
  const loans = new Map();
  const adminDecisions = repository.adminAuditDecisions ??= [];
  repository.listAdminAuditJournal = async ({ limit = 30, offset = 0, category = null, adminUserId = null, action = null, from = null, to = null } = {}) => {
    const safeLimit = Math.max(1, Math.min(100, Number.parseInt(limit, 10) || 30));
    const safeOffset = Math.max(0, Number.parseInt(offset, 10) || 0);
    const rows = adminDecisions.map((item, index) => ({ category:item.category ?? 'FREE_LOAN', eventId:item.eventId ?? String(index + 1), targetId:item.targetId ?? item.loanId, adminUserId:item.adminUserId, action:item.action ?? item.decision, reason:item.reason, createdAt:item.createdAt }));
    return structuredClone(rows.filter(item => (!category || item.category === category) && (!adminUserId || item.adminUserId === adminUserId) && (!action || item.action === action) && (!from || item.createdAt >= from) && (!to || item.createdAt <= to)).sort((a,b) => b.createdAt.localeCompare(a.createdAt)).slice(safeOffset,safeOffset+safeLimit));
  };
  repository.listAdminFreeLoanDecisions = async ({ limit = 30, offset = 0, adminUserId = null, decision = null, from = null, to = null } = {}) => {
    const safeLimit = Math.max(1, Math.min(100, Number.parseInt(limit, 10) || 30));
    const safeOffset = Math.max(0, Number.parseInt(offset, 10) || 0);
    const filtered = adminDecisions.filter(item => item.category === 'FREE_LOAN' && (!adminUserId || item.adminUserId === adminUserId) && (!decision || item.decision === decision) && (!from || item.createdAt >= from) && (!to || item.createdAt <= to));
    return structuredClone(filtered.sort((a,b) => b.createdAt.localeCompare(a.createdAt)).slice(safeOffset, safeOffset + safeLimit));
  };
  repository.createFreeLoanRequest = async (borrowerUserId, listingId, input = {}) => {
    const listing = await repository.getListing(listingId);
    if (!listing || listing.status !== 'PUBLISHED' || listing.listingMode !== 'LOAN_FREE') throw new Error('FREE_LOAN_LISTING_UNAVAILABLE');
    if (listing.ownerUserId === borrowerUserId) throw new Error('INVALID_LOAN_PARTICIPANTS');
    const loan = createFreeLoan({ id: randomUUID(), listingId, lenderUserId: listing.ownerUserId, borrowerUserId, loanDueAt: input.loanDueAt });
    loans.set(loan.id, loan); return structuredClone(loan);
  };
  repository.getFreeLoan = async id => { const loan = loans.get(id); return loan ? structuredClone(loan) : null; };
  repository.listAdminDisputedFreeLoans = async ({ limit = 30, offset = 0 } = {}) => {
    const safeLimit = Math.max(1, Math.min(100, Number.parseInt(limit, 10) || 30));
    const safeOffset = Math.max(0, Number.parseInt(offset, 10) || 0);
    return [...loans.values()].filter(loan => loan.state === 'DISPUTED')
      .sort((a, b) => Date.parse(b.events.at(-1)?.at ?? 0) - Date.parse(a.events.at(-1)?.at ?? 0))
      .slice(safeOffset, safeOffset + safeLimit)
      .map(loan => ({ id: loan.id, listingId: loan.listingId, lenderUserId: loan.lenderUserId, borrowerUserId: loan.borrowerUserId, state: loan.state, reason: loan.disputeReason, previousState: loan.disputePreviousState, openedByUserId: loan.events.at(-1)?.actorUserId ?? null, openedAt: loan.events.at(-1)?.at ?? null, events: loan.events.map(event => ({ type:event.type, actorUserId:event.actorUserId, at:event.at })) }));
  };
  repository.resolveAdminFreeLoanDispute = async (id, adminUserId, decision, reason) => {
    const current = loans.get(id); if (!current) throw new Error('LOAN_NOT_FOUND');
    const updated = resolveFreeLoanDispute(current, { adminUserId, decision, reason });
    if (decision === 'CLOSE_NOT_HANDED_OVER' && current.disputePreviousState === 'ACCEPTED') {
      if (!repository.releaseFreeLoanListing?.(current.listingId, current.lenderUserId)) throw new Error('FREE_LOAN_LISTING_NOT_RELEASABLE');
    }
    loans.set(id, updated);
    adminDecisions.push({ category:'FREE_LOAN', eventId:id, targetId:id, loanId:id, adminUserId, decision, reason:reason.trim(), previousState:current.disputePreviousState, resultingState:updated.state, createdAt:updated.events.at(-1).at });
    return structuredClone(updated);
  };
  repository.listMyFreeLoans = async userId => [...loans.values()].filter(x => x.lenderUserId === userId || x.borrowerUserId === userId).sort((a,b) => b.events[0].at.localeCompare(a.events[0].at)).map(x => structuredClone(x));
  repository.actOnFreeLoan = async (id, actorUserId, action, reason) => {
    const current = loans.get(id); if (!current) throw new Error('LOAN_NOT_FOUND');
    const updated = transitionFreeLoan(current, { actorUserId, action, reason });
    if (action === 'ACCEPT' && !repository.claimFreeLoanListing?.(current.listingId, current.lenderUserId)) throw new Error('FREE_LOAN_LISTING_UNAVAILABLE');
    if (action === 'CANCEL' && current.state === 'ACCEPTED') repository.releaseFreeLoanListing?.(current.listingId, current.lenderUserId);
    if (action === 'CONFIRM_ITEM_RETURN' && !repository.completeFreeLoanListing?.(current.listingId, current.lenderUserId)) throw new Error('FREE_LOAN_LISTING_NOT_RELEASABLE');
    loans.set(id, updated); return structuredClone(updated);
  };
  return repository;
}
