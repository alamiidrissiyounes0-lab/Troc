import test from 'node:test';
import assert from 'node:assert/strict';
import { findSwapMatches } from '../src/domain/swap-matching.js';

const listing = (id, ownerUserId, title, description, extra = {}) => ({ id, ownerUserId, listingType: 'GOODS', listingMode: 'EXCHANGE', status: 'PUBLISHED', title, description, category: 'Sport', city: 'Casablanca', ...extra });

test('repère une proposition directe réciproquement compatible', () => {
  const listings = [
    listing('a', 'u1', 'Vélo adulte', 'Je cherche un ordinateur portable en bon état.'),
    listing('b', 'u2', 'Ordinateur portable', 'Je cherche un vélo adulte pour mes déplacements.')
  ];
  const result = findSwapMatches({ listings, userId: 'u1' });
  assert.equal(result.directMatches.length, 1);
  assert.equal(result.directMatches[0].type, 'DIRECT');
  assert.equal(result.directMatches[0].consentRequired, true);
});

test('détecte une chaîne circulaire de trois personnes sans répéter de propriétaire', () => {
  const listings = [
    listing('a', 'u1', 'Vélo', 'Je cherche un ordinateur portable.'),
    listing('b', 'u2', 'Ordinateur portable', 'Je cherche une guitare.'),
    listing('c', 'u3', 'Guitare', 'Je cherche un vélo.')
  ];
  const result = findSwapMatches({ listings, userId: 'u1', minScore: 55 });
  assert.ok(result.circularChains.some(chain => chain.participantIds.length === 3));
});

test('exclut les annonces non publiées, dons et prêts', () => {
  const listings = [
    listing('a', 'u1', 'Vélo', 'Je cherche un ordinateur portable.'),
    listing('b', 'u2', 'Ordinateur portable', 'Je cherche un vélo.'),
    listing('c', 'u3', 'Ordinateur portable', 'Je cherche un vélo.', { listingMode: 'DONATION' }),
    listing('d', 'u4', 'Ordinateur portable', 'Je cherche un vélo.', { status: 'ARCHIVED' })
  ];
  const result = findSwapMatches({ listings, userId: 'u1' });
  assert.deepEqual(result.directMatches.map(x => x.listings), [['a', 'b']]);
});

test('ne propose jamais un échange entre deux annonces du même propriétaire', () => {
  const listings = [listing('a', 'u1', 'Vélo', 'Je cherche un ordinateur.'), listing('b', 'u1', 'Ordinateur', 'Je cherche un vélo.')];
  const result = findSwapMatches({ listings, userId: 'u1' });
  assert.equal(result.directMatches.length, 0);
  assert.equal(result.circularChains.length, 0);
});

test('rejette une entrée invalide', () => assert.throws(() => findSwapMatches({ listings: {}, userId: 'u1' }), /INVALID_MATCHING_INPUT/));

test('une chaîne SWAP circulaire utilise exactement une annonce par participant et referme sur l’annonce de départ', () => {
  const listings = [
    listing('a', 'u1', 'Vélo', 'Je cherche un ordinateur portable.'),
    listing('a2', 'u1', 'Télévision', 'Je cherche une guitare.'),
    listing('b', 'u2', 'Ordinateur portable', 'Je cherche une guitare.'),
    listing('c', 'u3', 'Guitare', 'Je cherche un vélo.')
  ];
  const result = findSwapMatches({ listings, userId: 'u1', minScore: 55 });
  const chain = result.circularChains.find(item => item.listings.includes('a') && item.participantIds.length === 3);
  assert.ok(chain, 'la boucle exacte a → b → c → a doit être trouvée');
  assert.deepEqual(chain.listings, ['a', 'b', 'c']);
  assert.deepEqual(chain.participantIds, ['u1', 'u2', 'u3']);
  assert.equal(new Set(chain.participantIds).size, chain.participantIds.length);
  assert.equal(chain.listings.length, chain.participantIds.length);
});

test('SWAP ne ferme pas une chaîne avec une autre annonce du même participant', () => {
  const listings = [
    listing('a', 'u1', 'Vélo', 'Je cherche un ordinateur portable.'),
    listing('a2', 'u1', 'Guitare', 'Je cherche un appareil photo.'),
    listing('b', 'u2', 'Ordinateur portable', 'Je cherche un appareil photo.'),
    listing('c', 'u3', 'Appareil photo', 'Je cherche une guitare.')
  ];
  const result = findSwapMatches({ listings, userId: 'u1', minScore: 55 });
  assert.equal(result.circularChains.some(chain => chain.listings.includes('a') && chain.listings.includes('b') && chain.listings.includes('c')), false);
});

test('SWAP ne crée pas de correspondance sur la seule ville et catégorie', () => {
  const listings = [
    listing('a', 'u1', 'Vélo adulte', 'Je cherche un ordinateur portable.'),
    listing('b', 'u2', 'Tapis de sport', 'Je cherche une table en bois.')
  ];
  const result = findSwapMatches({ listings, userId: 'u1', minScore: 1 });
  assert.equal(result.directMatches.length, 0);
  assert.equal(result.circularChains.length, 0);
});

test('SWAP privilégie le bien recherché et accepte les champs de besoin explicites', () => {
  const listings = [
    listing('a', 'u1', 'Vélo adulte', 'Description générale sans mot-clé utile.', { wantedTitle: 'Ordinateur portable', wantedDescription: 'Portable récent en bon état.' }),
    listing('b', 'u2', 'Ordinateur portable', 'Je cherche un vélo adulte.')
  ];
  const result = findSwapMatches({ listings, userId: 'u1', minScore: 25 });
  assert.equal(result.directMatches.length, 1);
  assert.ok(result.directMatches[0].score >= 25);
  assert.ok(result.directMatches[0].reasons.includes('Le bien proposé correspond à la recherche décrite'));
});

test('une annonce sans besoin textuel exploitable ne reçoit pas un score artificiel', () => {
  const listings = [
    listing('a', 'u1', 'Vélo', ''),
    listing('b', 'u2', 'Ordinateur', '')
  ];
  const result = findSwapMatches({ listings, userId: 'u1', minScore: 1 });
  assert.equal(result.directMatches.length, 0);
});

test('SWAP affiche un écart de valeurs déclarées sans modifier le score ni bloquer le troc', () => {
  const base = [
    listing('a', 'u1', 'Vélo adulte', 'Je cherche un ordinateur portable.'),
    listing('b', 'u2', 'Ordinateur portable', 'Je cherche un vélo adulte.')
  ];
  const withoutValues = findSwapMatches({ listings: base, userId: 'u1' }).directMatches[0];
  const withValues = findSwapMatches({ listings: [
    { ...base[0], estimatedValue: 1000, currency: 'MAD' },
    { ...base[1], estimatedValue: 4000, currency: 'MAD' }
  ], userId: 'u1' }).directMatches[0];
  assert.equal(withValues.score, withoutValues.score);
  assert.equal(withValues.declaredValueComparison.available, true);
  assert.equal(withValues.declaredValueComparison.gapPercent, 75);
  assert.equal(withValues.declaredValueComparison.informationalOnly, true);
});

test('SWAP ne fabrique pas de comparaison lorsque les estimations manquent', () => {
  const result = findSwapMatches({ listings: [
    listing('a', 'u1', 'Vélo adulte', 'Je cherche un ordinateur portable.'),
    listing('b', 'u2', 'Ordinateur portable', 'Je cherche un vélo adulte.', { estimatedValue: 2500 })
  ], userId: 'u1' });
  assert.equal(result.directMatches[0].declaredValueComparison.available, false);
});

test('une chaîne SWAP fournit une comparaison indicative pour chaque maillon sans compensation monétaire', () => {
  const listings = [
    listing('a', 'u1', 'Vélo', 'Je cherche un ordinateur portable.', { estimatedValue: 1000 }),
    listing('b', 'u2', 'Ordinateur portable', 'Je cherche une guitare.', { estimatedValue: 3000 }),
    listing('c', 'u3', 'Guitare', 'Je cherche un vélo.', { estimatedValue: 1500 })
  ];
  const result = findSwapMatches({ listings, userId: 'u1', minScore: 55 });
  const chain = result.circularChains.find(item => item.participantIds.length === 3);
  assert.ok(chain);
  assert.equal(chain.declaredValueComparisons.length, 3);
  assert.ok(chain.declaredValueComparisons.every(item => item.available && item.informationalOnly));
});

test('les chaînes circulaires exposent les scores directionnels et classent d’abord le maillon faible', () => {
  const listings = [
    listing('a', 'u1', 'Vélo', 'Je cherche un ordinateur portable.'),
    listing('b', 'u2', 'Ordinateur portable', 'Je cherche une guitare.'),
    listing('c', 'u3', 'Guitare', 'Je cherche un vélo.')
  ];
  const result = findSwapMatches({ listings, userId: 'u1', minScore: 55 });
  const chain = result.circularChains.find(item => item.participantIds.length === 3);
  assert.ok(chain);
  assert.equal(chain.directionalScores.length, 3);
  assert.equal(chain.weakestLinkScore, Math.min(...chain.directionalScores.map(edge => edge.score)));
  assert.ok(chain.score <= chain.averageScore);
});

test('SWAP conserve les alternatives de cycles orientés différents entre les mêmes participants', () => {
  const listings = [
    listing('a', 'u1', 'Vélo', 'Je cherche un ordinateur ou une guitare.'),
    listing('b', 'u2', 'Ordinateur', 'Je cherche une guitare ou un vélo.'),
    listing('c', 'u3', 'Guitare', 'Je cherche un ordinateur ou un vélo.')
  ];
  const result = findSwapMatches({ listings, userId: 'u1', minScore: 25 });
  const chains = result.circularChains.filter(item => item.participantIds.length === 3);
  assert.ok(chains.length >= 1);
  assert.ok(chains.every(chain => chain.directionalScores.length === chain.listings.length));
});

test('SWAP borne les extensions du moteur déterministe et signale la troncature', () => {
  const listings = [listing('a', 'u1', 'Ordinateur', 'Je cherche un ordinateur.')];
  for (let index = 2; index <= 18; index++) {
    listings.push(listing(`l${index}`, `u${index}`, 'Ordinateur', 'Je cherche un ordinateur.'));
  }
  const result = findSwapMatches({ listings, userId: 'u1', minScore: 1, maxPathExpansions: 100, maxNeighborsPerListing: 12 });
  assert.equal(result.pathExpansions, 100);
  assert.equal(result.neighborLimit, 12);
  assert.equal(result.searchTruncated, true);
});


test('un échange direct exige que les deux besoins soient compatibles', () => {
  const listings = [
    listing('a', 'u1', 'Vélo adulte', 'Je cherche un ordinateur portable.'),
    listing('b', 'u2', 'Ordinateur portable', 'Je cherche une guitare.')
  ];
  const result = findSwapMatches({ listings, userId: 'u1', minScore: 25 });
  assert.equal(result.directMatches.length, 0);
});

test('le graphe SWAP ignore les identifiants d’annonce absents ou dupliqués', () => {
  const listings = [
    listing('a', 'u1', 'Vélo', 'Je cherche un ordinateur.'),
    listing('b', 'u2', 'Ordinateur', 'Je cherche un vélo.'),
    listing('b', 'u3', 'Guitare', 'Je cherche un vélo.'),
    listing('', 'u4', 'Appareil photo', 'Je cherche un vélo.'),
    { ...listing('c', 'u5', 'Livre', 'Je cherche un vélo.'), id: undefined }
  ];
  const result = findSwapMatches({ listings, userId: 'u1' });
  assert.deepEqual(result.directMatches.map(match => match.listings), [['a', 'b']]);
  assert.equal(result.directMatches[0].participantIds[1], 'u2');
});

test('SWAP déterministe accepte une chaîne circulaire de quatre participants', () => {
  const goods = ['Vélo', 'Ordinateur', 'Guitare', 'Appareil photo'];
  const listings = goods.map((good, index) => listing(
    `chain-${index + 1}`,
    `u${index + 1}`,
    good,
    `Je cherche ${goods[(index + 1) % goods.length]}.`
  ));
  const result = findSwapMatches({ listings, userId: 'u1', minScore: 55 });
  const chain = result.circularChains.find(item => item.participantIds.length === 4);
  assert.ok(chain, 'la boucle doit inclure les quatre participants');
  assert.equal(chain.listings.length, 4);
  assert.equal(new Set(chain.participantIds).size, 4);
  assert.equal(chain.directionalScores.length, 4);
  assert.equal(chain.directionalScores.at(-1).toListingId, 'chain-1');
  assert.ok(result.pathExpansions <= result.expansionLimit);
  assert.equal(result.maxChainSize, 4);
});

test('SWAP ne dépasse jamais quatre participants, même si une limite supérieure est demandée', () => {
  const goods = ['Vélo', 'Ordinateur', 'Guitare', 'Appareil photo', 'Téléphone'];
  const listings = goods.map((good, index) => listing(
    `chain-${index + 1}`,
    `u${index + 1}`,
    good,
    `Je cherche ${goods[(index + 1) % goods.length]}.`
  ));
  const result = findSwapMatches({ listings, userId: 'u1', minScore: 55, maxChainSize: 8 });
  assert.equal(result.maxChainSize, 4);
  assert.equal(result.circularChains.some(item => item.participantIds.length > 4), false);
});


test('SWAP refuse les faux positifs lorsque minScore vaut zéro', () => {
  const listings = [
    listing('a', 'u1', 'Vélo adulte', 'Je cherche un ordinateur portable.'),
    listing('b', 'u2', 'Tapis de sport', 'Je cherche une table en bois.')
  ];
  const result = findSwapMatches({ listings, userId: 'u1', minScore: 0 });
  assert.equal(result.directMatches.length, 0);
  assert.equal(result.circularChains.length, 0);
});

test('SWAP conserve un seuil strictement positif pour les chaînes circulaires', () => {
  const listings = [
    listing('a', 'u1', 'Vélo', ''),
    listing('b', 'u2', 'Ordinateur', ''),
    listing('c', 'u3', 'Guitare', '')
  ];
  const result = findSwapMatches({ listings, userId: 'u1', minScore: 0 });
  assert.equal(result.circularChains.length, 0);
  assert.equal(result.directMatches.length, 0);
});
