import test from 'node:test';
import assert from 'node:assert/strict';
import { EventEmitter } from 'node:events';
import { createHandler } from '../src/http/app.js';
import { createMemoryRepository } from '../src/repositories/memory-repository.js';
import { attachMemoryFreeLoanWorkflow } from '../src/repositories/memory-free-loan-workflow.js';

function request(handler, { method='GET', url, token, body }={}) {
  const req=new EventEmitter(); req.method=method; req.url=url; req.headers={authorization:`Bearer ${token}`}; req.setEncoding=()=>{};
  const res={writeHead(status){this.status=status;},end(value){this.body=value;}};
  const pending=handler(req,res);
  if(method!=='GET') setImmediate(()=>{req.emit('data',Buffer.from(JSON.stringify(body)));req.emit('end');});
  return pending.then(()=>({status:res.status,body:res.body?JSON.parse(res.body):null}));
}
async function setup({handedOver=false}={}) {
  const repo=createMemoryRepository({users:[{id:'lender'},{id:'borrower'},{id:'admin'}],listings:[{id:'thing',ownerUserId:'lender',status:'PUBLISHED',listingMode:'LOAN_FREE'}]});
  attachMemoryFreeLoanWorkflow(repo);
  const auth={authenticate:async t=>t==='admin'?{id:'admin',role:'ADMIN'}:t==='borrower'?{id:'borrower',role:'MEMBER'}:null};
  const handler=createHandler({repository:repo,authService:auth});
  const loan=await repo.createFreeLoanRequest('borrower','thing',{loanDueAt:new Date(Date.now()+86400000).toISOString()});
  await repo.actOnFreeLoan(loan.id,'lender','ACCEPT');
  if(handedOver) await repo.actOnFreeLoan(loan.id,'lender','HAND_OVER_ITEM');
  await repo.actOnFreeLoan(loan.id,'borrower','DISPUTE','The item needs a review before the loan can continue.');
  return {repo,handler,loan};
}
const url=id=>`/api/v1/admin/free-loan-disputes/${id}/decision`;

test('administrator can resume a disputed free loan and the decision is auditable',async()=>{
 const x=await setup();
 const r=await request(x.handler,{method:'PATCH',url:url(x.loan.id),token:'admin',body:{decision:'RESUME_WORKFLOW',reason:'Both parties were heard and may continue.'}});
 assert.equal(r.status,200); assert.equal(r.body.loan.state,'ACCEPTED');
 assert.equal(r.body.loan.disputeReason,null);
 assert.equal(r.body.loan.events.at(-1).type,'FREE_LOAN_DISPUTE_RESUMED');
 assert.equal((await x.repo.listAdminDisputedFreeLoans()).length,0);
});

test('administrator may close only a dispute raised before physical handover',async()=>{
 const x=await setup();
 const r=await request(x.handler,{method:'PATCH',url:url(x.loan.id),token:'admin',body:{decision:'CLOSE_NOT_HANDED_OVER',reason:'No item has been physically handed over.'}});
 assert.equal(r.status,200); assert.equal(r.body.loan.state,'CANCELLED');
 assert.equal((await x.repo.getListing('thing')).status,'PUBLISHED');
 const y=await setup({handedOver:true});
 const blocked=await request(y.handler,{method:'PATCH',url:url(y.loan.id),token:'admin',body:{decision:'CLOSE_NOT_HANDED_OVER',reason:'Attempt to close after handover.'}});
 assert.equal(blocked.status,409); assert.equal((await y.repo.getFreeLoan(y.loan.id)).state,'DISPUTED');
});

test('resolution is admin-only, validates its reason and cannot be repeated',async()=>{
 const x=await setup();
 assert.equal((await request(x.handler,{method:'PATCH',url:url(x.loan.id),token:'borrower',body:{decision:'RESUME_WORKFLOW',reason:'A valid reason for this decision.'}})).status,403);
 assert.equal((await request(x.handler,{method:'PATCH',url:url(x.loan.id),token:'admin',body:{decision:'RESUME_WORKFLOW',reason:'no'}})).status,400);
 const good=await request(x.handler,{method:'PATCH',url:url(x.loan.id),token:'admin',body:{decision:'RESUME_WORKFLOW',reason:'Reviewed the statements from both members.'}});
 assert.equal(good.status,200);
 const twice=await request(x.handler,{method:'PATCH',url:url(x.loan.id),token:'admin',body:{decision:'RESUME_WORKFLOW',reason:'Trying to decide a second time.'}});
 assert.equal(twice.status,409);
});

test('administrator decision journal is paginated and inaccessible to members',async()=>{
 const x=await setup();
 const noAccess=await request(x.handler,{url:'/api/v1/admin/free-loan-decisions?limit=10',token:'borrower'});
 assert.equal(noAccess.status,403);
 const decision=await request(x.handler,{method:'PATCH',url:url(x.loan.id),token:'admin',body:{decision:'RESUME_WORKFLOW',reason:'Reviewed the statements from both members.'}});
 assert.equal(decision.status,200);
 const journal=await request(x.handler,{url:'/api/v1/admin/free-loan-decisions?limit=10&offset=0',token:'admin'});
 assert.equal(journal.status,200);
 assert.equal(journal.body.decisions.length,1);
 assert.equal(journal.body.decisions[0].loanId,x.loan.id);
 assert.equal(journal.body.decisions[0].adminUserId,'admin');
 assert.equal(journal.body.decisions[0].decision,'RESUME_WORKFLOW');
 assert.match(journal.body.decisions[0].reason,/Reviewed/);
 const audit=await request(x.handler,{url:'/api/v1/admin/audit-journal',token:'admin'});
 assert.equal(audit.status,200);
 assert.deepEqual(audit.body.coverage,['ACCOUNT','ROLE','PHOTO_MODERATION','COMMUNITY_REPORT','FREE_LOAN','DONATION','LOAN_FOR_SERVICE']);
 assert.equal((await request(x.handler,{url:'/api/v1/admin/audit-journal?category=DONATION',token:'admin'})).status,200);
 assert.equal((await request(x.handler,{url:'/api/v1/admin/audit-journal?category=LOAN_FOR_SERVICE',token:'admin'})).status,200);
});
