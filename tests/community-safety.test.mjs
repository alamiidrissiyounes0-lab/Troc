import test from 'node:test';
import assert from 'node:assert/strict';
import { EventEmitter } from 'node:events';
import { createHandler } from '../src/http/app.js';
import { createMemoryRepository } from '../src/repositories/memory-repository.js';

function request(handler,{method='GET',url='/',token,body}={}) {
  const req=new EventEmitter(); req.method=method; req.url=url; req.headers={}; req.setEncoding=()=>{};
  if(token) req.headers.authorization=`Bearer ${token}`;
  const res={writeHead(status,headers={}){this.status=status;this.headers=headers;},end(value){this.body=value;}};
  const pending=handler(req,res); setImmediate(()=>{if(body!==undefined)req.emit('data',Buffer.from(JSON.stringify(body)));req.emit('end');});
  return pending.then(()=>({status:res.status,body:res.body?JSON.parse(res.body):null}));
}
function setup(){
 const repo=createMemoryRepository({users:[{id:'u1'},{id:'u2'},{id:'admin'}],listings:[{id:'l1',ownerUserId:'u2',status:'PUBLISHED'}]});
 const auth={authenticate:async t=>t==='admin'?{id:'admin',role:'ADMIN'}:t==='u1'?{id:'u1',role:'MEMBER'}:t==='u2'?{id:'u2',role:'MEMBER'}:null};
 return {repo,handler:createHandler({repository:repo,authService:auth})};
}
test('member can report a published listing but cannot read the private admin queue',async()=>{
 const x=setup(); const r=await request(x.handler,{method:'POST',url:'/api/v1/reports',token:'u1',body:{targetType:'LISTING',targetId:'l1',category:'SCAM',description:'Cette annonce semble frauduleuse.'}});
 assert.equal(r.status,201); assert.equal(r.body.report.status,'PENDING');
 assert.equal((await request(x.handler,{url:'/api/v1/admin/reports',token:'u1'})).status,403);
 assert.equal((await request(x.handler,{url:'/api/v1/admin/reports'})).status,401);
 const admin=await request(x.handler,{url:'/api/v1/admin/reports',token:'admin'}); assert.equal(admin.status,200); assert.equal(admin.body.reports.length,1);
});
test('self-report, invalid descriptions and duplicate pending reports are rejected',async()=>{
 const x=setup();
 const body={targetType:'USER',targetId:'u1',category:'HARASSMENT',description:'Comportement à signaler.'};
 assert.equal((await request(x.handler,{method:'POST',url:'/api/v1/reports',token:'u1',body})).status,400);
 const valid={...body,targetId:'u2'};
 assert.equal((await request(x.handler,{method:'POST',url:'/api/v1/reports',token:'u1',body:{...valid,description:'court'}})).status,400);
 assert.equal((await request(x.handler,{method:'POST',url:'/api/v1/reports',token:'u1',body:valid})).status,201);
 assert.equal((await request(x.handler,{method:'POST',url:'/api/v1/reports',token:'u1',body:valid})).status,409);
});
test('admin review is audited and a pending report cannot be reviewed twice',async()=>{
 const x=setup(); const created=await x.repo.createUserReport({reporterUserId:'u1',targetType:'USER',targetId:'u2',category:'SPAM',description:'Messages répétitifs non sollicités.'});
 const path=`/api/v1/admin/reports/${created.id}`;
 assert.equal((await request(x.handler,{method:'PATCH',url:path,token:'admin',body:{decision:'DISMISSED',reason:'ok'}})).status,400);
 assert.equal((await request(x.handler,{method:'PATCH',url:path,token:'admin',body:{decision:'ACTION_TAKEN',reason:'Compte examiné et mesure appliquée.'}})).status,200);
 assert.equal((await request(x.handler,{method:'PATCH',url:path,token:'admin',body:{decision:'DISMISSED',reason:'Nouvel examen complet.'}})).status,409);
});
test('blocking is private, idempotent and can be reversed',async()=>{
 const x=setup();
 assert.equal((await request(x.handler,{method:'POST',url:'/api/v1/blocks/u1',token:'u1'})).status,400);
 assert.equal((await request(x.handler,{method:'POST',url:'/api/v1/blocks/u2',token:'u1'})).status,200);
 assert.equal((await request(x.handler,{method:'POST',url:'/api/v1/blocks/u2',token:'u1'})).status,200);
 assert.equal(await x.repo.isBlockedEitherDirection('u1','u2'),true);
 assert.equal((await request(x.handler,{url:'/api/v1/blocks',token:'u1'})).body.blocks.length,1);
 assert.equal((await request(x.handler,{method:'DELETE',url:'/api/v1/blocks/u2',token:'u1'})).status,200);
 assert.equal(await x.repo.isBlockedEitherDirection('u1','u2'),false);
});
