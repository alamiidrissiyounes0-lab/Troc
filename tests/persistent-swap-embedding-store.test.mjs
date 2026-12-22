import test from 'node:test';
import assert from 'node:assert/strict';
import { createPersistentSwapEmbeddingStore } from '../src/services/persistent-swap-embedding-store.js';

function fakeRepository() {
  const saved = [];
  return {
    saved,
    async getSwapListingEmbeddings(ids) {
      return saved.filter(row => ids.includes(row.listingId)).map(row => ({
        listing_id: row.listingId,
        embedding_model: row.model,
        embedding_dimensions: row.dimensions,
        offer_embedding: row.offerEmbedding,
        need_embedding: row.needEmbedding,
        content_fingerprint: row.contentFingerprint
      }));
    },
    async saveSwapListingEmbedding(row) {
      const index = saved.findIndex(item => item.listingId === row.listingId);
      if (index < 0) saved.push(row); else saved[index] = row;
    }
  };
}

test('génère et persiste deux vecteurs par annonce lorsque le cache est vide', async () => {
  const repository = fakeRepository();
  let calls = 0;
  const store = createPersistentSwapEmbeddingStore({
    repository, dimensions: 1536,
    embed: async texts => { calls++; return texts.map(() => Array(1536).fill(0.25)); }
  });
  const result = await store.getOrCreateForListings([{id:'listing-1',offerText:'Vélo',needText:'Ordinateur'}]);
  assert.equal(calls, 1);
  assert.equal(repository.saved.length, 1);
  assert.equal(repository.saved[0].listingId, 'listing-1');
  assert.equal(result.get('listing-1').offer.length, 1536);
  assert.equal(repository.saved[0].contentFingerprint.length, 64);
});

test('réutilise les vecteurs enregistrés sans rappeler le fournisseur', async () => {
  const repository = fakeRepository();
  const vector = Array(1536).fill(0.1);
  const store = createPersistentSwapEmbeddingStore({
    repository, dimensions:1536,
    embed: async texts => texts.map(() => vector)
  });
  const item = {id:'listing-1',offerText:'Vélo',needText:'Ordinateur'};
  await store.getOrCreateForListings([item]);
  const cachedStore = createPersistentSwapEmbeddingStore({
    repository, dimensions:1536,
    embed: async () => { throw new Error('PROVIDER_MUST_NOT_BE_CALLED'); }
  });
  const cached = await cachedStore.getOrCreateForListings([item]);
  assert.equal(cached.get('listing-1').offer.length,1536);
  assert.equal(repository.saved.length,1);
});

test('recalcule les vecteurs quand le besoin de l’annonce change', async () => {
  const repository = fakeRepository();
  let calls = 0;
  const store = createPersistentSwapEmbeddingStore({
    repository, dimensions:1536,
    embed: async texts => { calls++; return texts.map(() => Array(1536).fill(0.2)); }
  });
  await store.getOrCreateForListings([{id:'listing-1',offerText:'Vélo',needText:'Ordinateur'}]);
  await store.getOrCreateForListings([{id:'listing-1',offerText:'Vélo',needText:'Guitare'}]);
  assert.equal(calls,2);
  assert.equal(repository.saved.length,1);
});

test('refuse une dimension incompatible avant de persister', async () => {
  const repository = fakeRepository();
  const store = createPersistentSwapEmbeddingStore({repository,dimensions:1536,embed:async()=>[[1,0],[0,1]]});
  await assert.rejects(store.getOrCreateForListings([{id:'x',offerText:'offre',needText:'besoin'}]),/INVALID_PERSISTED_EMBEDDING_RESULT/);
  assert.equal(repository.saved.length,0);
});

test('déduplique les textes identiques avant un appel au fournisseur', async () => {
  const repository = fakeRepository();
  let submitted = [];
  const store = createPersistentSwapEmbeddingStore({
    repository, dimensions:1536,
    embed: async texts => { submitted = texts; return texts.map(() => Array(1536).fill(0.3)); }
  });
  await store.getOrCreateForListings([
    {id:'listing-1',offerText:'Livres',needText:'Livres'},
    {id:'listing-2',offerText:'Livres',needText:'Livres'}
  ]);
  assert.deepEqual(submitted,['Livres']);
  assert.equal(repository.saved.length,2);
});
