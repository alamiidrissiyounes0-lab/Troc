import test from 'node:test';
import assert from 'node:assert/strict';
import { EventEmitter } from 'node:events';
import { createHandler } from '../src/http/app.js';
import { createMemoryRepository } from '../src/repositories/memory-repository.js';

function request(handler,{method='GET',url='/',token,body}={}) {
  const req=new EventEmitter(); req.method=method; req.url=url; req.headers={}; req.setEncoding=()=>{};
  if(token) req.headers.authorization=`Bearer ${token}`;
  if(body!==undefined) req.headers['content-type']='application/json';
  const res={writeHead(status,headers={}){this.status=status;this.headers=headers;},end(value){this.body=value;}};
  const pending=handler(req,res);
  setImmediate(()=>{if(body!==undefined) req.emit('data',Buffer.from(JSON.stringify(body)));req.emit('end');});
  return pending.then(()=>({status:res.status,body:res.body?JSON.parse(res.body):null}));
}
function setup(){
  const repo=createMemoryRepository({listings:[{id:'l1',ownerUserId:'u1',status:'PUBLISHED'}],listingPhotos:[{id:'p1',listingId:'l1',storageKey:'opaque.png',contentType:'image/png',byteSize:100,position:0,moderationStatus:'PENDING',createdAt:'2026-01-01T00:00:00Z'}]});
  const auth={authenticate:async t=>t==='admin'?{id:'admin',role:'ADMIN'}:t==='member'?{id:'member',role:'MEMBER'}:null};
  return {repo,handler:createHandler({repository:repo,authService:auth})};
}
test('only an administrator can read the pending moderation queue',async()=>{
 const x=setup(); assert.equal((await request(x.handler,{url:'/api/v1/admin/listing-photos/pending'})).status,401);
 assert.equal((await request(x.handler,{url:'/api/v1/admin/listing-photos/pending',token:'member'})).status,403);
 const result=await request(x.handler,{url:'/api/v1/admin/listing-photos/pending',token:'admin'});
 assert.equal(result.status,200); assert.equal(result.body.photos[0].id,'p1'); assert.equal('storageKey' in result.body.photos[0],false);
});
test('administrator can approve pending photo and public delivery becomes eligible',async()=>{
 const x=setup(); const result=await request(x.handler,{method:'PATCH',url:'/api/v1/admin/listing-photos/p1/moderation',token:'admin',body:{decision:'APPROVED'}});
 assert.equal(result.status,200); assert.equal(result.body.photo.moderationStatus,'APPROVED');
 assert.equal((await x.repo.getPublicListingPhoto('p1')).storageKey,'opaque.png');
});
test('rejection requires a reason and a photo can be moderated only once',async()=>{
 const x=setup();
 assert.equal((await request(x.handler,{method:'PATCH',url:'/api/v1/admin/listing-photos/p1/moderation',token:'admin',body:{decision:'REJECTED',reason:'bad'}})).status,400);
 assert.equal((await request(x.handler,{method:'PATCH',url:'/api/v1/admin/listing-photos/p1/moderation',token:'admin',body:{decision:'REJECTED',reason:'Image non conforme'}})).status,200);
 assert.equal((await request(x.handler,{method:'PATCH',url:'/api/v1/admin/listing-photos/p1/moderation',token:'admin',body:{decision:'APPROVED'}})).status,409);
});
