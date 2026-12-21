import test from 'node:test';
import assert from 'node:assert/strict';
import { EventEmitter } from 'node:events';
import { createHandler } from '../src/http/app.js';
import { createMemoryRepository } from '../src/repositories/memory-repository.js';
import { attachMemoryExchangeWorkflow } from '../src/repositories/memory-exchange-workflow.js';

function request(handler, {method='POST',url,token,body}={}) {
  const req=new EventEmitter(); req.method=method; req.url=url; req.headers={authorization:`Bearer ${token}`}; req.setEncoding=()=>{};
  const res={writeHead(status){this.status=status;},end(value){this.body=value;}};
  const pending=handler(req,res); setImmediate(()=>{req.emit('data',Buffer.from(JSON.stringify(body)));req.emit('end');});
  return pending.then(()=>({status:res.status,body:JSON.parse(res.body)}));
}
async function setup() {
  const repo=createMemoryRepository({users:[{id:'u1'},{id:'u2'},{id:'admin'}],listings:[{id:'l1',ownerUserId:'u1',status:'PUBLISHED'},{id:'l2',ownerUserId:'u2',status:'PUBLISHED'}]});
  attachMemoryExchangeWorkflow(repo);
  const auth={authenticate:async t=>t==='admin'?{id:'admin',role:'ADMIN'}:t==='u1'?{id:'u1',role:'MEMBER'}:null};
  const handler=createHandler({repository:repo,authService:auth});
  const exchange=await repo.createExchange('u1',{participantIds:['u1','u2'],listings:[{listingId:'l1',offeredByUserId:'u1'},{listingId:'l2',offeredByUserId:'u2'}]});
  await repo.consentExchange(exchange.id,'u2',true);
  await repo.openExchangeDispute(exchange.id,'u2','The exchanged item does not match the agreed description.');
  return {repo,handler,exchange};
}

test('only ADMIN can resolve a dispute and RESUME restores the prior state',async()=>{
  const x=await setup();
  assert.equal((await request(x.handler,{url:`/api/v1/admin/exchange-disputes/${x.exchange.id}/resolution`,token:'u1',body:{decision:'RESUME',reason:'Evidence reviewed carefully.'}})).status,403);
  const result=await request(x.handler,{url:`/api/v1/admin/exchange-disputes/${x.exchange.id}/resolution`,token:'admin',body:{decision:'RESUME',reason:'Evidence reviewed carefully.'}});
  assert.equal(result.status,200);
  assert.equal(result.body.exchange.state,'ACCEPTED');
  const saved=await x.repo.getWorkflowExchange(x.exchange.id);
  assert.equal(saved.state,'ACCEPTED');
  assert.equal(saved.events.at(-1).type,'EXCHANGE_DISPUTE_RESOLVED');
});

test('CANCEL resolution releases reserved listings and closes the dispute',async()=>{
  const x=await setup();
  const result=await request(x.handler,{url:`/api/v1/admin/exchange-disputes/${x.exchange.id}/resolution`,token:'admin',body:{decision:'CANCEL',reason:'The evidence supports cancellation.'}});
  assert.equal(result.status,200);
  assert.equal(result.body.exchange.state,'CANCELLED');
  assert.equal((await x.repo.getListing('l1')).status,'PUBLISHED');
  assert.equal((await x.repo.getListing('l2')).status,'PUBLISHED');
  assert.equal((await x.repo.listAdminDisputedExchanges()).length,0);
});

test('a dispute cannot be resolved twice and requires a reason',async()=>{
  const x=await setup();
  const bad=await request(x.handler,{url:`/api/v1/admin/exchange-disputes/${x.exchange.id}/resolution`,token:'admin',body:{decision:'RESUME',reason:'short'}});
  assert.equal(bad.status,400);
  const ok=await request(x.handler,{url:`/api/v1/admin/exchange-disputes/${x.exchange.id}/resolution`,token:'admin',body:{decision:'RESUME',reason:'Reviewed and documented.'}});
  assert.equal(ok.status,200);
  const twice=await request(x.handler,{url:`/api/v1/admin/exchange-disputes/${x.exchange.id}/resolution`,token:'admin',body:{decision:'CANCEL',reason:'Second decision attempt.'}});
  assert.equal(twice.status,409);
});

test('dispute resolution notifies every participant without exposing the admin reason',async()=>{
  const x=await setup();
  const result=await request(x.handler,{url:`/api/v1/admin/exchange-disputes/${x.exchange.id}/resolution`,token:'admin',body:{decision:'RESUME',reason:'Reviewed and documented confidentially.'}});
  assert.equal(result.status,200);
  const rows=x.repo.notificationOutboxStore.filter(row=>row.payload?.event==='EXCHANGE_DISPUTE_RESOLVED');
  assert.deepEqual(rows.map(row=>row.userId).sort(),['u1','u2']);
  assert.ok(rows.every(row=>row.payload.decision==='RESUME' && !('reason' in row.payload)));
});

test('CANCEL is blocked after any physical handover so an already transferred item is never republished',async()=>{
  const x=await setup();
  await x.repo.resolveExchangeDispute(x.exchange.id,'admin','RESUME','Initial review completed successfully.');
  await x.repo.startExchange(x.exchange.id,'u1');
  await x.repo.startExchange(x.exchange.id,'u2');
  const current=await x.repo.getWorkflowExchange(x.exchange.id);
  const first=current.transfers[0];
  await x.repo.handOverExchangeListing(x.exchange.id,first.listingId,first.offeredByUserId);
  await x.repo.openExchangeDispute(x.exchange.id,'u2','A physical transfer has begun and requires review.');
  await assert.rejects(()=>x.repo.resolveExchangeDispute(x.exchange.id,'admin','CANCEL','The exchange should be cancelled.'),/DISPUTE_CANCELLATION_REQUIRES_TRANSFER_RECONCILIATION/);
  assert.equal((await x.repo.getWorkflowExchange(x.exchange.id)).state,'DISPUTED');
  assert.equal((await x.repo.getListing(first.listingId)).status,'RESERVED');
});

test('PostgreSQL dispute cancellation checks transfer progress before releasing reservations',async()=>{
  const {readFile}=await import('node:fs/promises');
  const source=await readFile(new URL('../src/repositories/postgres-exchange-workflow.js',import.meta.url),'utf8');
  assert.match(source,/status <> 'PENDING'/);
  assert.match(source,/DISPUTE_CANCELLATION_REQUIRES_TRANSFER_RECONCILIATION/);
});
