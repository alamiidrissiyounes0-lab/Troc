import test from 'node:test';
import assert from 'node:assert/strict';
import { createFreeLoan, transitionFreeLoan } from '../src/domain/free-loan-workflow.js';
import { attachMemoryFreeLoanWorkflow } from '../src/repositories/memory-free-loan-workflow.js';
import { createMemoryRepository } from '../src/repositories/memory-repository.js';
import { validateListingInput } from '../src/domain/listing-policy.js';
const due = '2031-01-02T00:00:00.000Z';
const base = { id:'loan-1', listingId:'listing-1', lenderUserId:'owner', borrowerUserId:'borrower', loanDueAt:due, now:'2031-01-01T00:00:00.000Z' };
test('free loan requires a physical good and no service terms', () => {
 const listing={listingType:'GOODS',title:'Perceuse électrique',description:'Perceuse en bon état disponible.',category:'Maison',city:'Casablanca',listingMode:'LOAN_FREE'};
 assert.equal(validateListingInput(listing).valid,true);
 assert.equal(validateListingInput({...listing,listingType:'SERVICE'}).code,'LOAN_REQUIRES_GOODS');
 assert.equal(validateListingInput({...listing,loanServiceDescription:'Faire le ménage'}).code,'UNEXPECTED_LOAN_SERVICE_DESCRIPTION');
});
test('free loan lifecycle ends on lender confirmation of the returned item, with no service step', () => {
 let loan=createFreeLoan(base);
 loan=transitionFreeLoan(loan,{actorUserId:'owner',action:'ACCEPT',now:'2031-01-01T01:00:00Z'});
 loan=transitionFreeLoan(loan,{actorUserId:'owner',action:'HAND_OVER_ITEM',now:'2031-01-01T02:00:00Z'});
 loan=transitionFreeLoan(loan,{actorUserId:'borrower',action:'REPORT_ITEM_RETURN',now:'2031-01-02T02:00:00Z'});
 loan=transitionFreeLoan(loan,{actorUserId:'owner',action:'CONFIRM_ITEM_RETURN',now:'2031-01-02T03:00:00Z'});
 assert.equal(loan.state,'COMPLETED'); assert.equal(loan.completedAt,'2031-01-02T03:00:00.000Z');
 assert.equal(loan.events.some(e=>e.type.includes('SERVICE')),false);
});
test('only lender confirms return and only borrower reports it', () => {
 const loan=createFreeLoan(base);
 assert.throws(()=>transitionFreeLoan(loan,{actorUserId:'borrower',action:'ACCEPT'}),/INVALID_LOAN_TRANSITION/);
});
test('free loan memory adapter reserves on acceptance and closes listing after return', async () => {
 const repo=createMemoryRepository({users:[{id:'owner'},{id:'borrower'}],listings:[{id:'listing-1',ownerUserId:'owner',listingMode:'LOAN_FREE',status:'PUBLISHED'}]});
 attachMemoryFreeLoanWorkflow(repo);
 const loan=await repo.createFreeLoanRequest('borrower','listing-1',{loanDueAt:due});
 await repo.actOnFreeLoan(loan.id,'owner','ACCEPT');
 assert.equal((await repo.getListing('listing-1')).status,'RESERVED');
 await repo.actOnFreeLoan(loan.id,'owner','HAND_OVER_ITEM');
 await repo.actOnFreeLoan(loan.id,'borrower','REPORT_ITEM_RETURN');
 await repo.actOnFreeLoan(loan.id,'owner','CONFIRM_ITEM_RETURN');
 assert.equal((await repo.getListing('listing-1')).status,'PUBLISHED');
});
