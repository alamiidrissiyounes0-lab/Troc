import test from 'node:test';
import assert from 'node:assert/strict';
import { bootstrapFirstAdmin } from '../src/security/admin-bootstrap.js';

function fakePool({ admins = 0, user = { id:'u-1', account_status:'ACTIVE' } } = {}) {
  const calls=[]; let committed=false; let released=false;
  const client={
    async query(sql, params=[]) {
      calls.push({sql,params});
      if(sql.startsWith('SELECT id FROM users')) return {rowCount:admins,rows:admins?[{id:'admin-0'}]:[]};
      if(sql.startsWith('SELECT id,account_status')) return {rowCount:user?1:0,rows:user?[user]:[]};
      if(sql.startsWith('UPDATE users')) return {rowCount:1,rows:[{id:user.id}]};
      if(sql.startsWith('INSERT INTO admin_role_events')) return {rowCount:1,rows:[]};
      if(sql==='COMMIT') committed=true;
      return {rowCount:0,rows:[]};
    }, release(){released=true;}
  };
  return { pool:{connect:async()=>client}, calls, committed:()=>committed, released:()=>released };
}
const confirmation='I_UNDERSTAND_THIS_CREATES_THE_FIRST_TROC_ADMIN';

test('first-admin bootstrap promotes only an existing active account and audits it atomically',async()=>{
  const f=fakePool();
  const result=await bootstrapFirstAdmin({pool:f.pool,email:'  ADMIN@EXAMPLE.TEST ',confirmation});
  assert.deepEqual(result,{userId:'u-1',email:'admin@example.test',role:'ADMIN'});
  assert.equal(f.committed(),true); assert.equal(f.released(),true);
  assert.ok(f.calls.some(c=>c.sql.includes('pg_advisory_xact_lock')));
  assert.ok(f.calls.some(c=>c.sql.includes('INSERT INTO admin_role_events')));
});

test('first-admin bootstrap refuses a second administrator',async()=>{
  const f=fakePool({admins:1});
  await assert.rejects(()=>bootstrapFirstAdmin({pool:f.pool,email:'admin@example.test',confirmation}),{message:'ADMIN_ALREADY_EXISTS'});
  assert.equal(f.committed(),false);
  assert.ok(f.calls.some(c=>c.sql==='ROLLBACK'));
});

test('first-admin bootstrap refuses missing or inactive accounts',async()=>{
  const missing=fakePool({user:null});
  await assert.rejects(()=>bootstrapFirstAdmin({pool:missing.pool,email:'none@example.test',confirmation}),{message:'BOOTSTRAP_USER_NOT_FOUND'});
  const inactive=fakePool({user:{id:'u-2',account_status:'SUSPENDED'}});
  await assert.rejects(()=>bootstrapFirstAdmin({pool:inactive.pool,email:'x@example.test',confirmation}),{message:'BOOTSTRAP_USER_NOT_ACTIVE'});
});

test('first-admin bootstrap requires explicit confirmation',async()=>{
  const f=fakePool();
  await assert.rejects(()=>bootstrapFirstAdmin({pool:f.pool,email:'admin@example.test',confirmation:'no'}),{message:'BOOTSTRAP_CONFIRMATION_REQUIRED'});
  assert.equal(f.released(),false);
});
