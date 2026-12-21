import { createLoanForService, transitionLoanForService } from '../domain/loan-for-service-workflow.js';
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
