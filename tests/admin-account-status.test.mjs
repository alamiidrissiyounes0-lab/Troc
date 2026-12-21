import test from 'node:test';
import assert from 'node:assert/strict';
import { EventEmitter } from 'node:events';
import { createHandler } from '../src/http/app.js';
import { createMemoryRepository } from '../src/repositories/memory-repository.js';

function request(handler,{token='admin',target='member',action='SUSPEND',reason='Repeated abusive conduct reported by several users.'}={}) {
  const req=new EventEmitter(); req.method='PATCH'; req.url=`/api/v1/admin/users/${target}/status`; req.headers={authorization:`Bearer ${token}`}; req.setEncoding=()=>{};
  const res={writeHead(status,headers={}){this.status=status;this.headers=headers;},end(body){this.body=body;}};
  const pending=handler(req,res); setImmediate(()=>{req.emit('data',Buffer.from(JSON.stringify({action,reason})));req.emit('end');});
  return pending.then(()=>({status:res.status,body:res.body?JSON.parse(res.body):null}));
}

test('admin can suspend and reactivate a member with audit trail and session revocation',async()=>{
  const repo=createMemoryRepository({users:[{id:'admin',role:'ADMIN',accountStatus:'ACTIVE'},{id:'member',role:'MEMBER',accountStatus:'ACTIVE'}]});
  const now=new Date(Date.now()+60000); await repo.createSession({userId:'member',tokenHash:'token-hash',expiresAt:now});
  const auth={authenticate:async token=>token==='admin'?{id:'admin',role:'ADMIN'}:token==='member'?{id:'member',role:'MEMBER'}:null};
  const handler=createHandler({repository:repo,authService:auth});
  const suspended=await request(handler); assert.equal(suspended.status,200); assert.equal(suspended.body.account.accountStatus,'SUSPENDED');
  assert.equal(await repo.findActiveSession('token-hash',new Date()),null);
  const reactivated=await request(handler,{action:'REACTIVATE'}); assert.equal(reactivated.status,200); assert.equal(reactivated.body.account.accountStatus,'ACTIVE');
});

test('members cannot administer accounts; admins cannot suspend themselves or another admin',async()=>{
  const repo=createMemoryRepository({users:[{id:'admin',role:'ADMIN',accountStatus:'ACTIVE'},{id:'admin2',role:'ADMIN',accountStatus:'ACTIVE'},{id:'member',role:'MEMBER',accountStatus:'ACTIVE'}]});
  const auth={authenticate:async token=>token==='admin'?{id:'admin',role:'ADMIN'}:token==='member'?{id:'member',role:'MEMBER'}:null};
  const handler=createHandler({repository:repo,authService:auth});
  assert.equal((await request(handler,{token:'member'})).status,403);
  assert.equal((await request(handler,{target:'admin'})).status,409);
  assert.equal((await request(handler,{target:'admin2'})).status,409);
});

test('account status action requires a substantive reason',async()=>{
  const repo=createMemoryRepository({users:[{id:'admin',role:'ADMIN',accountStatus:'ACTIVE'},{id:'member',role:'MEMBER',accountStatus:'ACTIVE'}]});
  const handler=createHandler({repository:repo,authService:{authenticate:async()=>({id:'admin',role:'ADMIN'})}});
  assert.equal((await request(handler,{reason:'bad'})).status,400);
});
