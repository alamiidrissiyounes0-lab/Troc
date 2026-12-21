import test from 'node:test';
import assert from 'node:assert/strict';
import { createPostgresExchangeWorkflow } from '../src/repositories/postgres-exchange-workflow.js';

test('PostgreSQL admin dispute queue reads only active disputes and bounds pagination', async () => {
  let captured;
  const pool={query:async (sql,values)=>{captured={sql,values};return {rows:[{id:'x1',state:'DISPUTED',participantIds:['u1','u2'],openedByUserId:'u2',reason:'A sufficiently detailed reason.',openedAt:new Date()}]};},connect:async()=>{throw new Error('not used');}};
  const repo=createPostgresExchangeWorkflow(pool);
  const rows=await repo.listAdminDisputedExchanges({limit:5000,offset:-3});
  assert.equal(rows.length,1);
  assert.match(captured.sql,/WHERE e\.state='DISPUTED'/);
  assert.match(captured.sql,/EXCHANGE_DISPUTED/);
  assert.deepEqual(captured.values,[100,0]);
});
