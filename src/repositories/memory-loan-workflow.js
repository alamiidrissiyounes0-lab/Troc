import { createLoanForService, transitionLoanForService, resolveLoanForServiceDispute } from '../domain/loan-for-service-workflow.js';
import { randomUUID } from 'node:crypto';

export function attachMemoryLoanWorkflow(repository) {
  const loans = new Map();
  repository.createLoanRequest = async (borrowerUserId, listingId, input = {}) => {
    const listing = await repository.getListing(listingId);
    if (!listing || listing.status !== 'PUBLISHED' || listing.listingMode !== 'LOAN_FOR_SERVICE') throw new Error('LOAN_LISTING_UNAVAILABLE');
    if (listing.ownerUserId === borrowerUserId) throw new Error('INVALID_LOAN_PARTICIPANTS');
    if (input.serviceDescription?.trim() !== listing.loanServiceDescription?.trim()) throw new Error('LOAN_SERVICE_MUST_MATCH_LISTING');
    const loan = createLoanForService({ id: randomUUID(), listingId, lenderUserId: listing.ownerUserId, borrowerUserId, serviceDescription: listing.loanServiceDescription, loanDueAt: input.loanDueAt, serviceDueAt: input.serviceDueAt });
    loans.set(loan.id, loan);
    return structuredClone(loan);
  };
  const adminDecisions = repository.adminAuditDecisions ??= [];
  repository.listAdminDisputedLoans = async ({ limit = 30, offset = 0 } = {}) => {
    const safeLimit = Math.max(1, Math.min(100, Number.parseInt(limit, 10) || 30));
    const safeOffset = Math.max(0, Number.parseInt(offset, 10) || 0);
    return [...loans.values()].filter(loan => loan.state === 'DISPUTED')
      .sort((a,b) => Date.parse(b.events.at(-1)?.at ?? 0) - Date.parse(a.events.at(-1)?.at ?? 0))
      .slice(safeOffset,safeOffset+safeLimit)
      .map(loan => ({ id:loan.id, listingId:loan.listingId, lenderUserId:loan.lenderUserId, borrowerUserId:loan.borrowerUserId, state:loan.state, reason:loan.disputeReason, previousState:loan.disputePreviousState, openedByUserId:loan.events.at(-1)?.actorUserId ?? null, openedAt:loan.events.at(-1)?.at ?? null, events:loan.events.map(event=>({...event})) }));
  };
  repository.resolveAdminLoanDispute = async (id, adminUserId, decision, reason) => {
    const current=loans.get(id); if(!current) throw new Error('LOAN_NOT_FOUND');
    const updated=resolveLoanForServiceDispute(current,{adminUserId,decision,reason});
    if(decision==='CLOSE_BEFORE_HANDOVER' && current.disputePreviousState==='ACCEPTED' && !repository.releaseLoanListing?.(current.listingId,current.lenderUserId)) throw new Error('LOAN_LISTING_NOT_RELEASABLE');
    loans.set(id,updated);
    adminDecisions.push({category:'LOAN_FOR_SERVICE',eventId:id,targetId:id,loanId:id,adminUserId,decision,reason:reason.trim(),previousState:current.disputePreviousState,resultingState:updated.state,createdAt:updated.events.at(-1).at});
    return structuredClone(updated);
  };
  repository.listAdminLoanDecisions = async ({limit=30,offset=0}={}) => {
    const safeLimit=Math.max(1,Math.min(100,Number.parseInt(limit,10)||30));
    const safeOffset=Math.max(0,Number.parseInt(offset,10)||0);
    return structuredClone(adminDecisions.filter(item=>item.category==='LOAN_FOR_SERVICE').slice().sort((a,b)=>b.createdAt.localeCompare(a.createdAt)).slice(safeOffset,safeOffset+safeLimit));
  };
  repository.getLoan = async id => { const loan = loans.get(id); return loan ? structuredClone(loan) : null; };
  repository.listMyLoans = async userId => [...loans.values()].filter(x => x.lenderUserId === userId || x.borrowerUserId === userId).sort((a,b) => b.events[0].at.localeCompare(a.events[0].at)).map(x => structuredClone(x));
  repository.actOnLoan = async (id, actorUserId, action, reason) => {
    const current = loans.get(id); if (!current) throw new Error('LOAN_NOT_FOUND');
    const updated = transitionLoanForService(current, { actorUserId, action, reason });
    if (action === 'ACCEPT' && !repository.claimLoanListing?.(current.listingId, current.lenderUserId)) throw new Error('LOAN_LISTING_UNAVAILABLE');
    if (action === 'CANCEL' && current.state === 'ACCEPTED') repository.releaseLoanListing?.(current.listingId, current.lenderUserId);
    loans.set(id, updated);
    return structuredClone(updated);
  };
  return repository;
}
