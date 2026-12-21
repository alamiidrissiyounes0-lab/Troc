import test from 'node:test';
import assert from 'node:assert/strict';
import { createMemoryRepository } from '../src/repositories/memory-repository.js';
import { attachMemoryExchangeWorkflow } from '../src/repositories/memory-exchange-workflow.js';
import { createServer } from 'node:http';
import { createHandler } from '../src/http/app.js';

const listing = (title) => ({ listingType:'GOODS', title, description:'Description suffisamment longue pour publier cette annonce.', category:'Maison', city:'Casablanca' });

async function setup() {
  const repo = attachMemoryExchangeWorkflow(createMemoryRepository());
  const a = await repo.createUser({email:'a@troc.test', passwordHash:'hash'});
  const b = await repo.createUser({email:'b@troc.test', passwordHash:'hash'});
  const la = await repo.createListing(a.id, listing('Table'));
  const lb = await repo.createListing(b.id, listing('Chaise'));
  const exchange = await repo.createExchange(a.id, {participantIds:[a.id,b.id], listings:[{listingId:la.id,offeredByUserId:a.id},{listingId:lb.id,offeredByUserId:b.id}]});
  return {repo,a,b,la,lb,exchange};
}

test('workflow and legacy repository read the same exchange record', async () => {
  const {repo,exchange} = await setup();
  assert.equal((await repo.getExchange(exchange.id)).id, exchange.id);
  assert.equal((await repo.getWorkflowExchange(exchange.id)).id, exchange.id);
});

test('legacy saveExchange updates the workflow-managed exchange store', async () => {
  const {repo,exchange} = await setup();
  const legacy = await repo.getExchange(exchange.id);
  legacy.auditMarker = 'shared';
  await repo.saveExchange(legacy);
  assert.equal((await repo.getWorkflowExchange(exchange.id)).auditMarker, 'shared');
});

test('generic transition endpoint refuses workflow-managed exchanges', async () => {
  const {repo,a,exchange} = await setup();
  const server = createServer(createHandler({repository:repo, authService:{authenticate:async token => token === 'valid' ? {id:a.id} : null}}));
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  try {
    const address = server.address();
    const response = await fetch(`http://127.0.0.1:${address.port}/api/v1/exchanges/${exchange.id}/transition`, {
      method:'POST', headers:{authorization:'Bearer valid','content-type':'application/json'}, body:JSON.stringify({nextState:'NEGOTIATING'})
    });
    assert.equal(response.status, 409);
    assert.deepEqual(await response.json(), {error:'WORKFLOW_ACTION_REQUIRED'});
    assert.equal((await repo.getWorkflowExchange(exchange.id)).state, 'PROPOSED');
  } finally { server.close(); }
});

test('exchange listing enumeration uses the shared store', async () => {
  const {repo,exchange} = await setup();
  const rows = await repo.listExchanges();
  assert.equal(rows.some(row => row.id === exchange.id), true);
});
