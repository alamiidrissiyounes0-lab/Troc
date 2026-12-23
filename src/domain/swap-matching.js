const STOP_WORDS = new Set([
  'avec','pour','dans','sans','une','des','les','du','de','la','le','un','et','ou','que','qui','sur','par','aux','est','sont','mon','ma','mes','ton','ta','tes','votre','vos','je','cherche','recherche','souhaite','contre','echange','echanger','propose','bien','objet','service','disponible','bon','etat','troc'
]);

function normalize(value = '') {
  return String(value).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
}
function tokens(value = '') {
  return new Set(normalize(value).split(/[^a-z0-9]+/).filter(word => word.length > 2 && !STOP_WORDS.has(word)));
}
function wantedText(listing) {
  // Prefer explicit "what I want" fields when the client provides them.
  // Older listings remain compatible: their description is the fallback.
  return [
    listing.wantedTitle, listing.desiredTitle, listing.lookingFor,
    listing.wantedDescription, listing.desiredDescription,
    listing.description
  ].filter(Boolean).join(' ');
}
function offeredText(listing) {
  return [listing.title, listing.category, listing.offerDescription].filter(Boolean).join(' ');
}
function overlapScore(offered, seeker) {
  const sought = tokens(wantedText(seeker));
  const available = tokens(offeredText(offered));
  if (!sought.size || !available.size) return 0;
  let common = 0;
  for (const word of sought) if (available.has(word)) common++;
  // 80 points are reserved for actual offer/need lexical compatibility.
  // Coverage is measured against the seeker's request, not the larger text.
  return Math.min(80, Math.round((common / Math.min(sought.size, 8)) * 80));
}

// Indicative comparison of user-declared estimates only. It never affects
// compatibility, ranking, or acceptance: barter has no cash/credit balancing.
function declaredValueComparison(left, right) {
  const a = Number(left?.estimatedValue);
  const b = Number(right?.estimatedValue);
  if (left?.estimatedValue == null || right?.estimatedValue == null ||
      !Number.isFinite(a) || !Number.isFinite(b) || a <= 0 || b <= 0) {
    return { available: false, label: 'Valeurs non renseignées ou non comparables' };
  }
  const higher = Math.max(a, b);
  const lower = Math.min(a, b);
  const gapPercent = Math.round(((higher - lower) / higher) * 100);
  return {
    available: true,
    currency: left.currency || right.currency || 'MAD',
    leftEstimate: a,
    rightEstimate: b,
    gapPercent,
    label: gapPercent === 0 ? 'Estimations déclarées identiques' : `Écart indicatif déclaré : ${gapPercent} %`,
    informationalOnly: true
  };
}

function uniqueListings(listings) {
  const seen = new Set();
  return listings.filter(item => {
    if (!item || typeof item.id !== 'string' || !item.id.trim() || seen.has(item.id)) return false;
    seen.add(item.id);
    return true;
  });
}

function compatibility(offered, seeker) {
  if (!offered || !seeker || offered.ownerUserId === seeker.ownerUserId) return { score: 0, reasons: [] };
  if (offered.status !== 'PUBLISHED' || seeker.status !== 'PUBLISHED') return { score: 0, reasons: [] };
  if ((offered.listingMode ?? 'EXCHANGE') !== 'EXCHANGE' || (seeker.listingMode ?? 'EXCHANGE') !== 'EXCHANGE') return { score: 0, reasons: [] };
  const textScore = overlapScore(offered, seeker);
  // Location/category alone must never create a SWAP match.
  if (!textScore) return { score: 0, reasons: [] };
  let score = textScore;
  const reasons = ['Le bien proposé correspond à la recherche décrite'];
  if (normalize(offered.category) === normalize(seeker.category)) { score += 10; reasons.push('Même catégorie'); }
  else if (offered.category && seeker.category && (normalize(offered.category).includes(normalize(seeker.category)) || normalize(seeker.category).includes(normalize(offered.category)))) { score += 5; reasons.push('Catégories voisines'); }
  if (normalize(offered.city) === normalize(seeker.city)) { score += 5; reasons.push('Même ville'); }
  else if (offered.city && seeker.city && normalize(offered.city).split(' ')[0] === normalize(seeker.city).split(' ')[0]) { score += 2; reasons.push('Même zone géographique'); }
  if (offered.listingType === seeker.listingType) { score += 5; reasons.push('Même nature de proposition'); }
  return { score: Math.min(100, score), reasons };
}

/**
 * Deterministic, explainable candidate discovery. It does not create or reserve exchanges.
 * A directed edge A -> B means A's listing text appears compatible with B's offer.
 */
export function findSwapMatches({ listings = [], userId, maxResults = 20, maxChainSize = 4, minScore = 25, maxPathExpansions = 5_000, maxNeighborsPerListing = 12 } = {}) {
  if (!userId || !Array.isArray(listings)) throw new TypeError('INVALID_MATCHING_INPUT');
  // Zero would make incompatible zero-score edges pass the threshold.
  // Keep a positive floor even when callers request minScore=0.
  const minimumScore = Math.max(1, Math.min(100, Number.isFinite(Number(minScore)) ? Number(minScore) : 25));
  // IDs are graph identities: reject missing/duplicate IDs before building edges.
  const unique = uniqueListings(listings);
  const active = unique.filter(item => item?.ownerUserId && item.ownerUserId !== userId && item.status === 'PUBLISHED' && (item.listingMode ?? 'EXCHANGE') === 'EXCHANGE');
  const mine = unique.filter(item => item?.ownerUserId === userId && item.status === 'PUBLISHED' && (item.listingMode ?? 'EXCHANGE') === 'EXCHANGE');
  const directMatches = [];
  for (const own of mine) for (const other of active) {
    const forward = compatibility(own, other);
    const reverse = compatibility(other, own);
    const score = Math.round((forward.score + reverse.score) / 2);
    // A direct swap is valid only when both participants' needs are met.
    // Averaging one strong and one absent direction would create a false match.
    if (forward.score >= minimumScore && reverse.score >= minimumScore) {
      const directionalScores = [
        { fromListingId: own.id, toListingId: other.id, score: forward.score, reasons: forward.reasons },
        { fromListingId: other.id, toListingId: own.id, score: reverse.score, reasons: reverse.reasons }
      ];
      const weakestLink = directionalScores.reduce((min, edge) => edge.score < min.score ? edge : min, directionalScores[0]);
      directMatches.push({ type: 'DIRECT', listings: [own.id, other.id], participantIds: [userId, other.ownerUserId], score, directionalScores, weakestLinkScore: weakestLink.score, weakestLink, reasons: [...new Set([...forward.reasons, ...reverse.reasons])], declaredValueComparison: declaredValueComparison(own, other), consentRequired: true });
    }
  }
  directMatches.sort((a, b) => b.weakestLinkScore - a.weakestLinkScore || b.score - a.score || a.listings.join(':').localeCompare(b.listings.join(':')));

  const nodes = [...mine, ...active];
  const edges = new Map();
  for (const from of nodes) {
    const choices = nodes.filter(to => to.ownerUserId !== from.ownerUserId && to.id !== from.id)
      .map(to => ({ to, ...compatibility(to, from) }))
      .filter(edge => edge.score >= minimumScore)
      .sort((a, b) => b.score - a.score || a.to.id.localeCompare(b.to.id))
      .slice(0, Math.max(1, Math.min(50, Number(maxNeighborsPerListing) || 12)));
    edges.set(from.id, choices);
  }
  const chains = new Map();
  const expansionLimit = Math.max(100, Math.min(20_000, Number(maxPathExpansions) || 5_000));
  let pathExpansions = 0;
  let searchTruncated = false;
  const maxSize = Math.max(3, Math.min(4, Number(maxChainSize) || 4));
  for (const start of mine) {
    const walk = (current, path, owners, directionalScores, reasons) => {
      if (searchTruncated) return;
      // A valid cycle must close against the exact starting offer, not another
      // listing belonging to the same user. This guarantees one listing per person.
      if (path.length >= 2) {
        const closing = compatibility(start, current);
        if (closing.score >= minimumScore) {
          const ids = path.map(item => item.id);
          const closingEdge = { fromListingId: current.id, toListingId: start.id, score: closing.score, reasons: closing.reasons };
          const allScores = [...directionalScores, closingEdge];
          const average = allScores.reduce((sum, edge) => sum + edge.score, 0) / allScores.length;
          const weakestLink = allScores.reduce((min, edge) => edge.score < min.score ? edge : min, allScores[0]);
          const score = Math.round(weakestLink.score * 0.7 + average * 0.3);
          // Keep opposite directions as distinct alternatives; only identical directed cycles collapse.
          const key = ids.join('|');
          if (!chains.has(key)) chains.set(key, {
            type: 'CIRCULAR', listings: ids, participantIds: [...owners], score, averageScore: Math.round(average), directionalScores: allScores, weakestLinkScore: weakestLink.score, weakestLink,
            declaredValueComparisons: path.map((item, index) => declaredValueComparison(item, path[(index + 1) % path.length])),
            reasons: [...new Set([...reasons, ...closing.reasons])], consentRequired: true
          });
        }
      }
      if (path.length >= maxSize) return;
      for (const edge of edges.get(current.id) ?? []) {
        if (pathExpansions >= expansionLimit) { searchTruncated = true; return; }
        pathExpansions++;
        const next = edge.to;
        if (owners.includes(next.ownerUserId) || path.some(item => item.id === next.id)) continue;
        walk(next, [...path, next], [...owners, next.ownerUserId], [...directionalScores, { fromListingId: current.id, toListingId: next.id, score: edge.score, reasons: edge.reasons }], [...reasons, ...edge.reasons]);
      }
    };
    walk(start, [start], [userId], [], []);
    if (searchTruncated) break;
  }
  const circularChains = [...chains.values()].filter(chain => chain.participantIds.length >= 3 && chain.participantIds.length <= maxSize)
    .sort((a, b) => b.weakestLinkScore - a.weakestLinkScore || b.score - a.score || a.listings.join(':').localeCompare(b.listings.join(':')))
    .slice(0, Math.max(1, Math.min(50, Number(maxResults) || 20)));
  return { directMatches: directMatches.slice(0, Math.max(1, Math.min(50, Number(maxResults) || 20))), circularChains, pathExpansions, searchTruncated, expansionLimit, neighborLimit: Math.max(1, Math.min(50, Number(maxNeighborsPerListing) || 12)), maxChainSize: maxSize };
}
