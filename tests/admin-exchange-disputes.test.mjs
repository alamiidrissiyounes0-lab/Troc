import test from 'node:test';
import assert from 'node:assert/strict';
import { EventEmitter } from 'node:events';
import { createHandler } from '../src/http/app.js';
import { createMemoryRepository } from '../src/repositories/memory-repository.js';
import { attachMemoryExchangeWorkflow } from '../src/repositories/memory-exchange-workflow.js';

function request(handler, { method='GET', url='/', token, body }={}) {
  const req=new EventEmitter(); req.method=method; req.url=url; req.headers={}; req.setEncoding=()=>{};
  if(token) req.headers.authorization=`Bearer ${token}`;
  const res={writeHead(status,headers={}){this.status=status;this.headers=headers;},end(value){this.body=value;}};
  const pending=handler(req,res); setImmediate(()=>{if(body!==undefined)req.emit('data',Buffer.from(JSON.stringify(body)));req.emit('end');});
  return pending.then(()=>({status:res.status,body:res.body?JSON.parse(res.body):null}));
}
async function setup() {
  const repo=createMemoryRepository({users:[{id:'u1'},{id:'u2'},{id:'admin'}],listings:[
    {id:'l1',ownerUserId:'u1',status:'PUBLISHED'}, {id:'l2',ownerUserId:'u2',status:'PUBLISHED'}
  ]});
  attachMemoryExchangeWorkflow(repo);
  const auth={authenticate:async t=>t==='admin'?{id:'admin',role:'ADMIN'}:t==='u1'?{id:'u1',role:'MEMBER'}:t==='u2'?{id:'u2',role:'MEMBER'}:null};
  const handler=createHandler({repository:repo,authService:auth});
  const exchange=await repo.createExchange('u1',{participantIds:['u1','u2'],listings:[{listingId:'l1',offeredByUserId:'u1'},{listingId:'l2',offeredByUserId:'u2'}]});
  await repo.consentExchange(exchange.id,'u2',true);
  await repo.openExchangeDispute(exchange.id,'u2','The exchanged item does not match the agreed description.');
  return {repo,handler,exchange};
}

test('only an administrator can read the private exchange-dispute queue',async()=>{
  const x=await setup();
  assert.equal((await request(x.handler,{url:'/api/v1/admin/exchange-disputes'})).status,401);
  assert.equal((await request(x.handler,{url:'/api/v1/admin/exchange-disputes',token:'u1'})).status,403);
  const result=await request(x.handler,{url:'/api/v1/admin/exchange-disputes',token:'admin'});
  assert.equal(result.status,200);
  assert.equal(result.body.disputes.length,1);
  assert.equal(result.body.disputes[0].id,x.exchange.id);
  assert.equal(result.body.disputes[0].openedByUserId,'u2');
  assert.match(result.body.disputes[0].reason,/does not match/);
});

test('dispute queue pagination is bounded and does not expose unrelated exchange data',async()=>{
  const x=await setup();
  const result=await x.repo.listAdminDisputedExchanges({limit:10000,offset:-10});
  assert.equal(result.length,1);
  assert.deepEqual(Object.keys(result[0]).sort(),['id','state','participantIds','openedByUserId','reason','openedAt'].sort());
});
