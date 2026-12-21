import test from 'node:test';
import assert from 'node:assert/strict';
import { EventEmitter } from 'node:events';
import { createHandler } from '../src/http/app.js';
import { createMemoryRepository } from '../src/repositories/memory-repository.js';
import { attachMemoryLoanWorkflow } from '../src/repositories/memory-loan-workflow.js';

function request(handler,{method='GET',url,token,body}={}) {
  const req=new EventEmitter(); req.method=method; req.url=url; req.headers={authorization:`Bearer ${token}`}; req.setEncoding=()=>{};
  const res={writeHead(status){this.status=status;},end(value){this.body=value;}};
  const pending=handler(req,res);
  if(method!=='GET') setImmediate(()=>{req.emit('data',Buffer.from(JSON.stringify(body)));req.emit('end');});
  return pending.then(()=>({status:res.status,body:res.body?JSON.parse(res.body):null}));
}
async function setup({handedOver=false}={}) {
  const repo=createMemoryRepository({users:[{id:'lender'},{id:'borrower'},{id:'admin'}],listings:[{id:'thing',ownerUserId:'lender',status:'PUBLISHED',listingMode:'LOAN_FOR_SERVICE',loanServiceDescription:'Aider à déménager une armoire'}]});
  attachMemoryLoanWorkflow(repo);
  const auth={authenticate:async t=>t==='admin'?{id:'admin',role:'ADMIN'}:t==='borrower'?{id:'borrower',role:'MEMBER'}:null};
  const handler=createHandler({repository:repo,authService:auth});
  const loan=await repo.createLoanRequest('borrower','thing',{serviceDescription:'Aider à déménager une armoire',loanDueAt:new Date(Date.now()+86400000).toISOString(),serviceDueAt:new Date(Date.now()+172800000).toISOString()});
  await repo.actOnLoan(loan.id,'lender','ACCEPT');
  if(handedOver) await repo.actOnLoan(loan.id,'lender','HAND_OVER_ITEM');
  await repo.actOnLoan(loan.id,'borrower','DISPUTE','Le service prévu nécessite une médiation.');
  return {repo,handler,loan};
}
const decisionUrl=id=>`/api/v1/admin/loan-for-service-disputes/${id}/decision`;

test('admin may resume a service-loan dispute and decision is journalled',async()=>{
 const x=await setup();
 const r=await request(x.handler,{method:'PATCH',url:decisionUrl(x.loan.id),token:'admin',body:{decision:'RESUME_WORKFLOW',reason:'Les deux participants ont été entendus.'}});
 assert.equal(r.status,200); assert.equal(r.body.loan.state,'ACCEPTED');
 assert.equal((await x.repo.listAdminLoanDecisions()).length,1);
 assert.equal((await x.repo.listAdminDisputedLoans()).length,0);
});

test('admin may close a disputed service loan only before handover',async()=>{
 const x=await setup();
 const r=await request(x.handler,{method:'PATCH',url:decisionUrl(x.loan.id),token:'admin',body:{decision:'CLOSE_BEFORE_HANDOVER',reason:'Aucun objet n’a encore été remis.'}});
 assert.equal(r.status,200); assert.equal(r.body.loan.state,'CANCELLED');
 assert.equal((await x.repo.getListing('thing')).status,'PUBLISHED');
 const y=await setup({handedOver:true});
 const blocked=await request(y.handler,{method:'PATCH',url:decisionUrl(y.loan.id),token:'admin',body:{decision:'CLOSE_BEFORE_HANDOVER',reason:'Tentative après remise physique.'}});
 assert.equal(blocked.status,409); assert.equal((await y.repo.getLoan(y.loan.id)).state,'DISPUTED');
});

test('service-loan dispute queue and resolution are admin-only',async()=>{
 const x=await setup();
 assert.equal((await request(x.handler,{url:'/api/v1/admin/loan-for-service-disputes',token:'borrower'})).status,403);
 assert.equal((await request(x.handler,{method:'PATCH',url:decisionUrl(x.loan.id),token:'borrower',body:{decision:'RESUME_WORKFLOW',reason:'Tentative membre non autorisée.'}})).status,403);
 assert.equal((await request(x.handler,{url:'/api/v1/admin/loan-for-service-disputes',token:'admin'})).body.disputes.length,1);
});
