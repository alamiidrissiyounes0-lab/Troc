import test from 'node:test';
import assert from 'node:assert/strict';
import { buildExchangeReconciliation } from '../src/domain/exchange-reconciliation.js';
import { EventEmitter } from 'node:events';
import { createHandler } from '../src/http/app.js';
import { createMemoryRepository } from '../src/repositories/memory-repository.js';
import { attachMemoryExchangeWorkflow } from '../src/repositories/memory-exchange-workflow.js';

function request(handler, token, url) {
  const req = new EventEmitter(); req.method = 'GET'; req.url = url; req.headers = { authorization: `Bearer ${token}` }; req.setEncoding = () => {};
  const res = { writeHead(status) { this.status = status; }, end(value) { this.body = value; } };
  const pending = handler(req, res); setImmediate(() => req.emit('end'));
  return pending.then(() => ({ status: res.status, body: JSON.parse(res.body) }));
}

test('reconciliation snapshot distinguishes handed over, received and pending items', () => {
  const snapshot = buildExchangeReconciliation({ id:'ex-1', state:'DISPUTED', participantIds:['a','b','c'], dispute:{openedByUserId:'b',openedAt:'2026-12-18T10:00:00Z'}, transfers:[
    {listingId:'l1',offeredByUserId:'a',recipientUserId:'b',status:'HANDED_OVER',handedOverAt:'2026-12-18T10:01:00Z'},
    {listingId:'l2',offeredByUserId:'b',recipientUserId:'c',status:'PENDING'},
    {listingId:'l3',offeredByUserId:'c',recipientUserId:'a',status:'RECEIVED',receivedAt:'2026-12-18T10:03:00Z'}
  ]});
  assert.deepEqual(snapshot.summary,{total:3,PENDING:1,HANDED_OVER:1,RECEIVED:1,DISPUTED:0,fullyReceived:false});
  assert.equal(snapshot.requiresManualReview,true);
  assert.equal(snapshot.transfers[0].handedOverAt,'2026-12-18T10:01:00Z');
});

test('reconciliation rejects unknown transfer states and non-disputed exchanges', () => {
  assert.throws(()=>buildExchangeReconciliation({id:'x',state:'IN_PROGRESS'}),/DISPUTE_NOT_OPEN/);
  assert.throws(()=>buildExchangeReconciliation({id:'x',state:'DISPUTED',transfers:[{status:'MAGIC'}]}),/UNKNOWN_TRANSFER_STATE/);
});

test('only administrators can read a dispute reconciliation snapshot', async () => {
  const repo=createMemoryRepository({users:[{id:'a'},{id:'b'},{id:'admin'}],listings:[{id:'l1',ownerUserId:'a',status:'PUBLISHED'},{id:'l2',ownerUserId:'b',status:'PUBLISHED'}]});
  attachMemoryExchangeWorkflow(repo);
  const authService={authenticate:async token=>token==='admin'?{id:'admin',role:'ADMIN'}:token==='member'?{id:'a',role:'MEMBER'}:null};
  const handler=createHandler({repository:repo,authService});
  const exchange=await repo.createExchange('a',{participantIds:['a','b'],listings:[{listingId:'l1',offeredByUserId:'a'},{listingId:'l2',offeredByUserId:'b'}]});
  await repo.consentExchange(exchange.id,'b',true);
  await repo.openExchangeDispute(exchange.id,'b','A sufficiently detailed reason for administrative review.');
  const url=`/api/v1/admin/exchange-disputes/${exchange.id}/reconciliation`;
  assert.equal((await request(handler,'member',url)).status,403);
  const result=await request(handler,'admin',url);
  assert.equal(result.status,200);
  assert.equal(result.body.reconciliation.summary.total,2);
  assert.equal(result.body.reconciliation.requiresManualReview,false);
});
