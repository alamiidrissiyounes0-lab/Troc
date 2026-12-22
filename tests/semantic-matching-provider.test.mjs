import test from 'node:test';
import assert from 'node:assert/strict';
import { createHttpEmbeddingProvider, rerankSwapMatchesSemantically } from '../src/services/semantic-matching-provider.js';

test('désactive le fournisseur sémantique sans configuration explicite', () => {
  assert.equal(createHttpEmbeddingProvider({}), null);
});

test('refuse un endpoint distant non chiffré', () => {
  assert.throws(() => createHttpEmbeddingProvider({ endpoint: 'http://embedding.example/v1/embeddings', apiKey: 'secret' }), /MUST_USE_HTTPS/);
});

test('envoie les textes au fournisseur et valide les vecteurs reçus', async () => {
  let request;
  const provider = createHttpEmbeddingProvider({
    endpoint: 'https://embedding.example/v1/embeddings', apiKey: 'test-key', model: 'test-model',
    fetchImpl: async (url, options) => {
      request = { url: String(url), options };
      return { ok: true, json: async () => ({ data: [{ index: 1, embedding: [0, 1] }, { index: 0, embedding: [1, 0] }] }) };
    }
  });
  assert.deepEqual(await provider(['vélo', 'ordinateur']), [[1, 0], [0, 1]]);
  assert.equal(request.url, 'https://embedding.example/v1/embeddings');
  assert.equal(request.options.headers.authorization, 'Bearer test-key');
  assert.deepEqual(JSON.parse(request.options.body), { model: 'test-model', input: ['vélo', 'ordinateur'] });
});

test('le reclassement sémantique ajuste les scores sans créer de transaction', async () => {
  const listings = [
    { id: 'a', title: 'Vélo', category: 'Transport', description: 'Je cherche un ordinateur portable.' },
    { id: 'b', title: 'Ordinateur portable', category: 'Informatique', description: 'Je cherche un vélo.' }
  ];
  const matches = { directMatches: [{ type: 'DIRECT', listings: ['a', 'b'], score: 50, reasons: ['Même ville'] }], circularChains: [] };
  const embed = async texts => texts.map(text => text.toLowerCase().includes('ordinateur') ? [1, 0] : [0, 1]);
  const ranked = await rerankSwapMatchesSemantically({ matches, listings, embed });
  assert.equal(ranked.directMatches[0].rankingMethod, 'EMBEDDINGS_RERANKED');
  assert.equal(ranked.directMatches[0].consentRequired, true);
  assert.equal(ranked.directMatches[0].semanticScore, 100);
  assert.ok(ranked.directMatches[0].score > 50);
  assert.equal(ranked.directMatches[0].consentRequired, true);
});

test('refuse les résultats de vecteurs incohérents', async () => {
  await assert.rejects(() => rerankSwapMatchesSemantically({ matches: { directMatches: [{ type: 'DIRECT', listings: ['a', 'b'], score: 40, reasons: [] }], circularChains: [] }, listings: [{ id: 'a', title: 'A' }, { id: 'b', title: 'B' }], embed: async () => [] }), /INVALID_EMBEDDING_RESULT/);
});

test('utilise les champs explicites du besoin avant la description générale', async () => {
  const listings = [
    { id: 'a', title: 'Vélo', description: 'Description générale sans rapport.', wantedTitle: 'Ordinateur portable' },
    { id: 'b', title: 'Ordinateur portable', description: 'Je cherche un vélo.' }
  ];
  let submitted = [];
  const embed = async texts => {
    submitted = texts;
    return texts.map(text => /ordinateur|vélo/i.test(text) ? [1, 0] : [0, 1]);
  };
  const matches = { directMatches: [{ type: 'DIRECT', listings: ['a', 'b'], score: 55, reasons: [] }], circularChains: [] };
  const result = await rerankSwapMatchesSemantically({ matches, listings, embed });
  assert.ok(submitted.some(text => text.includes('Ordinateur portable')));
  assert.equal(result.directMatches[0].semanticScore, 100);
});

test('ne sollicite pas le fournisseur si aucun candidat déterministe n’existe', async () => {
  let called = false;
  const result = await rerankSwapMatchesSemantically({
    matches: { directMatches: [], circularChains: [] },
    listings: [{ id: 'a', title: 'Vélo' }],
    embed: async () => { called = true; return []; }
  });
  assert.deepEqual(result, { directMatches: [], circularChains: [] });
  assert.equal(called, false);
});

test('rejette des indices de vecteurs dupliqués ou hors plage', async () => {
  const provider = createHttpEmbeddingProvider({
    endpoint: 'https://embedding.example/v1/embeddings', apiKey: 'test-key',
    fetchImpl: async () => ({ ok: true, json: async () => ({ data: [
      { index: 0, embedding: [1, 0] }, { index: 0, embedding: [0, 1] }
    ] }) })
  });
  await assert.rejects(() => provider(['vélo', 'ordinateur']), /INVALID_EMBEDDING_PROVIDER_INDICES/);
});

test('découvre un échange conceptuel sans correspondance lexicale', async () => {
  const { discoverSemanticSwapMatches } = await import('../src/services/semantic-matching-provider.js');
  const listings = [
    { id: 'a', ownerUserId: 'u1', status: 'PUBLISHED', title: 'Pommes de terre', wantedTitle: 'Viande', listingMode: 'EXCHANGE' },
    { id: 'b', ownerUserId: 'u2', status: 'PUBLISHED', title: 'Viande', wantedTitle: 'Pommes de terre', listingMode: 'EXCHANGE' }
  ];
  const embed = async texts => texts.map(text => /viande/i.test(text) ? [1, 0] : [0, 1]);
  const result = await discoverSemanticSwapMatches({ listings, userId: 'u1', embed });
  assert.equal(result.directMatches.length, 1);
  assert.deepEqual(result.directMatches[0].listings, ['a', 'b']);
  assert.equal(result.directMatches[0].rankingMethod, 'SEMANTIC_CANDIDATE_DISCOVERY');
  assert.equal(result.directMatches[0].consentRequired, true);
});

test('découverte sémantique respecte les statuts et les modes d’annonce', async () => {
  const { discoverSemanticSwapMatches } = await import('../src/services/semantic-matching-provider.js');
  const listings = [
    { id: 'a', ownerUserId: 'u1', status: 'PUBLISHED', title: 'Pommes de terre', wantedTitle: 'Viande' },
    { id: 'b', ownerUserId: 'u2', status: 'DRAFT', title: 'Viande', wantedTitle: 'Pommes de terre' },
    { id: 'c', ownerUserId: 'u3', status: 'PUBLISHED', listingMode: 'DONATION', title: 'Viande', wantedTitle: 'Pommes de terre' }
  ];
  const result = await discoverSemanticSwapMatches({ listings, userId: 'u1', embed: async texts => texts.map(() => [1, 0]) });
  assert.equal(result.directMatches.length, 0);
  assert.equal(result.circularChains.length, 0);
});

test('découvre une chaîne circulaire conceptuelle à trois participants', async () => {
  const { discoverSemanticSwapMatches } = await import('../src/services/semantic-matching-provider.js');
  const listings = [
    { id: 'a', ownerUserId: 'u1', status: 'PUBLISHED', title: 'Pommes de terre', wantedTitle: 'Viande' },
    { id: 'b', ownerUserId: 'u2', status: 'PUBLISHED', title: 'Viande', wantedTitle: 'Pommes' },
    { id: 'c', ownerUserId: 'u3', status: 'PUBLISHED', title: 'Pommes', wantedTitle: 'Pommes de terre' }
  ];
  const vector = text => /pommes de terre/i.test(text) ? [1, 0, 0] : /viande/i.test(text) ? [0, 1, 0] : [0, 0, 1];
  const result = await discoverSemanticSwapMatches({ listings, userId: 'u1', embed: async texts => texts.map(vector) });
  assert.ok(result.circularChains.some(chain => chain.listings.length === 3 && chain.participantIds.length === 3));
});


test('borne l’exploration des chaînes lorsque les embeddings sont trop permissifs', async () => {
  const { discoverSemanticSwapMatches } = await import('../src/services/semantic-matching-provider.js');
  const listings = [{ id: 'mine', ownerUserId: 'u1', status: 'PUBLISHED', title: 'Objet A', wantedTitle: 'Objet B' }];
  for (let index = 0; index < 25; index++) {
    listings.push({ id: `other-${index}`, ownerUserId: `u${index + 2}`, status: 'PUBLISHED', title: `Objet ${index}`, wantedTitle: 'Objet A' });
  }
  const result = await discoverSemanticSwapMatches({
    listings, userId: 'u1', embed: async texts => texts.map(() => [1, 0]),
    maxPathExpansions: 100, maxNeighborsPerListing: 12
  });
  assert.equal(result.searchTruncated, true);
  assert.ok(result.pathExpansions <= 100);
  assert.ok(result.circularChains.every(chain => chain.participantIds.length >= 3));
});

test('le score d’une chaîne tient compte de son maillon le plus faible', async () => {
  const { discoverSemanticSwapMatches } = await import('../src/services/semantic-matching-provider.js');
  const listings = [
    { id: 'a', ownerUserId: 'u1', status: 'PUBLISHED', title: 'A', wantedTitle: 'B' },
    { id: 'b', ownerUserId: 'u2', status: 'PUBLISHED', title: 'B', wantedTitle: 'C' },
    { id: 'c', ownerUserId: 'u3', status: 'PUBLISHED', title: 'C', wantedTitle: 'A' }
  ];
  const vectors = new Map([['A', [1, 0]], ['B', [0.8, 0.6]], ['C', [0.8, -0.6]]]);
  const result = await discoverSemanticSwapMatches({
    listings, userId: 'u1', threshold: 0.5,
    embed: async texts => texts.map(text => vectors.get(text.split('. ')[0]) ?? [1, 0])
  });
  const chain = result.circularChains.find(item => item.listings.length === 3);
  assert.ok(chain);
  assert.ok(chain.reasons.some(reason => reason.includes('Maillon le plus faible')));
  assert.ok(chain.score <= chain.semanticScore);
});


test('inclut la description de l’offre sans la confondre avec le besoin recherché', async () => {
  const { discoverSemanticSwapMatches } = await import('../src/services/semantic-matching-provider.js');
  const listings = [
    { id: 'mine', ownerUserId: 'u1', status: 'PUBLISHED', title: 'Panier', offerDescription: 'produits frais', wantedTitle: 'livres' },
    { id: 'other', ownerUserId: 'u2', status: 'PUBLISHED', title: 'Lot', offerDescription: 'livres en bon état', wantedTitle: 'produits frais' }
  ];
  let submitted = [];
  const result = await discoverSemanticSwapMatches({
    listings, userId: 'u1', threshold: 0.5,
    embed: async texts => {
      submitted = texts;
      return texts.map(text => /livres/i.test(text) ? [1, 0] : /produits frais/i.test(text) ? [0, 1] : [0.5, 0.5]);
    }
  });
  assert.ok(submitted.some(text => text.includes('livres en bon état')));
  assert.equal(result.directMatches.length, 1);
});

test('réserve une place aux autres membres même si le compte possède beaucoup d’annonces', async () => {
  const { discoverSemanticSwapMatches } = await import('../src/services/semantic-matching-provider.js');
  const listings = [];
  for (let index = 0; index < 20; index++) listings.push({ id: `mine-${index}`, ownerUserId: 'u1', status: 'PUBLISHED', title: `Offre ${index}`, wantedTitle: 'Besoin' });
  for (let index = 0; index < 10; index++) listings.push({ id: `other-${index}`, ownerUserId: `u${index + 2}`, status: 'PUBLISHED', title: `Autre ${index}`, wantedTitle: 'Besoin' });
  const result = await discoverSemanticSwapMatches({
    listings, userId: 'u1', maxListings: 9,
    embed: async texts => texts.map(() => [1, 0])
  });
  assert.equal(result.semanticCandidatePoolSize, 9);
  assert.equal(result.selectedOwnListings, 3);
  assert.equal(result.selectedOtherListings, 6);
  assert.equal(result.candidatePoolTruncated, true);
});

test('exclut de la découverte IA les annonces sans besoin explicite', async () => {
  const { discoverSemanticSwapMatches } = await import('../src/services/semantic-matching-provider.js');
  const listings = [
    { id: 'mine', ownerUserId: 'u1', status: 'PUBLISHED', title: 'Pommes de terre', description: 'Description de mes pommes de terre.' },
    { id: 'other', ownerUserId: 'u2', status: 'PUBLISHED', title: 'Viande', wantedTitle: 'Pommes de terre' }
  ];
  let submitted = [];
  const result = await discoverSemanticSwapMatches({
    listings, userId: 'u1',
    embed: async texts => { submitted = texts; return texts.map(() => [1, 0]); }
  });
  assert.deepEqual(result.directMatches, []);
  assert.deepEqual(result.circularChains, []);
  assert.equal(result.excludedWithoutExplicitNeed, 1);
  assert.deepEqual(submitted, []);
});

test('la découverte IA conserve les besoins explicites et exige un consentement ultérieur', async () => {
  const { discoverSemanticSwapMatches } = await import('../src/services/semantic-matching-provider.js');
  const listings = [
    { id: 'mine', ownerUserId: 'u1', status: 'PUBLISHED', title: 'Pommes de terre', wantedTitle: 'Viande' },
    { id: 'other', ownerUserId: 'u2', status: 'PUBLISHED', title: 'Viande', wantedTitle: 'Pommes de terre' }
  ];
  const result = await discoverSemanticSwapMatches({
    listings, userId: 'u1',
    embed: async texts => texts.map(text => /viande/i.test(text) ? [1, 0] : [0, 1])
  });
  assert.equal(result.directMatches.length, 1);
  assert.equal(result.directMatches[0].consentRequired, true);
});


test('expose les deux compatibilités directionnelles d’un échange direct', async () => {
  const { discoverSemanticSwapMatches } = await import('../src/services/semantic-matching-provider.js');
  const listings = [
    { id: 'a', ownerUserId: 'u1', status: 'PUBLISHED', title: 'Pommes de terre', wantedTitle: 'Viande' },
    { id: 'b', ownerUserId: 'u2', status: 'PUBLISHED', title: 'Viande', wantedTitle: 'Pommes de terre' }
  ];
  const result = await discoverSemanticSwapMatches({
    listings, userId: 'u1',
    embed: async texts => texts.map(text => /viande/i.test(text) ? [1, 0] : [0, 1])
  });
  const match = result.directMatches[0];
  assert.equal(match.directionalScores.length, 2);
  assert.deepEqual(match.directionalScores.map(item => item.score), [100, 100]);
  assert.equal(match.weakestLinkScore, 100);
});

test('expose le score de chaque maillon d’une chaîne circulaire', async () => {
  const { discoverSemanticSwapMatches } = await import('../src/services/semantic-matching-provider.js');
  const listings = [
    { id: 'a', ownerUserId: 'u1', status: 'PUBLISHED', title: 'A', wantedTitle: 'B' },
    { id: 'b', ownerUserId: 'u2', status: 'PUBLISHED', title: 'B', wantedTitle: 'C' },
    { id: 'c', ownerUserId: 'u3', status: 'PUBLISHED', title: 'C', wantedTitle: 'A' }
  ];
  const result = await discoverSemanticSwapMatches({
    listings, userId: 'u1', threshold: 0.5,
    embed: async texts => texts.map(() => [1, 0])
  });
  const chain = result.circularChains.find(item => item.listings.length === 3);
  assert.equal(chain.directionalScores.length, 3);
  assert.equal(chain.weakestLinkScore, 100);
  assert.deepEqual(chain.directionalScores.map(item => item.fromListingId), chain.listings);
});

test('répartit le bassin sémantique entre les membres avant de reprendre leurs annonces suivantes', async () => {
  const { discoverSemanticSwapMatches } = await import('../src/services/semantic-matching-provider.js');
  const listings = [
    { id: 'mine-1', ownerUserId: 'u1', status: 'PUBLISHED', title: 'Offre 1', wantedTitle: 'Besoin' },
    { id: 'mine-2', ownerUserId: 'u1', status: 'PUBLISHED', title: 'Offre 2', wantedTitle: 'Besoin' },
    ...Array.from({ length: 4 }, (_, index) => ({ id: `a-${index}`, ownerUserId: 'u2', status: 'PUBLISHED', title: `A ${index}`, wantedTitle: 'Besoin' })),
    ...Array.from({ length: 2 }, (_, index) => ({ id: `b-${index}`, ownerUserId: 'u3', status: 'PUBLISHED', title: `B ${index}`, wantedTitle: 'Besoin' })),
    { id: 'c-0', ownerUserId: 'u4', status: 'PUBLISHED', title: 'C 0', wantedTitle: 'Besoin' }
  ];
  let submitted = [];
  const result = await discoverSemanticSwapMatches({
    listings, userId: 'u1', maxListings: 8,
    embed: async texts => { submitted = texts; return texts.map(() => [1, 0]); }
  });
  assert.equal(result.semanticCandidatePoolSize, 8);
  assert.equal(result.selectedOwnListings, 2);
  assert.equal(result.selectedOtherListings, 6);
  assert.ok(['A 0', 'B 0', 'C 0'].every(text => submitted.includes(text)));
  assert.equal(new Set(submitted).size, submitted.length);
  assert.equal(result.candidatePoolTruncated, true);
});

test('le plafond sémantique par défaut est élargi à 240 annonces', async () => {
  const { discoverSemanticSwapMatches } = await import('../src/services/semantic-matching-provider.js');
  const listings = [
    { id: 'mine', ownerUserId: 'u1', status: 'PUBLISHED', title: 'Offre', wantedTitle: 'Besoin' },
    ...Array.from({ length: 250 }, (_, index) => ({ id: `other-${index}`, ownerUserId: `u${index + 2}`, status: 'PUBLISHED', title: `Autre ${index}`, wantedTitle: 'Besoin' }))
  ];
  const result = await discoverSemanticSwapMatches({ listings, userId: 'u1', embed: async texts => texts.map(() => [1, 0]) });
  assert.equal(result.semanticCandidatePoolSize, 240);
  assert.equal(result.candidatePoolLimit, 240);
  assert.equal(result.selectedOwnListings, 1);
  assert.equal(result.selectedOtherListings, 239);
  assert.equal(result.candidatePoolTruncated, true);
});

test('les voisins d’une chaîne privilégient les membres distincts plutôt que plusieurs annonces du même membre', async () => {
  const { discoverSemanticSwapMatches } = await import('../src/services/semantic-matching-provider.js');
  const listings = [
    { id: 'mine', ownerUserId: 'u1', status: 'PUBLISHED', title: 'Offre A', wantedTitle: 'Besoin B' },
    { id: 'b-1', ownerUserId: 'u2', status: 'PUBLISHED', title: 'B1', wantedTitle: 'Besoin C' },
    { id: 'b-2', ownerUserId: 'u2', status: 'PUBLISHED', title: 'B2', wantedTitle: 'Besoin C' },
    { id: 'b-3', ownerUserId: 'u2', status: 'PUBLISHED', title: 'B3', wantedTitle: 'Besoin C' },
    { id: 'c-1', ownerUserId: 'u3', status: 'PUBLISHED', title: 'C1', wantedTitle: 'Besoin A' },
    { id: 'd-1', ownerUserId: 'u4', status: 'PUBLISHED', title: 'D1', wantedTitle: 'Besoin A' }
  ];
  const result = await discoverSemanticSwapMatches({
    listings, userId: 'u1', threshold: 0.5, maxNeighborsPerListing: 2,
    embed: async texts => texts.map(() => [1, 0])
  });
  assert.ok(result.circularChains.some(chain => chain.participantIds.includes('u3')));
  assert.ok(result.circularChains.every(chain => new Set(chain.participantIds).size === chain.participantIds.length));
});

test('identifie explicitement le maillon le plus faible d’une chaîne circulaire', async () => {
  const { discoverSemanticSwapMatches } = await import('../src/services/semantic-matching-provider.js');
  const listings = [
    { id: 'a', ownerUserId: 'u1', status: 'PUBLISHED', title: 'A', wantedTitle: 'B' },
    { id: 'b', ownerUserId: 'u2', status: 'PUBLISHED', title: 'B', wantedTitle: 'C' },
    { id: 'c', ownerUserId: 'u3', status: 'PUBLISHED', title: 'C', wantedTitle: 'A' }
  ];
  const result = await discoverSemanticSwapMatches({
    listings, userId: 'u1', threshold: 0.5,
    embed: async texts => texts.map(text => text === 'C' ? [0.8, 0.6] : [1, 0])
  });
  const chain = result.circularChains.find(item => item.listings.length === 3 && item.weakestLinkScore < 100);
  assert.ok(chain);
  assert.ok(chain.weakestLink);
  assert.equal(chain.weakestLink.score, chain.weakestLinkScore);
  assert.ok(chain.directionalScores.some(edge => edge.fromListingId === chain.weakestLink.fromListingId && edge.toListingId === chain.weakestLink.toListingId));
});


test('la découverte sémantique ignore les identifiants d’annonce dupliqués', async () => {
  const { discoverSemanticSwapMatches } = await import('../src/services/semantic-matching-provider.js');
  const listings = [
    { id: 'a', ownerUserId: 'u1', status: 'PUBLISHED', title: 'Pommes de terre', wantedTitle: 'Viande' },
    { id: 'b', ownerUserId: 'u2', status: 'PUBLISHED', title: 'Viande', wantedTitle: 'Pommes de terre' },
    { id: 'b', ownerUserId: 'u3', status: 'PUBLISHED', title: 'Guitare', wantedTitle: 'Pommes de terre' }
  ];
  const result = await discoverSemanticSwapMatches({
    listings, userId: 'u1',
    embed: async texts => texts.map(text => /viande/i.test(text) ? [1, 0] : [0, 1])
  });
  assert.equal(result.semanticCandidatePoolSize, 2);
  assert.deepEqual(result.directMatches.map(match => match.listings), [['a', 'b']]);
  assert.deepEqual(result.directMatches[0].participantIds, ['u1', 'u2']);
});

test('la découverte sémantique retire les coordonnées de contact avant l’envoi au fournisseur', async () => {
  const { discoverSemanticSwapMatches } = await import('../src/services/semantic-matching-provider.js');
  const listings = [
    { id: 'a', ownerUserId: 'u1', status: 'PUBLISHED', title: 'Vélo', offerDescription: 'Très bon état, contact test@example.com +212 612 345 678 https://example.com', wantedTitle: 'Livres' },
    { id: 'b', ownerUserId: 'u2', status: 'PUBLISHED', title: 'Livres', wantedTitle: 'Vélo' }
  ];
  let submitted = [];
  await discoverSemanticSwapMatches({
    listings, userId: 'u1',
    embed: async texts => { submitted = texts; return texts.map(text => /livres/i.test(text) ? [1, 0] : [0, 1]); }
  });
  const payload = submitted.join(' ');
  assert.equal(payload.includes('test@example.com'), false);
  assert.equal(payload.includes('+212 612 345 678'), false);
  assert.equal(payload.includes('https://example.com'), false);
  assert.ok(payload.includes('Très bon état'));
});

test('la découverte sémantique n’envoie chaque texte identique qu’une seule fois au fournisseur', async () => {
  const { discoverSemanticSwapMatches } = await import('../src/services/semantic-matching-provider.js');
  const listings = [
    { id: 'a', ownerUserId: 'u1', status: 'PUBLISHED', title: 'Vélo', wantedTitle: 'Livres' },
    { id: 'b', ownerUserId: 'u2', status: 'PUBLISHED', title: 'Vélo', wantedTitle: 'Livres' },
    { id: 'c', ownerUserId: 'u3', status: 'PUBLISHED', title: 'Vélo', wantedTitle: 'Livres' }
  ];
  let submitted = [];
  await discoverSemanticSwapMatches({
    listings, userId: 'u1',
    embed: async texts => { submitted = texts; return texts.map(text => /livres/i.test(text) ? [1, 0] : [0, 1]); }
  });
  assert.deepEqual(submitted, ['Vélo', 'Livres']);
});

test('exclut les annonces dont l’offre est vide après nettoyage des données personnelles', async () => {
  const { discoverSemanticSwapMatches } = await import('../src/services/semantic-matching-provider.js');
  const listings = [
    { id: 'mine', ownerUserId: 'u1', status: 'PUBLISHED', title: '', category: '', offerDescription: 'test@example.com', wantedTitle: 'Livres' },
    { id: 'other', ownerUserId: 'u2', status: 'PUBLISHED', title: 'Livres', wantedTitle: 'Vélo' }
  ];
  let called = false;
  const result = await discoverSemanticSwapMatches({
    listings, userId: 'u1',
    embed: async texts => { called = true; return texts.map(() => [1, 0]); }
  });
  assert.equal(called, false);
  assert.equal(result.directMatches.length, 0);
  assert.equal(result.circularChains.length, 0);
  assert.equal(result.excludedWithoutUsableOffer, 1);
});

test('ne transmet jamais de chaîne vide au fournisseur après filtrage sémantique', async () => {
  const { discoverSemanticSwapMatches } = await import('../src/services/semantic-matching-provider.js');
  const listings = [
    { id: 'mine', ownerUserId: 'u1', status: 'PUBLISHED', title: 'Vélo', wantedTitle: 'Livres' },
    { id: 'other', ownerUserId: 'u2', status: 'PUBLISHED', title: 'Livres', wantedTitle: 'Vélo' }
  ];
  let submitted = [];
  await discoverSemanticSwapMatches({
    listings, userId: 'u1',
    embed: async texts => { submitted = texts; return texts.map(text => /livres/i.test(text) ? [1, 0] : [0, 1]); }
  });
  assert.ok(submitted.length > 0);
  assert.ok(submitted.every(text => typeof text === 'string' && text.trim().length > 0));
});

test('la découverte IA refuse une simple proximité sémantique à sens unique', async () => {
  const { discoverSemanticSwapMatches } = await import('../src/services/semantic-matching-provider.js');
  const listings = [
    { id: 'bike', ownerUserId: 'u1', status: 'PUBLISHED', listingMode: 'EXCHANGE', title: 'Vélo', wantedTitle: 'Ordinateur' },
    { id: 'computer', ownerUserId: 'u2', status: 'PUBLISHED', listingMode: 'EXCHANGE', title: 'Ordinateur', wantedTitle: 'Téléphone' }
  ];
  const vectorFor = text => {
    const value = text.toLocaleLowerCase('fr');
    if (value.includes('ordinateur')) return [1, 0, 0];
    if (value.includes('téléphone')) return [0, 1, 0];
    if (value.includes('vélo')) return [0, 0, 1];
    return [0, 0, 1];
  };
  const result = await discoverSemanticSwapMatches({
    listings, userId: 'u1', threshold: 0.72,
    embed: async texts => texts.map(vectorFor)
  });
  assert.deepEqual(result.directMatches, []);
  assert.deepEqual(result.circularChains, []);
});


test('SWAP sémantique ne dépasse jamais quatre participants même si huit sont demandés', async () => {
  const { discoverSemanticSwapMatches } = await import('../src/services/semantic-matching-provider.js');
  const labels = ['A', 'B', 'C', 'D', 'E'];
  const listings = labels.map((label, index) => ({
    id: label.toLowerCase(), ownerUserId: `u${index + 1}`, status: 'PUBLISHED',
    title: `Offre ${label}`, wantedTitle: `Besoin ${labels[(index + 1) % labels.length]}`
  }));
  const vectorFor = text => {
    const label = text.match(/(?:Offre|Besoin) ([A-H])/i)?.[1]?.toUpperCase();
    const vector = Array(5).fill(0);
    if (label) vector[labels.indexOf(label)] = 1;
    return vector;
  };
  const result = await discoverSemanticSwapMatches({
    listings, userId: 'u1', maxChainSize: 8, threshold: 0.99,
    embed: async texts => texts.map(vectorFor)
  });
  assert.equal(result.maxChainSize, 4);
  assert.equal(result.circularChains.some(item => item.participantIds.length > 4), false);
  assert.ok(result.pathExpansions <= result.expansionLimit);
});

test('retourne les limites de recherche même lorsque le compte ne possède aucune annonce éligible', async () => {
  const { discoverSemanticSwapMatches } = await import('../src/services/semantic-matching-provider.js');
  const result = await discoverSemanticSwapMatches({
    listings: [{ id: 'other', ownerUserId: 'u2', status: 'PUBLISHED', title: 'Livres', wantedTitle: 'Vélo' }],
    userId: 'u1', embed: async texts => texts.map(() => [1, 0]), maxChainSize: 6, maxPathExpansions: 300
  });
  assert.deepEqual(result.directMatches, []);
  assert.deepEqual(result.circularChains, []);
  assert.equal(result.pathExpansions, 0);
  assert.equal(result.searchTruncated, false);
  assert.equal(result.expansionLimit, 300);
  assert.equal(result.maxChainSize, 4);
  assert.equal(result.neighborLimit, 12);
});

test('le reclassement IA conserve la priorité au maillon le plus faible des chaînes', async () => {
  const listings = ['a','b','c','d','e','f'].map(id => ({
    id, title: `Bien ${id}`, wantedTitle: `Besoin ${id}`
  }));
  const chain = (ids, scores) => ({
    type: 'CIRCULAR', listings: ids, participantIds: ids,
    score: Math.round(Math.min(...scores) * 0.7 + scores.reduce((a, b) => a + b, 0) / scores.length * 0.3),
    directionalScores: ids.map((id, index) => ({
      fromListingId: id, toListingId: ids[(index + 1) % ids.length], score: scores[index]
    })),
    weakestLinkScore: Math.min(...scores), reasons: [], consentRequired: true
  });
  const matches = {
    directMatches: [],
    circularChains: [chain(['a','b','c'], [95,95,25]), chain(['d','e','f'], [70,70,70])]
  };
  const result = await rerankSwapMatchesSemantically({
    matches, listings, embed: async texts => texts.map(() => [1, 0])
  });
  assert.deepEqual(result.circularChains[0].listings, ['d','e','f']);
  const weak = result.circularChains.find(item => item.listings[0] === 'a');
  assert.equal(weak.weakestLinkScore, 66);
  assert.equal(weak.weakestLink.score, 66);
  assert.equal(weak.directionalScores.length, 3);
  assert.equal(weak.rankingMethod, 'EMBEDDINGS_RERANKED');
});


test('priorise les annonces personnelles avec offre et besoin les mieux renseignés dans le pool IA', async () => {
  const { discoverSemanticSwapMatches } = await import('../src/services/semantic-matching-provider.js');
  const listings = [
    { id: 'mine-a', ownerUserId: 'u1', status: 'PUBLISHED', title: 'Offre A', wantedTitle: 'Besoin A' },
    { id: 'mine-b', ownerUserId: 'u1', status: 'PUBLISHED', title: 'Offre B', wantedTitle: 'Besoin B' },
    { id: 'mine-c', ownerUserId: 'u1', status: 'PUBLISHED', title: 'Offre C', wantedTitle: 'Besoin C' },
    { id: 'mine-complete', ownerUserId: 'u1', status: 'PUBLISHED', title: 'Offre complète', category: 'Maison', offerDescription: 'Détails précis', wantedTitle: 'Besoin précis', wantedDescription: 'Description du besoin' },
    { id: 'other', ownerUserId: 'u2', status: 'PUBLISHED', title: 'Partenaire', wantedTitle: 'Offre complète' }
  ];
  let submitted = [];
  await discoverSemanticSwapMatches({
    listings, userId: 'u1', maxListings: 9,
    embed: async texts => { submitted = texts; return texts.map(() => [1, 0]); }
  });
  assert.ok(submitted.some(text => text.includes('Offre complète')));
  assert.ok(!submitted.some(text => text.includes('Offre C')));
});

test('dans le pool limité, privilégie la meilleure annonce de chaque autre membre avant les doublons', async () => {
  const { discoverSemanticSwapMatches } = await import('../src/services/semantic-matching-provider.js');
  const listings = [
    { id: 'mine', ownerUserId: 'u1', status: 'PUBLISHED', title: 'Mon offre', wantedTitle: 'Besoin partenaire' },
    { id: 'partner-basic', ownerUserId: 'u2', status: 'PUBLISHED', title: 'Annonce basique', wantedTitle: 'Mon offre' },
    { id: 'partner-complete', ownerUserId: 'u2', status: 'PUBLISHED', title: 'Annonce complète', category: 'Loisirs', offerDescription: 'Détails', wantedTitle: 'Mon offre', wantedDescription: 'Besoin détaillé' },
    { id: 'other-owner', ownerUserId: 'u3', status: 'PUBLISHED', title: 'Autre membre', wantedTitle: 'Mon offre' }
  ];
  let submitted = [];
  const result = await discoverSemanticSwapMatches({
    listings, userId: 'u1', maxListings: 3,
    embed: async texts => { submitted = texts; return texts.map(() => [1, 0]); }
  });
  assert.equal(result.semanticCandidatePoolSize, 3);
  assert.ok(submitted.some(text => text.includes('Annonce complète')));
  assert.ok(!submitted.some(text => text.includes('Annonce basique')));
  assert.ok(submitted.some(text => text.includes('Autre membre')));
});

test('le classement de complétude du pool IA reste déterministe en cas d’égalité', async () => {
  const { discoverSemanticSwapMatches } = await import('../src/services/semantic-matching-provider.js');
  const listings = [
    { id: 'mine-z', ownerUserId: 'u1', status: 'PUBLISHED', title: 'Offre Z', wantedTitle: 'Besoin' },
    { id: 'mine-a', ownerUserId: 'u1', status: 'PUBLISHED', title: 'Offre A', wantedTitle: 'Besoin' },
    { id: 'other', ownerUserId: 'u2', status: 'PUBLISHED', title: 'Partenaire', wantedTitle: 'Besoin' }
  ];
  let submitted = [];
  await discoverSemanticSwapMatches({
    listings, userId: 'u1', maxListings: 2,
    embed: async texts => { submitted = texts; return texts.map(() => [1, 0]); }
  });
  assert.ok(submitted.some(text => text.includes('Offre A')));
  assert.ok(!submitted.some(text => text.includes('Offre Z')));
});


test('la découverte sémantique plafonne strictement les chaînes à quatre participants', async () => {
  const { discoverSemanticSwapMatches } = await import('../src/services/semantic-matching-provider.js');
  const goods = ['Vélo', 'Ordinateur', 'Guitare', 'Appareil photo', 'Téléphone'];
  const listings = goods.map((good, index) => ({
    id: `member-${index + 1}`,
    ownerUserId: `u${index + 1}`,
    status: 'PUBLISHED',
    listingMode: 'EXCHANGE',
    title: good,
    wantedTitle: goods[(index + 1) % goods.length]
  }));
  const result = await discoverSemanticSwapMatches({
    listings,
    userId: 'u1',
    maxChainSize: 8,
    threshold: 0.5,
    embed: async texts => texts.map(() => [1, 0])
  });
  assert.equal(result.maxChainSize, 4);
  assert.ok(result.circularChains.length > 0);
  assert.ok(result.circularChains.every(chain =>
    chain.participantIds.length <= 4 &&
    chain.listings.length <= 4 &&
    new Set(chain.participantIds).size === chain.participantIds.length
  ));
});

test('la découverte SWAP réutilise le magasin persistant sans rappeler directement le fournisseur', async () => {
  const { discoverSemanticSwapMatches } = await import('../src/services/semantic-matching-provider.js');
  const listings = [
    { id:'mine', ownerUserId:'u1', status:'PUBLISHED', listingMode:'EXCHANGE', title:'Vélo', wantedTitle:'Ordinateur' },
    { id:'other', ownerUserId:'u2', status:'PUBLISHED', listingMode:'EXCHANGE', title:'Ordinateur', wantedTitle:'Vélo' }
  ];
  let storedItems = [];
  const embeddingStore = {
    async getOrCreateForListings(items) {
      storedItems = items;
      return new Map(items.map(item => [item.id, {offer:[1,0], need:[1,0]}]));
    }
  };
  const result = await discoverSemanticSwapMatches({
    listings, userId:'u1', embeddingStore,
    embed: async () => { throw new Error('DIRECT_PROVIDER_CALL_NOT_EXPECTED'); }
  });
  assert.equal(storedItems.length, 2);
  assert.equal(storedItems[0].offerText, 'Vélo. ');
  assert.ok(result.directMatches.length > 0);
});
