import test from 'node:test';
import assert from 'node:assert/strict';
import { EventEmitter } from 'node:events';
import { createHandler } from '../src/http/app.js';
import { createMemoryRepository } from '../src/repositories/memory-repository.js';
import { attachMemoryFreeLoanWorkflow } from '../src/repositories/memory-free-loan-workflow.js';
function request(handler,{url,token}={}){const req=new EventEmitter();req.method='GET';req.url=url;req.headers={authorization:`Bearer ${token}`};req.setEncoding=()=>{};const res={writeHead(status){this.status=status},end(body){this.body=body}};const p=handler(req,res);setImmediate(()=>req.emit('end'));return p.then(()=>({status:res.status,body:res.body?JSON.parse(res.body):null}));}
test('unified admin audit journal is admin-only, filtered and bounded',async()=>{
 const repo=createMemoryRepository({users:[{id:'admin'},{id:'member'},{id:'owner'}],listings:[{id:'item',ownerUserId:'owner',status:'PUBLISHED',listingMode:'LOAN_FREE'}]});attachMemoryFreeLoanWorkflow(repo);
 const auth={authenticate:async t=>t==='admin'?{id:'admin',role:'ADMIN'}:{id:'member',role:'MEMBER'}};const handler=createHandler({repository:repo,authService:auth});
 const loan=await repo.createFreeLoanRequest('member','item',{loanDueAt:new Date(Date.now()+86400000).toISOString()});await repo.actOnFreeLoan(loan.id,'owner','ACCEPT');await repo.actOnFreeLoan(loan.id,'member','DISPUTE','The returned item has a damaged surface.');await repo.resolveAdminFreeLoanDispute(loan.id,'admin','RESUME_WORKFLOW','Reviewed the evidence and resumed the loan.');
 assert.equal((await request(handler,{url:'/api/v1/admin/audit-journal',token:'member'})).status,403);
 const result=await request(handler,{url:'/api/v1/admin/audit-journal?category=FREE_LOAN&adminUserId=admin&limit=5000',token:'admin'});
 assert.equal(result.status,200);assert.equal(result.body.events.length,1);assert.equal(result.body.events[0].targetId,loan.id);assert.deepEqual(result.body.coverage,['ACCOUNT','ROLE','PHOTO_MODERATION','COMMUNITY_REPORT','FREE_LOAN','DONATION','LOAN_FOR_SERVICE']);
 assert.equal((await request(handler,{url:'/api/v1/admin/audit-journal?category=ROOT',token:'admin'})).status,400);
});
