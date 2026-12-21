import test from 'node:test';
import assert from 'node:assert/strict';
import { EventEmitter } from 'node:events';
import { createHandler } from '../src/http/app.js';
import { createAuthService } from '../src/security/auth-service.js';
import { createMemoryRepository } from '../src/repositories/memory-repository.js';

function call(handler, { method='GET', url='/', body, token } = {}) {
  const req = new EventEmitter(); req.method=method; req.url=url; req.headers={};
  if (token) req.headers.authorization=`Bearer ${token}`;
  req.setEncoding=()=>{};
  const res={headers:{},writeHead(status,headers={}){this.status=status;Object.assign(this.headers,headers);},end(data){this.body=data;}};
  const promise=handler(req,res);
  if(body!==undefined) setImmediate(()=>{req.emit('data',JSON.stringify(body));req.emit('end');}); else setImmediate(()=>req.emit('end'));
  return promise.then(()=>({status:res.status,body:res.body?JSON.parse(res.body):null}));
}
async function setup(){
  const repository=createMemoryRepository(); const authService=createAuthService({repository});
  const handler=createHandler({repository,authService});
  async function account(email){
    await call(handler,{method:'POST',url:'/api/v1/auth/register',body:{email,password:'LongPassword!2026'}});
    const login=await call(handler,{method:'POST',url:'/api/v1/auth/login',body:{email,password:'LongPassword!2026'}});
    return login.body ? (await authService.authenticate(login.body.token)) : null;
  }
  async function tokenFor(email){
    await call(handler,{method:'POST',url:'/api/v1/auth/register',body:{email,password:'LongPassword!2026'}});
    const login=await call(handler,{method:'POST',url:'/api/v1/auth/login',body:{email,password:'LongPassword!2026'}});
    return login; // bearer token is deliberately not returned by HTTP; use cookie below instead
  }
  return {repository,handler,authService};
}
async function loginToken(handler,email){
  await call(handler,{method:'POST',url:'/api/v1/auth/register',body:{email,password:'LongPassword!2026'}});
  const login=await call(handler,{method:'POST',url:'/api/v1/auth/login',body:{email,password:'LongPassword!2026'}});
  // Tests extract the raw token from the Set-Cookie header using a response helper variant below.
  return login;
}

// Cookie-aware helper retains response headers for login.
function callWithHeaders(handler, opts={}) { return call(handler,opts); }

test('listing creation requires an authenticated session', async()=>{
  const {handler}=await setup();
  const r=await call(handler,{method:'POST',url:'/api/v1/listings',body:{listingType:'GOODS',title:'Vélo urbain',description:'Vélo en bon état, disponible à Casablanca.',category:'Sport',city:'Casablanca'}});
  assert.equal(r.status,401);
});

test('authenticated user can publish a listing and server assigns ownership', async()=>{
  const {handler,authService}=await setup();
  await call(handler,{method:'POST',url:'/api/v1/auth/register',body:{email:'owner@example.com',password:'LongPassword!2026'}});
  const req=new EventEmitter(); req.method='POST';req.url='/api/v1/auth/login';req.headers={};req.setEncoding=()=>{};
  const res={headers:{},writeHead(s,h={}){this.status=s;Object.assign(this.headers,h);},end(d){this.body=d;}};
  const p=handler(req,res);setImmediate(()=>{req.emit('data',JSON.stringify({email:'owner@example.com',password:'LongPassword!2026'}));req.emit('end');});await p;
  const token=res.headers['set-cookie'].match(/troc_session=([^;]+)/)[1];
  const created=await call(handler,{method:'POST',url:'/api/v1/listings',token,body:{listingType:'GOODS',title:'Vélo urbain',description:'Vélo en bon état, disponible à Casablanca.',category:'Sport',city:'Casablanca'}});
  assert.equal(created.status,201); assert.equal(created.body.listing.ownerUserId,'usr_1'); assert.equal(created.body.listing.status,'PUBLISHED');
});

test('public search returns only published matching listings', async()=>{
  const {handler}=await setup();
  const repository=await import('../src/repositories/memory-repository.js');
  const repo=repository.createMemoryRepository({listings:[{id:'a',ownerUserId:'u1',listingType:'GOODS',title:'Vélo',description:'Description suffisamment longue',category:'Sport',city:'Casablanca',status:'PUBLISHED',createdAt:'2026-01-01T00:00:00.000Z'},{id:'b',ownerUserId:'u2',listingType:'GOODS',title:'Vélo caché',description:'Description suffisamment longue',category:'Sport',city:'Rabat',status:'DRAFT',createdAt:'2026-01-02T00:00:00.000Z'}]});
  const authService=createAuthService({repository:repo}); const h=createHandler({repository:repo,authService});
  const r=await call(h,{url:'/api/v1/listings?city=Casablanca'});
  assert.equal(r.status,200); assert.equal(r.body.listings.length,1); assert.equal(r.body.listings[0].id,'a');
});

test('public search matches partial city and category text without exposing drafts', async()=>{
  const repo=createMemoryRepository({listings:[
    {id:'a',ownerUserId:'u1',listingType:'GOODS',title:'Vélo',description:'Description suffisamment longue',category:'Sport et loisirs',city:'Casablanca',status:'PUBLISHED',createdAt:'2026-01-01T00:00:00.000Z'},
    {id:'b',ownerUserId:'u2',listingType:'SERVICE',title:'Cours',description:'Description suffisamment longue',category:'Education',city:'Casablanca',status:'DRAFT',createdAt:'2026-01-02T00:00:00.000Z'},
    {id:'c',ownerUserId:'u3',listingType:'GOODS',title:'Raquette',description:'Description suffisamment longue',category:'Sport',city:'Rabat',status:'PUBLISHED',createdAt:'2026-01-03T00:00:00.000Z'}
  ]});
  const authService=createAuthService({repository:repo}); const handler=createHandler({repository:repo,authService});
  const r=await call(handler,{url:'/api/v1/listings?city=casa&category=sport'});
  assert.equal(r.status,200); assert.deepEqual(r.body.listings.map(x=>x.id),['a']);
});

test('listing status change is restricted to its owner', async()=>{
  const {handler,repository}=await setup();
  await repository.createListing('usr_owner',{listingType:'GOODS',title:'Vélo urbain',description:'Vélo en bon état, disponible à Casablanca.',category:'Sport',city:'Casablanca'});
  await assert.rejects(()=>repository.updateListingStatus('lst_1','usr_other','ARCHIVED'),/LISTING_NOT_FOUND_OR_FORBIDDEN/);
});

test('reserved listings cannot be archived through owner status route', async()=>{
  const {repository}=await setup();
  const listing=await repository.createListing('usr_owner',{listingType:'GOODS',title:'Vélo urbain',description:'Vélo en bon état, disponible à Casablanca.',category:'Sport',city:'Casablanca'});
  // Simulate an active exchange reservation: the policy must not allow owner-side status changes.
  const seeded= createMemoryRepository({listings:[{...listing,status:'RESERVED'}]});
  await assert.rejects(()=>seeded.updateListingStatus(listing.id,'usr_owner','ARCHIVED'),/LISTING_LOCKED/);
});

test('listing content update is restricted to its owner', async()=>{
  const {repository}=await setup();
  const listing=await repository.createListing('usr_owner',{listingType:'GOODS',title:'Vélo urbain',description:'Vélo en bon état, disponible à Casablanca.',category:'Sport',city:'Casablanca'});
  await assert.rejects(()=>repository.updateListing(listing.id,'usr_other',{listingType:'GOODS',title:'Autre vélo',description:'Description suffisamment longue pour le test.',category:'Sport',city:'Casablanca'}),/LISTING_NOT_FOUND_OR_FORBIDDEN/);
});

test('reserved listing content cannot be changed', async()=>{
  const listing={id:'lst_reserved',ownerUserId:'usr_owner',listingType:'GOODS',title:'Vélo urbain',description:'Vélo en bon état, disponible à Casablanca.',category:'Sport',city:'Casablanca',status:'RESERVED'};
  const repo=createMemoryRepository({listings:[listing]});
  await assert.rejects(()=>repo.updateListing('lst_reserved','usr_owner',{listingType:'GOODS',title:'Autre vélo',description:'Description suffisamment longue pour le test.',category:'Sport',city:'Casablanca'}),/LISTING_LOCKED/);
});

test('public listing detail returns published listing and hides a private owner profile', async()=>{
  const repository=createMemoryRepository({
    profiles:[{userId:'usr_owner',displayName:'Membre privé',bio:'Ne pas exposer',city:'Casablanca',visibility:'PRIVATE'}],
    listings:[
      {id:'public-1',ownerUserId:'usr_owner',listingType:'GOODS',title:'Vélo',description:'Vélo en bon état.',category:'Sport',city:'Casablanca',status:'PUBLISHED',createdAt:'2026-01-01T00:00:00.000Z'},
      {id:'draft-1',ownerUserId:'usr_owner',listingType:'GOODS',title:'Brouillon',description:'Annonce non publiée.',category:'Sport',city:'Casablanca',status:'DRAFT',createdAt:'2026-01-02T00:00:00.000Z'}
    ]
  });
  const authService=createAuthService({repository}); const handler=createHandler({repository,authService});
  const publicResult=await call(handler,{url:'/api/v1/listings/public-1'});
  assert.equal(publicResult.status,200);
  assert.equal(publicResult.body.listing.title,'Vélo');
  assert.equal(publicResult.body.ownerProfile,null);
  assert.equal((await call(handler,{url:'/api/v1/listings/draft-1'})).status,404);
  assert.equal((await call(handler,{url:'/api/v1/listings/unknown'})).status,404);
});

test('authenticated own-listings endpoint returns the session owner listings including drafts', async()=>{
  const repository=createMemoryRepository({listings:[
    {id:'mine-public',ownerUserId:'usr_me',listingType:'GOODS',title:'Mon vélo',description:'Annonce publiée de test.',category:'Sport',city:'Casablanca',status:'PUBLISHED',createdAt:'2026-01-01T00:00:00.000Z'},
    {id:'mine-draft',ownerUserId:'usr_me',listingType:'GOODS',title:'Brouillon',description:'Annonce non publiée.',category:'Sport',city:'Casablanca',status:'DRAFT',createdAt:'2026-01-02T00:00:00.000Z'},
    {id:'other-public',ownerUserId:'usr_other',listingType:'GOODS',title:'Autre membre',description:'Annonce d’un autre membre.',category:'Sport',city:'Rabat',status:'PUBLISHED',createdAt:'2026-01-03T00:00:00.000Z'}
  ]});
  const authService={authenticate:async token=>token==='session-token'?{id:'usr_me'}:null};
  const handler=createHandler({repository,authService});
  const denied=await call(handler,{url:'/api/v1/my/listings'});
  assert.equal(denied.status,401);
  const allowed=await call(handler,{url:'/api/v1/my/listings?limit=50',token:'session-token'});
  assert.equal(allowed.status,200);
  assert.deepEqual(allowed.body.listings.map(x=>x.id),['mine-draft','mine-public']);
});


test('authenticated own-listings endpoint includes archived and draft listings but never another member listings', async()=>{
  const repository=createMemoryRepository({listings:[
    {id:'mine-published',ownerUserId:'usr_me',listingType:'GOODS',title:'Vélo publié',description:'Annonce publiée de test.',category:'Sport',city:'Casablanca',status:'PUBLISHED',createdAt:'2026-01-01T00:00:00.000Z',updatedAt:'2026-01-01T00:00:00.000Z'},
    {id:'mine-archived',ownerUserId:'usr_me',listingType:'GOODS',title:'Vélo archivé',description:'Annonce archivée de test.',category:'Sport',city:'Casablanca',status:'ARCHIVED',createdAt:'2026-01-02T00:00:00.000Z',updatedAt:'2026-01-03T00:00:00.000Z'},
    {id:'mine-draft',ownerUserId:'usr_me',listingType:'SERVICE',title:'Cours brouillon',description:'Annonce brouillon de test.',category:'Education',city:'Casablanca',status:'DRAFT',createdAt:'2026-01-03T00:00:00.000Z',updatedAt:'2026-01-02T00:00:00.000Z'},
    {id:'other-public',ownerUserId:'usr_other',listingType:'GOODS',title:'Annonce autre membre',description:'Annonce d’un autre membre.',category:'Sport',city:'Rabat',status:'PUBLISHED',createdAt:'2026-01-04T00:00:00.000Z',updatedAt:'2026-01-04T00:00:00.000Z'}
  ]});
  const authService={authenticate:async token=>token==='session-token'?{id:'usr_me'}:null};
  const handler=createHandler({repository,authService});
  const result=await call(handler,{url:'/api/v1/my/listings',token:'session-token'});
  assert.equal(result.status,200);
  assert.deepEqual(result.body.listings.map(x=>x.id),['mine-archived','mine-draft','mine-published']);
  assert.deepEqual(result.body.listings.map(x=>x.status),['ARCHIVED','DRAFT','PUBLISHED']);
});
