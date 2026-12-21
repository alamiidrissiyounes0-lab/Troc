import test from 'node:test';
import assert from 'node:assert/strict';
import { createMemoryRepository } from '../src/repositories/memory-repository.js';
import { attachMemoryLoanWorkflow } from '../src/repositories/memory-loan-workflow.js';

const listing = { id:'lst_loan', ownerUserId:'lender', listingType:'GOODS', listingMode:'LOAN_FOR_SERVICE', loanServiceDescription:'Aider à déménager une armoire', title:'Diable de déménagement', description:'Matériel en bon état', category:'Maison', city:'Casablanca', status:'PUBLISHED', createdAt:'2030-01-01T00:00:00.000Z' };
const setup = () => attachMemoryLoanWorkflow(createMemoryRepository({ listings:[structuredClone(listing)] }));
const request = repo => repo.createLoanRequest('borrower','lst_loan',{serviceDescription:listing.loanServiceDescription,loanDueAt:'2030-01-03T12:00:00.000Z',serviceDueAt:'2030-01-05T12:00:00.000Z'});

test('loan request is tied to a published loan listing and its advertised service', async () => {
  const repo=setup();
  await assert.rejects(()=>repo.createLoanRequest('borrower','missing',{}),/LOAN_LISTING_UNAVAILABLE/);
  await assert.rejects(()=>repo.createLoanRequest('lender','lst_loan',{}),/INVALID_LOAN_PARTICIPANTS/);
  await assert.rejects(()=>repo.createLoanRequest('borrower','lst_loan',{serviceDescription:'Autre service'}),/LOAN_SERVICE_MUST_MATCH_LISTING/);
  const loan=await request(repo); assert.equal(loan.state,'REQUESTED');
});

test('only lender acceptance reserves listing; cancellation releases it', async () => {
  const repo=setup(); const loan=await request(repo);
  await assert.rejects(()=>repo.actOnLoan(loan.id,'borrower','ACCEPT'),/INVALID_LOAN_TRANSITION/);
  const accepted=await repo.actOnLoan(loan.id,'lender','ACCEPT'); assert.equal(accepted.state,'ACCEPTED');
  assert.equal((await repo.getListing('lst_loan')).status,'RESERVED');
  await repo.actOnLoan(loan.id,'lender','CANCEL');
  assert.equal((await repo.getListing('lst_loan')).status,'PUBLISHED');
});

test('accepted loan proceeds through handover, confirmed return and confirmed service', async () => {
  const repo=setup(); const loan=await request(repo);
  await repo.actOnLoan(loan.id,'lender','ACCEPT');
  await repo.actOnLoan(loan.id,'lender','HAND_OVER_ITEM');
  await repo.actOnLoan(loan.id,'borrower','REPORT_ITEM_RETURN');
  await repo.actOnLoan(loan.id,'lender','CONFIRM_ITEM_RETURN');
  await repo.actOnLoan(loan.id,'borrower','REPORT_SERVICE_DONE');
  const done=await repo.actOnLoan(loan.id,'lender','CONFIRM_SERVICE_DONE');
  assert.equal(done.state,'COMPLETED');
  assert.equal((await repo.listMyLoans('borrower')).length,1);
});

test('a listing can be accepted for only one loan request', async () => {
  const repo=setup();
  const first=await request(repo);
  const second=await repo.createLoanRequest('borrower_2','lst_loan',{serviceDescription:listing.loanServiceDescription,loanDueAt:'2030-01-03T12:00:00.000Z',serviceDueAt:'2030-01-05T12:00:00.000Z'});
  await repo.actOnLoan(first.id,'lender','ACCEPT');
  await assert.rejects(()=>repo.actOnLoan(second.id,'lender','ACCEPT'),/LOAN_LISTING_UNAVAILABLE/);
  assert.equal((await repo.getLoan(second.id)).state,'REQUESTED');
});
