import test from 'node:test';
import assert from 'node:assert/strict';
import { createPostgresListingRepository } from '../src/repositories/postgres-listing-repository.js';
function poolWith(handler) { const calls=[]; return { calls, async query(sql, params) { calls.push({sql,params}); return handler(sql,params); } }; }
test('requiert un pool compatible', () => assert.throws(() => createPostgresListingRepository(null), /pool/));
test('crée une annonce avec paramètres SQL et valeur MAD', async () => {
 const p=poolWith((sql,params)=>({rows:[{id:'l1',owner_user_id:params[0],listing_type:params[1],listing_mode:params[2],loan_service_description:params[3],title:params[4],description:params[5],category:params[6],city:params[7],estimated_value:params[8],currency:'MAD',status:'PUBLISHED'}]}));
 const repo=createPostgresListingRepository(p); const item=await repo.createListing('u1',{listingType:'GOODS',title:'Vélo',description:'Vélo bien entretenu et disponible.',category:'Sport',city:'Rabat'});
 assert.equal(item.id,'l1'); assert.equal(p.calls.length,1); assert.match(p.calls[0].sql,/\$1/); assert.equal(p.calls[0].params[0],'u1');
});
test('borne la pagination à 50 résultats', async () => { const p=poolWith(()=>({rows:[]})); await createPostgresListingRepository(p).searchListings({limit:500,offset:-3}); assert.equal(p.calls[0].params[4],50); assert.equal(p.calls[0].params[5],0); });
test('public search uses case-insensitive partial city and category matching', async () => {
 const p=poolWith(()=>({rows:[]})); await createPostgresListingRepository(p).searchListings({city:'casa',category:'sport'});
 assert.match(p.calls[0].sql,/position\(lower\(trim\(\$1\)\) in lower\(l\.city\)\) > 0/);
 assert.match(p.calls[0].sql,/position\(lower\(trim\(\$2\)\) in lower\(l\.category\)\) > 0/);
 assert.deepEqual(p.calls[0].params,['casa','sport',null,null,20,0]);
});
test('masque un profil privé à un visiteur non propriétaire', async () => { const p=poolWith((sql,params)=>({rows:[]})); const result=await createPostgresListingRepository(p).getProfile('u1','u2'); assert.equal(result,null); assert.match(p.calls[0].sql,/visibility = 'PUBLIC' OR user_id = \$2/); });
test('refuse le changement de statut sans correspondance propriétaire-annonce', async () => { const p=poolWith(()=>({rows:[]})); await assert.rejects(createPostgresListingRepository(p).updateListingStatus('l1','u2','ARCHIVED'),/LISTING_NOT_FOUND_OR_FORBIDDEN/); assert.deepEqual(p.calls[0].params,['l1','u2','ARCHIVED']); });


test('profile listings query is owner-scoped and published-only with bounded pagination', async () => {
 const p=poolWith(()=>({rows:[]}));
 await createPostgresListingRepository(p).getPublishedListingsByOwner('u1',{limit:500,offset:-4});
 assert.match(p.calls[0].sql,/l.owner_user_id = \$1 AND l.status = 'PUBLISHED' AND u.account_status='ACTIVE'/);
 assert.deepEqual(p.calls[0].params,['u1',50,0]);
});

test('public listing detail query only returns published listing by id', async () => {
 const p=poolWith((sql,params)=>({rows:[{id:params[0],owner_user_id:'u1',listing_type:'GOODS',title:'Vélo',description:'Bon état',category:'Sport',city:'Rabat',currency:'MAD',status:'PUBLISHED'}]}));
 const result=await createPostgresListingRepository(p).getPublishedListingById('l1');
 assert.equal(result.id,'l1');
 assert.match(p.calls[0].sql,/WHERE l.id = \$1 AND l.status = 'PUBLISHED' AND u.account_status='ACTIVE'/);
 assert.deepEqual(p.calls[0].params,['l1']);
});


test('photo upload query is scoped to listing owner and starts pending moderation', async () => {
 const p=poolWith((sql,params)=>({rows:[{id:'photo-1',listing_id:params[0],content_type:params[4],byte_size:params[5],position:params[3],moderation_status:'PENDING',created_at:'2026-12-17'}]}));
 const result=await createPostgresListingRepository(p).addListingPhoto('u1','l1',{storageKey:'opaque.jpg',position:0,contentType:'image/jpeg',byteSize:123});
 assert.equal(result.moderationStatus,'PENDING'); assert.match(p.calls[0].sql,/l.owner_user_id=\$2/); assert.deepEqual(p.calls[0].params,['l1','u1','opaque.jpg',0,'image/jpeg',123]);
});

test('public photo query requires approved photo and published listing', async () => {
 const p=poolWith(()=>({rows:[]})); assert.equal(await createPostgresListingRepository(p).getPublicListingPhoto('p1'),null);
 assert.match(p.calls[0].sql,/moderation_status='APPROVED'/); assert.match(p.calls[0].sql,/l.status='PUBLISHED' AND u.account_status='ACTIVE'/);
});

test('photo deletion is constrained by listing ownership', async () => {
 const p=poolWith(()=>({rows:[]})); assert.equal(await createPostgresListingRepository(p).deleteListingPhoto('u2','l1','p1'),null);
 assert.match(p.calls[0].sql,/l.owner_user_id=\$3/); assert.deepEqual(p.calls[0].params,['p1','l1','u2']);
});


test('public listing queries exclude suspended owners', async () => {
 const p=poolWith(()=>({rows:[]})); const repo=createPostgresListingRepository(p);
 await repo.searchListings();
 assert.match(p.calls[0].sql,/JOIN users u ON u.id=l.owner_user_id/);
 assert.match(p.calls[0].sql,/u.account_status='ACTIVE'/);
});


test('owner listings query includes all statuses but remains scoped to an active owner with bounded pagination', async () => {
 const p=poolWith(()=>({rows:[]}));
 await createPostgresListingRepository(p).getOwnerListings('u1',{limit:500,offset:-2});
 assert.match(p.calls[0].sql,/WHERE l.owner_user_id=\$1 AND u.account_status='ACTIVE'/);
 assert.match(p.calls[0].sql,/ORDER BY l.updated_at DESC, l.created_at DESC, l.id/);
 assert.doesNotMatch(p.calls[0].sql,/l\.status\s*=\s*'PUBLISHED'/);
 assert.deepEqual(p.calls[0].params,['u1',50,0]);
});
