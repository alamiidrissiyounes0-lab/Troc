import test from 'node:test';
import assert from 'node:assert/strict';
import { EventEmitter } from 'node:events';
import { createHandler } from '../src/http/app.js';
import { createMemoryRepository } from '../src/repositories/memory-repository.js';
import { attachMemoryDonationWorkflow } from '../src/repositories/memory-donation-workflow.js';
import { attachMemoryLoanWorkflow } from '../src/repositories/memory-loan-workflow.js';
import { attachMemoryFreeLoanWorkflow } from '../src/repositories/memory-free-loan-workflow.js';
function request(handler,{method='GET',url,token,body}={}){const req=new EventEmitter();req.method=method;req.url=url;req.headers={authorization:`Bearer ${token}`};req.setEncoding=()=>{};const res={writeHead(status){this.status=status},end(value){this.body=value}};const pending=handler(req,res);if(method!=='GET')setImmediate(()=>{req.emit('data',Buffer.from(JSON.stringify(body)));req.emit('end')});return pending.then(()=>({status:res.status,body:JSON.parse(res.body)}))}
async function setupBase(){const repo=createMemoryRepository({users:[{id:'owner'},{id:'recipient'},{id:'admin'}],listings:[{id:'gift',ownerUserId:'owner',status:'PUBLISHED',listingMode:'DONATION'}]});attachMemoryDonationWorkflow(repo);const auth={authenticate:async t=>t==='admin'?{id:'admin',role:'ADMIN'}:t==='owner'?{id:'owner',role:'MEMBER'}:null};return{repo,handler:createHandler({repository:repo,authService:auth})}}
async function setup(){const repo=createMemoryRepository({users:[{id:'owner'},{id:'recipient'},{id:'admin'}],listings:[{id:'gift',ownerUserId:'owner',status:'PUBLISHED',listingMode:'DONATION'}]});attachMemoryDonationWorkflow(repo);const auth={authenticate:async t=>t==='admin'?{id:'admin',role:'ADMIN'}:t==='owner'?{id:'owner',role:'MEMBER'}:null};const handler=createHandler({repository:repo,authService:auth});const d=await repo.createDonationRequest('recipient','gift');await repo.actOnDonation(d.id,'owner','ACCEPT');await repo.actOnDonation(d.id,'recipient','DISPUTE','The item condition differs from the agreed description.');return{repo,handler,d}}
test('only admins can view and resolve donation disputes',async()=>{const x=await setup();assert.equal((await request(x.handler,{url:'/api/v1/admin/donation-disputes',token:'owner'})).status,403);const queue=await request(x.handler,{url:'/api/v1/admin/donation-disputes',token:'admin'});assert.equal(queue.status,200);assert.equal(queue.body.disputes.length,1);const resolved=await request(x.handler,{method:'POST',url:`/api/v1/admin/donation-disputes/${x.d.id}/resolution`,token:'admin',body:{decision:'RESUME',reason:'Reviewed both member statements.'}});assert.equal(resolved.status,200);assert.equal(resolved.body.donation.state,'ACCEPTED');assert.equal((await x.repo.listAdminDisputedDonations()).length,0)});
test('admin cancellation releases only a donation not yet handed over',async()=>{const x=await setup();const r=await request(x.handler,{method:'POST',url:`/api/v1/admin/donation-disputes/${x.d.id}/resolution`,token:'admin',body:{decision:'CANCEL',reason:'The donation should not proceed.'}});assert.equal(r.status,200);assert.equal(r.body.donation.state,'CANCELLED');assert.equal((await x.repo.getListing('gift')).status,'PUBLISHED')});
test('admin cannot cancel after physical handover and cannot resolve twice',async()=>{const x=await setup();const y=await setupBase();const yd=await y.repo.createDonationRequest('recipient','gift');await y.repo.actOnDonation(yd.id,'owner','ACCEPT');await y.repo.actOnDonation(yd.id,'owner','HAND_OVER');await y.repo.actOnDonation(yd.id,'recipient','DISPUTE','The item has an issue after handover.');y.d=yd;const blocked=await request(y.handler,{method:'POST',url:`/api/v1/admin/donation-disputes/${y.d.id}/resolution`,token:'admin',body:{decision:'CANCEL',reason:'Attempt to reverse the handover.'}});assert.equal(blocked.status,400);const ok=await request(x.handler,{method:'POST',url:`/api/v1/admin/donation-disputes/${x.d.id}/resolution`,token:'admin',body:{decision:'RESUME',reason:'Reviewed both member statements.'}});assert.equal(ok.status,200);const twice=await request(x.handler,{method:'POST',url:`/api/v1/admin/donation-disputes/${x.d.id}/resolution`,token:'admin',body:{decision:'CANCEL',reason:'Second attempt to resolve.'}});assert.equal(twice.status,409)});
test('resolution notifies both members without exposing admin reasoning',async()=>{const x=await setup();await request(x.handler,{method:'POST',url:`/api/v1/admin/donation-disputes/${x.d.id}/resolution`,token:'admin',body:{decision:'RESUME',reason:'Reviewed both member statements.'}});const rows=x.repo.notificationOutboxStore.filter(r=>r.payload?.event==='DONATION_DISPUTE_RESOLVED');assert.deepEqual(rows.map(r=>r.userId).sort(),['owner','recipient']);assert.ok(rows.every(r=>!('reason'in r.payload)))});

test('non-admin cannot resolve a donation dispute even with a valid decision payload',async()=>{const x=await setup();const denied=await request(x.handler,{method:'POST',url:`/api/v1/admin/donation-disputes/${x.d.id}/resolution`,token:'owner',body:{decision:'RESUME',reason:'Reviewed both member statements.'}});assert.equal(denied.status,403);assert.equal((await x.repo.listAdminDisputedDonations()).length,1)});

test('admin can resume or cancel a dispute raised before the donation is accepted',async()=>{
 const x=await setupBase();
 const d=await x.repo.createDonationRequest('recipient','gift');
 await x.repo.actOnDonation(d.id,'recipient','DISPUTE','The listing details need clarification.');
 const resumed=await request(x.handler,{method:'POST',url:`/api/v1/admin/donation-disputes/${d.id}/resolution`,token:'admin',body:{decision:'RESUME',reason:'The request can continue after review.'}});
 assert.equal(resumed.status,200); assert.equal(resumed.body.donation.state,'REQUESTED');
 const d2=await x.repo.createDonationRequest('recipient','gift');
 await x.repo.actOnDonation(d2.id,'recipient','DISPUTE','The listing details need clarification.');
 const cancelled=await request(x.handler,{method:'POST',url:`/api/v1/admin/donation-disputes/${d2.id}/resolution`,token:'admin',body:{decision:'CANCEL',reason:'The request should be closed after review.'}});
 assert.equal(cancelled.status,200); assert.equal(cancelled.body.donation.state,'CANCELLED');
 assert.equal((await x.repo.getListing('gift')).status,'PUBLISHED');
});


test('memory admin journal aggregates donation, free-loan and service-loan decisions', async () => {
 const repo=createMemoryRepository({users:[{id:'owner'},{id:'recipient'},{id:'borrower'},{id:'admin'}],listings:[
  {id:'gift',ownerUserId:'owner',status:'PUBLISHED',listingMode:'DONATION'},
  {id:'service',ownerUserId:'owner',status:'PUBLISHED',listingMode:'LOAN_FOR_SERVICE',loanServiceDescription:'Aider à déplacer un meuble'},
  {id:'free',ownerUserId:'owner',status:'PUBLISHED',listingMode:'LOAN_FREE'}
 ]});
 attachMemoryLoanWorkflow(repo);
 attachMemoryFreeLoanWorkflow(repo);
 attachMemoryDonationWorkflow(repo);
 const donation=await repo.createDonationRequest('recipient','gift');
 await repo.actOnDonation(donation.id,'recipient','DISPUTE','The donation request needs administrative review.');
 await repo.resolveDonationDispute(donation.id,'admin','RESUME','Reviewed the pending donation request.');
 const due=new Date(Date.now()+86400000).toISOString();
 const service=await repo.createLoanRequest('borrower','service',{serviceDescription:'Aider à déplacer un meuble',loanDueAt:due,serviceDueAt:new Date(Date.now()+172800000).toISOString()});
 await repo.actOnLoan(service.id,'owner','ACCEPT');
 await repo.actOnLoan(service.id,'borrower','DISPUTE','The agreed service requires administrative review.');
 await repo.resolveAdminLoanDispute(service.id,'admin','RESUME_WORKFLOW','Reviewed the service-loan dispute.');
 const free=await repo.createFreeLoanRequest('borrower','free',{loanDueAt:due});
 await repo.actOnFreeLoan(free.id,'owner','ACCEPT');
 await repo.actOnFreeLoan(free.id,'borrower','DISPUTE','The free loan requires administrative review.');
 await repo.resolveAdminFreeLoanDispute(free.id,'admin','RESUME_WORKFLOW','Reviewed the free-loan dispute.');
 const journal=await repo.listAdminAuditJournal({limit:20});
 assert.deepEqual(new Set(journal.map(row=>row.category)),new Set(['DONATION','LOAN_FOR_SERVICE','FREE_LOAN']));
 assert.equal(journal.length,3);
});
