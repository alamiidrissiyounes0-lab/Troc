import test from 'node:test';
import assert from 'node:assert/strict';
import { EventEmitter } from 'node:events';
import { createHandler } from '../src/http/app.js';
import { createAuthService } from '../src/security/auth-service.js';
import { createMemoryRepository } from '../src/repositories/memory-repository.js';

function call(handler, { method = 'GET', url = '/', body, cookie } = {}) {
  const req = new EventEmitter(); req.method = method; req.url = url;
  req.headers = { host: 'localhost', origin: 'http://localhost', ...(cookie ? { cookie } : {}) };
  req.setEncoding = () => {};
  const res = { writeHead(status, headers = {}) { this.status = status; this.headers = headers; }, end(data) { this.body = data; } };
  const pending = handler(req, res);
  setImmediate(() => { if (body !== undefined) req.emit('data', JSON.stringify(body)); req.emit('end'); });
  return pending.then(() => ({ status: res.status, headers: res.headers, body: res.body ? JSON.parse(res.body) : null }));
}

test('route authentifiée retourne les suggestions directes sans créer d’échange', async () => {
  const repository = createMemoryRepository(); const auth = createAuthService({ repository }); const handler = createHandler({ repository, authService: auth });
  async function member(email) {
    await call(handler, { method: 'POST', url: '/api/v1/auth/register', body: { email, password: 'LongPassword!2026' } });
    const login = await call(handler, { method: 'POST', url: '/api/v1/auth/login', body: { email, password: 'LongPassword!2026' } });
    return login.headers['set-cookie'].split(';')[0];
  }
  const cookieA = await member('swap-a@example.test'); const cookieB = await member('swap-b@example.test');
  async function publish(cookie, title, description) {
    const result = await call(handler, { method: 'POST', url: '/api/v1/listings', cookie, body: { listingType: 'GOODS', title, description, category: 'Sport', city: 'Casablanca' } });
    assert.equal(result.status, 201); return result.body.listing;
  }
  await publish(cookieA, 'Vélo adulte', 'Je cherche un ordinateur portable en bon état.');
  await publish(cookieB, 'Ordinateur portable', 'Je cherche un vélo adulte pour mes déplacements.');
  const response = await call(handler, { url: '/api/v1/swaps/matches', cookie: cookieA });
  assert.equal(response.status, 200);
  assert.equal(response.body.source, 'DETERMINISTIC_HEURISTIC');
  assert.equal(response.body.directMatches.length, 1);
  assert.equal(response.body.listingPoolSize, 2);
  assert.equal(response.body.listingPoolLimit, 500);
  assert.equal(response.body.listingPoolTruncated, false);
  const direct = response.body.directMatches[0];
  assert.equal(direct.listingDetails.length, 2);
  assert.ok(response.body.checkedAt);
  assert.equal(response.body.freshnessPolicyDays, 30);
  for (const item of direct.listingDetails) {
    assert.ok(['RECENT', 'CHECK_WITH_OWNER', 'UNKNOWN'].includes(item.freshness));
    assert.ok(Object.hasOwn(item, 'lastUpdatedAt'));
  }
  assert.deepEqual(direct.listingDetails.map(item => item.title).sort(), ['Ordinateur portable', 'Vélo adulte']);
  for (const item of direct.listingDetails) {
    assert.ok(item.ownerUserId);
    assert.equal(Object.hasOwn(item, 'description'), false);
    assert.equal(Object.hasOwn(item, 'email'), false);
    assert.equal(Object.hasOwn(item, 'phone'), false);
  }
  assert.equal((await repository.listExchanges()).length, 0);
});

test('route de suggestions exige une authentification', async () => {
  const repository = createMemoryRepository(); const handler = createHandler({ repository, authService: createAuthService({ repository }) });
  const response = await call(handler, { url: '/api/v1/swaps/matches' });
  assert.equal(response.status, 401);
});

test('la route active le reclassement IA uniquement lorsqu’un fournisseur est injecté', async () => {
  const repository = createMemoryRepository(); const auth = createAuthService({ repository });
  const semanticEmbedder = async texts => texts.map(text => text.toLowerCase().includes('ordinateur') ? [1, 0] : [0, 1]);
  const handler = createHandler({ repository, authService: auth, semanticEmbedder });
  async function member(email) {
    await call(handler, { method: 'POST', url: '/api/v1/auth/register', body: { email, password: 'LongPassword!2026' } });
    const login = await call(handler, { method: 'POST', url: '/api/v1/auth/login', body: { email, password: 'LongPassword!2026' } });
    return login.headers['set-cookie'].split(';')[0];
  }
  const cookieA = await member('semantic-a@example.test'); const cookieB = await member('semantic-b@example.test');
  await call(handler, { method: 'POST', url: '/api/v1/listings', cookie: cookieA, body: { listingType: 'GOODS', title: 'Vélo', description: 'Je cherche un ordinateur portable.', category: 'Sport', city: 'Casablanca' } });
  await call(handler, { method: 'POST', url: '/api/v1/listings', cookie: cookieB, body: { listingType: 'GOODS', title: 'Ordinateur portable', description: 'Je cherche un vélo.', category: 'Informatique', city: 'Casablanca' } });
  const response = await call(handler, { url: '/api/v1/swaps/matches', cookie: cookieA });
  assert.equal(response.status, 200);
  assert.equal(response.body.source, 'HYBRID_SEMANTIC_DISCOVERY');
  assert.equal(response.body.semanticStatus, 'ACTIVE');
  assert.equal(response.body.directMatches[0].rankingMethod, 'DETERMINISTIC_HEURISTIC');
  assert.ok(response.body.semanticCandidatePoolSize >= 2);
  assert.equal(response.body.excludedWithoutExplicitNeed, 0);
  assert.equal(response.body.excludedWithoutUsableOffer, 0);
});

test('la route SWAP découvre par IA une compatibilité conceptuelle absente des mots-clés', async () => {
  const repository = createMemoryRepository(); const auth = createAuthService({ repository });
  const submitted = [];
  const semanticEmbedder = async texts => {
    submitted.push(...texts);
    return texts.map(text => /viande|produits carnés/i.test(text) ? [1, 0] : [0, 1]);
  };
  const handler = createHandler({ repository, authService: auth, semanticEmbedder });
  async function member(email) {
    await call(handler, { method: 'POST', url: '/api/v1/auth/register', body: { email, password: 'LongPassword!2026' } });
    const login = await call(handler, { method: 'POST', url: '/api/v1/auth/login', body: { email, password: 'LongPassword!2026' } });
    return login.headers['set-cookie'].split(';')[0];
  }
  const cookieA = await member('semantic-concept-a@example.test');
  const cookieB = await member('semantic-concept-b@example.test');
  const first = await call(handler, { method: 'POST', url: '/api/v1/listings', cookie: cookieA, body: {
    listingType: 'GOODS', title: 'Tubercules frais', description: 'Je cherche des produits carnés.', category: 'Divers', city: 'Casablanca'
  } });
  const second = await call(handler, { method: 'POST', url: '/api/v1/listings', cookie: cookieB, body: {
    listingType: 'GOODS', title: 'Viande rouge', description: 'Je cherche des légumes racines.', category: 'Divers', city: 'Casablanca'
  } });
  assert.equal(first.status, 201);
  assert.equal(second.status, 201);
  const response = await call(handler, { url: '/api/v1/swaps/matches', cookie: cookieA });
  assert.equal(response.status, 200);
  assert.equal(response.body.source, 'HYBRID_SEMANTIC_DISCOVERY');
  assert.equal(response.body.semanticStatus, 'ACTIVE');
  assert.equal(response.body.directMatches.length, 1);
  const match = response.body.directMatches[0];
  assert.equal(match.rankingMethod, 'SEMANTIC_CANDIDATE_DISCOVERY');
  assert.deepEqual(match.listings, [first.body.listing.id, second.body.listing.id]);
  assert.equal(match.consentRequired, true);
  assert.equal((await repository.listExchanges()).length, 0);
  assert.ok(submitted.some(text => /tubercules/i.test(text)));
  assert.ok(submitted.some(text => /produits carnés/i.test(text)));
  assert.ok(submitted.some(text => /viande rouge/i.test(text)));
  assert.ok(submitted.some(text => /légumes racines/i.test(text)));
});

test('retours SWAP privés influencent les suggestions et peuvent être retirés', async () => {
  const repository = createMemoryRepository(); const auth = createAuthService({ repository }); const handler = createHandler({ repository, authService: auth });
  async function member(email) {
    await call(handler, { method: 'POST', url: '/api/v1/auth/register', body: { email, password: 'LongPassword!2026' } });
    const login = await call(handler, { method: 'POST', url: '/api/v1/auth/login', body: { email, password: 'LongPassword!2026' } });
    return login.headers['set-cookie'].split(';')[0];
  }
  const cookieA = await member('swap-feedback-a@example.test'); const cookieB = await member('swap-feedback-b@example.test');
  await call(handler, { method: 'POST', url: '/api/v1/listings', cookie: cookieA, body: { listingType: 'GOODS', title: 'Vélo adulte', description: 'Je cherche un ordinateur portable.', category: 'Sport', city: 'Casablanca' } });
  const other = await call(handler, { method: 'POST', url: '/api/v1/listings', cookie: cookieB, body: { listingType: 'GOODS', title: 'Ordinateur portable', description: 'Je cherche un vélo adulte.', category: 'Informatique', city: 'Casablanca' } });
  const listingId = other.body.listing.id;
  const initial = await call(handler, { url: '/api/v1/swaps/matches', cookie: cookieA });
  assert.equal(initial.body.directMatches.length, 1);
  assert.equal(initial.body.feedbackApplied, true);
  const baselineScore = initial.body.directMatches[0].score;
  const negative = await call(handler, { method: 'POST', url: '/api/v1/swaps/feedback', cookie: cookieA, body: { listingId, feedback: 'NOT_INTERESTED' } });
  assert.equal(negative.status, 200);
  const withPreference = await call(handler, { url: '/api/v1/swaps/matches', cookie: cookieA });
  assert.equal(withPreference.body.directMatches[0].listingDetails.find(item => item.id === listingId).memberFeedback, 'NOT_INTERESTED');
  const downranked = await call(handler, { url: '/api/v1/swaps/matches', cookie: cookieA });
  assert.ok(downranked.body.directMatches[0].score < baselineScore);
  const positive = await call(handler, { method: 'POST', url: '/api/v1/swaps/feedback', cookie: cookieA, body: { listingId, feedback: 'INTERESTED' } });
  assert.equal(positive.status, 200);
  const promoted = await call(handler, { url: '/api/v1/swaps/matches', cookie: cookieA });
  assert.ok(promoted.body.directMatches[0].score > baselineScore);
  const saved = await call(handler, { method: 'POST', url: '/api/v1/swaps/feedback', cookie: cookieA, body: { listingId, feedback: 'HIDE_LISTING' } });
  assert.equal(saved.status, 200);
  const hidden = await call(handler, { url: '/api/v1/swaps/matches', cookie: cookieA });
  assert.equal(hidden.body.directMatches.length, 0);
  assert.equal(hidden.body.hiddenFeedbackListings[0].id, listingId);
  const removed = await call(handler, { method: 'DELETE', url: `/api/v1/swaps/feedback/${listingId}`, cookie: cookieA });
  assert.deepEqual(removed.body, { removed: true });
  const restored = await call(handler, { url: '/api/v1/swaps/matches', cookie: cookieA });
  assert.equal(restored.body.directMatches.length, 1);
  const ownListingId = initial.body.directMatches[0].listings[0];
  const ownFeedback = await call(handler, { method: 'POST', url: '/api/v1/swaps/feedback', cookie: cookieA, body: { listingId: ownListingId, feedback: 'INTERESTED' } });
  assert.equal(ownFeedback.status, 404);
});


test('les détails des chaînes circulaires exposent le même retour membre que les swaps directs', async () => {
  const repository = createMemoryRepository(); const auth = createAuthService({ repository }); const handler = createHandler({ repository, authService: auth });
  async function member(email) {
    await call(handler, { method: 'POST', url: '/api/v1/auth/register', body: { email, password: 'LongPassword!2026' } });
    const login = await call(handler, { method: 'POST', url: '/api/v1/auth/login', body: { email, password: 'LongPassword!2026' } });
    return login.headers['set-cookie'].split(';')[0];
  }
  const a = await member('chain-detail-a@example.test');
  const b = await member('chain-detail-b@example.test');
  const c = await member('chain-detail-c@example.test');
  async function publish(cookie, title, description) {
    const result = await call(handler, { method: 'POST', url: '/api/v1/listings', cookie, body: { listingType: 'GOODS', title, description, category: 'Divers', city: 'Casablanca' } });
    assert.equal(result.status, 201); return result.body.listing;
  }
  await publish(a, 'Vélo', 'Je cherche un ordinateur portable.');
  const bListing = await publish(b, 'Ordinateur portable', 'Je cherche une guitare.');
  await publish(c, 'Guitare', 'Je cherche un vélo.');
  const feedback = await call(handler, { method: 'POST', url: '/api/v1/swaps/feedback', cookie: a, body: { listingId: bListing.id, feedback: 'NOT_INTERESTED' } });
  assert.equal(feedback.status, 200);
  const response = await call(handler, { url: '/api/v1/swaps/matches?minScore=25', cookie: a });
  const chain = response.body.circularChains.find(item => item.listings.length === 3 && item.listings.includes(bListing.id));
  assert.ok(chain);
  assert.equal(chain.listingDetails.find(item => item.id === bListing.id).memberFeedback, 'NOT_INTERESTED');
  assert.ok(chain.listingDetails.every(item => Object.hasOwn(item, 'freshness')));
});

test('la limite du pool SWAP distingue exactement 500 annonces de plus de 500', async () => {
  for (const total of [500, 501]) {
    const repository = createMemoryRepository(); const auth = createAuthService({ repository }); const handler = createHandler({ repository, authService: auth });
    await call(handler, { method: 'POST', url: '/api/v1/auth/register', body: { email: `pool-${total}@example.test`, password: 'LongPassword!2026' } });
    const login = await call(handler, { method: 'POST', url: '/api/v1/auth/login', body: { email: `pool-${total}@example.test`, password: 'LongPassword!2026' } });
    const cookie = login.headers['set-cookie'].split(';')[0];
    const rows = Array.from({ length: total }, (_, index) => ({ id: `pool-${index}`, ownerUserId: `other-${index}`, status: 'PUBLISHED', listingMode: 'EXCHANGE', title: `Objet ${index}`, description: 'Recherche autre chose', category: 'Divers', city: 'Casablanca', createdAt: new Date(0).toISOString() }));
    repository.searchListings = async ({ limit = 20, offset = 0 } = {}) => rows.slice(offset, offset + limit);
    const response = await call(handler, { url: '/api/v1/swaps/matches', cookie });
    assert.equal(response.status, 200);
    assert.equal(response.body.listingPoolSize, 500);
    assert.equal(response.body.listingPoolTruncated, total > 500);
  }
});


test('la route SWAP impose un seuil positif même si minScore=0 est demandé', async () => {
  const repository = createMemoryRepository();
  const auth = createAuthService({ repository });
  const handler = createHandler({ repository, authService: auth });
  async function member(email) {
    await call(handler, { method: 'POST', url: '/api/v1/auth/register', body: { email, password: 'LongPassword!2026' } });
    const login = await call(handler, { method: 'POST', url: '/api/v1/auth/login', body: { email, password: 'LongPassword!2026' } });
    return login.headers['set-cookie'].split(';')[0];
  }
  const owner = await member('swap-zero-owner@example.test');
  const other = await member('swap-zero-other@example.test');
  await call(handler, { method: 'POST', url: '/api/v1/listings', cookie: owner, body: {
    listingType: 'GOODS', title: 'Vélo adulte', description: 'Je cherche un ordinateur portable.',
    category: 'Sport', city: 'Casablanca'
  } });
  await call(handler, { method: 'POST', url: '/api/v1/listings', cookie: other, body: {
    listingType: 'GOODS', title: 'Tapis de sport', description: 'Je cherche une table en bois.',
    category: 'Maison', city: 'Casablanca'
  } });
  const response = await call(handler, { url: '/api/v1/swaps/matches?minScore=0', cookie: owner });
  assert.equal(response.status, 200);
  assert.equal(response.body.directMatches.length, 0);
  assert.equal(response.body.circularChains.length, 0);
});
