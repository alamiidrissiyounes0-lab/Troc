import test from 'node:test';
import assert from 'node:assert/strict';
import { createLoanForService, transitionLoanForService, isLoanForServiceActive, isLoanForServiceTerminal } from '../src/domain/loan-for-service-workflow.js';

const base = () => createLoanForService({ id:'loan_1', listingId:'lst_1', lenderUserId:'owner_1', borrowerUserId:'borrower_1', serviceDescription:'Aider à déménager une armoire', loanDueAt:'2030-01-03T12:00:00.000Z', serviceDueAt:'2030-01-05T12:00:00.000Z', now:'2030-01-01T12:00:00.000Z' });
const act = (loan, action, actorUserId, extra={}) => transitionLoanForService(loan,{action,actorUserId,now:'2030-01-02T12:00:00.000Z',...extra});

test('loan requires distinct participants, service and future due dates', () => {
  assert.throws(() => createLoanForService({id:'x',listingId:'l',lenderUserId:'a',borrowerUserId:'a',serviceDescription:'Un service précis',loanDueAt:'2030-01-03',serviceDueAt:'2030-01-04',now:'2030-01-01'}), /INVALID_LOAN_PARTICIPANTS/);
  assert.throws(() => createLoanForService({id:'x',listingId:'l',lenderUserId:'a',borrowerUserId:'b',serviceDescription:'court',loanDueAt:'2030-01-03',serviceDueAt:'2030-01-04',now:'2030-01-01'}), /INVALID_LOAN_SERVICE_DESCRIPTION/);
  assert.throws(() => createLoanForService({id:'x',listingId:'l',lenderUserId:'a',borrowerUserId:'b',serviceDescription:'Un service suffisamment précis',loanDueAt:'2029-01-01',serviceDueAt:'2030-01-04',now:'2030-01-01'}), /INVALID_LOAN_DUE_DATES/);
});

test('only lender accepts and hands over the item', () => {
  const loan=base();
  assert.throws(()=>act(loan,'ACCEPT','borrower_1'),/INVALID_LOAN_TRANSITION/);
  const accepted=act(loan,'ACCEPT','owner_1');
  assert.equal(accepted.state,'ACCEPTED');
  assert.equal(act(accepted,'HAND_OVER_ITEM','owner_1').state,'ITEM_HANDED_OVER');
});

test('return requires borrower report then lender confirmation', () => {
  const handed=act(act(base(),'ACCEPT','owner_1'),'HAND_OVER_ITEM','owner_1');
  assert.throws(()=>act(handed,'CONFIRM_ITEM_RETURN','owner_1'),/INVALID_LOAN_TRANSITION/);
  const reported=act(handed,'REPORT_ITEM_RETURN','borrower_1');
  assert.equal(reported.state,'ITEM_RETURNED_PENDING_CONFIRMATION');
  const returned=act(reported,'CONFIRM_ITEM_RETURN','owner_1');
  assert.equal(returned.state,'ITEM_RETURNED');
  assert.ok(returned.itemReturnedAt);
});

test('service is reported by borrower and confirmed by lender before completion', () => {
  let loan=act(base(),'ACCEPT','owner_1'); loan=act(loan,'HAND_OVER_ITEM','owner_1'); loan=act(loan,'REPORT_ITEM_RETURN','borrower_1'); loan=act(loan,'CONFIRM_ITEM_RETURN','owner_1');
  assert.throws(()=>act(loan,'CONFIRM_SERVICE_DONE','owner_1'),/INVALID_LOAN_TRANSITION/);
  const reported=act(loan,'REPORT_SERVICE_DONE','borrower_1');
  assert.equal(reported.state,'SERVICE_REPORTED');
  const done=act(reported,'CONFIRM_SERVICE_DONE','owner_1');
  assert.equal(done.state,'COMPLETED'); assert.ok(isLoanForServiceTerminal(done)); assert.ok(done.completedAt);
});

test('either party can dispute with a reason and terminal loans cannot change', () => {
  const loan=base();
  assert.throws(()=>act(loan,'DISPUTE','owner_1',{reason:'bad'}),/INVALID_DISPUTE_REASON/);
  const disputed=act(loan,'DISPUTE','borrower_1',{reason:'Le propriétaire refuse la remise convenue'});
  assert.equal(disputed.state,'DISPUTED'); assert.ok(isLoanForServiceActive(disputed));
  const cancelled=act(loan,'CANCEL','owner_1');
  assert.ok(isLoanForServiceTerminal(cancelled));
  assert.throws(()=>act(cancelled,'ACCEPT','owner_1'),/LOAN_NOT_ACTIVE/);
});

test('unrelated users cannot act on a loan', () => assert.throws(()=>act(base(),'ACCEPT','intruder'),/FORBIDDEN/));


test('loan dispute records the exact prior state and cannot be reopened repeatedly', () => {
  const accepted=act(base(),'ACCEPT','owner_1');
  const disputed=act(accepted,'DISPUTE','borrower_1',{reason:'Le service convenu pose problème'});
  assert.equal(disputed.state,'DISPUTED');
  assert.equal(disputed.disputePreviousState,'ACCEPTED');
  assert.throws(()=>act(disputed,'DISPUTE','owner_1',{reason:'Deuxième signalement du même litige'}),/LOAN_DISPUTE_ALREADY_OPEN/);
});


test('lender can explicitly reject a pending loan request; borrower cannot', () => {
  const loan = base();
  assert.throws(() => act(loan, 'REJECT', 'borrower_1'), /INVALID_LOAN_TRANSITION/);
  const rejected = act(loan, 'REJECT', 'owner_1');
  assert.equal(rejected.state, 'CANCELLED');
  assert.equal(rejected.events.at(-1).type, 'LOAN_REJECTED');
  assert.ok(isLoanForServiceTerminal(rejected));
  assert.throws(() => act(rejected, 'ACCEPT', 'owner_1'), /LOAN_NOT_ACTIVE/);
});

test('loan creation rejects an invalid clock instead of leaking a RangeError', () => {
  assert.throws(() => createLoanForService({id:'x',listingId:'l',lenderUserId:'a',borrowerUserId:'b',serviceDescription:'Un service suffisamment précis',loanDueAt:'2030-01-03T12:00:00.000Z',serviceDueAt:'2030-01-04T12:00:00.000Z',now:'not-a-date'}), /INVALID_LOAN_DUE_DATES/);
});

test('loan actions reject an invalid event timestamp with a domain error', () => {
  assert.throws(() => transitionLoanForService(base(), {actorUserId:'owner_1',action:'ACCEPT',now:'not-a-date'}), /INVALID_LOAN_ACTION_DATE/);
});

import { resolveLoanForServiceDispute } from '../src/domain/loan-for-service-workflow.js';
test('administrator may resume a service-loan dispute and close only before physical handover', () => {
  const accepted=act(base(),'ACCEPT','owner_1');
  const disputed=act(accepted,'DISPUTE','borrower_1',{reason:'Le service convenu pose problème'});
  const resumed=resolveLoanForServiceDispute(disputed,{adminUserId:'admin',decision:'RESUME_WORKFLOW',reason:'Les deux participants ont été entendus.',now:'2030-01-02T13:00:00.000Z'});
  assert.equal(resumed.state,'ACCEPTED'); assert.equal(resumed.disputeReason,null);
  const closed=resolveLoanForServiceDispute(disputed,{adminUserId:'admin',decision:'CLOSE_BEFORE_HANDOVER',reason:'Aucun objet n’a encore été remis.',now:'2030-01-02T13:00:00.000Z'});
  assert.equal(closed.state,'CANCELLED');
  const handed=act(accepted,'HAND_OVER_ITEM','owner_1');
  const afterHandover=act(handed,'DISPUTE','borrower_1',{reason:'Le retour de l’objet pose problème'});
  assert.throws(()=>resolveLoanForServiceDispute(afterHandover,{adminUserId:'admin',decision:'CLOSE_BEFORE_HANDOVER',reason:'Tentative de clôture après remise.'}),/ITEM_ALREADY_HANDED_OVER/);
});
