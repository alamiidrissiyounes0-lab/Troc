/** OpenAI-compatible embeddings adapter. Disabled unless explicitly configured. */
export function createHttpEmbeddingProvider({ endpoint, apiKey, model = 'text-embedding-3-small', fetchImpl = fetch, timeoutMs = 8_000 } = {}) {
  if (!endpoint || !apiKey) return null;
  const url = new URL(endpoint);
  if (url.protocol !== 'https:' && url.hostname !== 'localhost' && url.hostname !== '127.0.0.1') {
    throw new Error('EMBEDDING_ENDPOINT_MUST_USE_HTTPS');
  }
  const embed = async function embed(texts) {
    if (!Array.isArray(texts) || texts.length === 0 || texts.some(text => typeof text !== 'string' || !text.trim())) {
      throw new TypeError('INVALID_EMBEDDING_INPUT');
    }
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), Math.max(500, timeoutMs));
    try {
      const response = await fetchImpl(url, {
        method: 'POST',
        headers: { authorization: `Bearer ${apiKey}`, 'content-type': 'application/json' },
        body: JSON.stringify({ model, input: texts }),
        signal: controller.signal
      });
      if (!response.ok) throw new Error(`EMBEDDING_PROVIDER_HTTP_${response.status}`);
      const payload = await response.json();
      const rows = payload?.data;
      if (!Array.isArray(rows) || rows.length !== texts.length) throw new Error('INVALID_EMBEDDING_PROVIDER_RESPONSE');
      const indices = rows.map(row => row?.index);
      if (indices.some(index => !Number.isInteger(index) || index < 0 || index >= texts.length) || new Set(indices).size !== texts.length) {
        throw new Error('INVALID_EMBEDDING_PROVIDER_INDICES');
      }
      const vectors = rows.slice().sort((a, b) => a.index - b.index).map(row => row.embedding);
      if (vectors.some(vector => !Array.isArray(vector) || vector.length === 0 || vector.some(value => !Number.isFinite(value)))) {
        throw new Error('INVALID_EMBEDDING_VECTOR');
      }
      const dimension = vectors[0].length;
      if (vectors.some(vector => vector.length !== dimension)) throw new Error('EMBEDDING_DIMENSION_MISMATCH');
      return vectors;
    } finally {
      clearTimeout(timer);
    }
  };
  embed.model = model;
  return embed;
}

function cosine(a, b) {
  let dot = 0, aa = 0, bb = 0;
  for (let i = 0; i < a.length; i++) { dot += a[i] * b[i]; aa += a[i] * a[i]; bb += b[i] * b[i]; }
  return aa && bb ? Math.max(0, Math.min(1, dot / Math.sqrt(aa * bb))) : 0;
}
function safeEmbeddingText(value) {
  if (typeof value !== 'string') return '';
  // Only send the information needed for matching. Strip direct contact
  // details and links before any third-party embedding request, and cap each
  // side to keep provider cost and payload size predictable.
  return value
    .replace(/https?:\/\/\S+|www\.\S+/gi, ' ')
    .replace(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi, ' ')
    .replace(/(?:\+?\d[\d .()/-]{7,}\d)/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 1_200);
}
function joinedEmbeddingText(values) {
  return values.map(safeEmbeddingText).filter(Boolean).join('. ').slice(0, 2_400);
}
function offerText(item) {
  // The offered item's own description is part of the offer, not a substitute
  // for the seeker's need. Keep both sides distinct for directional matching.
  return joinedEmbeddingText([item.title, item.category, item.offerDescription]);
}
function explicitNeedText(item) {
  const fields = [item.wantedTitle, item.desiredTitle, item.lookingFor, item.wantedDescription, item.desiredDescription]
    .filter(value => typeof value === 'string' && value.trim());
  if (fields.length) return joinedEmbeddingText(fields);
  // Backward compatibility: older clients store the requested item in the
  // general description. Accept it only when the member clearly marks it as
  // a request, not when the text merely describes the offered object.
  const description = typeof item.description === 'string' ? item.description.trim() : '';
  return /(?:^|[.!?\n])\s*(?:je\s+cherche|je\s+recherche|je\s+souhaite|j['’]aimerais|besoin\s+de|looking\s+for)\b/i.test(description) ? safeEmbeddingText(description) : '';
}
function hasExplicitNeed(item) { return Boolean(explicitNeedText(item)); }
function hasUsableOffer(item) { return Boolean(offerText(item)); }

function semanticListingQuality(item) {
  const present = values => values.filter(value => typeof value === 'string' && value.trim()).length;
  // Prefer listings with a clear offer AND a clearly stated need. Do not use
  // city/category as a substitute for compatibility or freshness as a proxy.
  return present([item.title]) * 3
    + present([item.category])
    + present([item.offerDescription]) * 2
    + present([item.wantedTitle, item.desiredTitle, item.lookingFor]) * 3
    + present([item.wantedDescription, item.desiredDescription]) * 2
    + (hasExplicitNeed(item) && present([item.description]) ? 1 : 0);
}
function rankSemanticListings(items) {
  return [...items].sort((a, b) =>
    semanticListingQuality(b) - semanticListingQuality(a) ||
    String(a.id).localeCompare(String(b.id))
  );
}

// A circular exchange can use only one listing per member. Keeping several
// listings from the same owner in a node's neighbor cap wastes search slots;
// retain that owner's strongest edge and reserve the remaining slots for
// different possible participants.
function selectBestNeighborPerOwner(choices, limit) {
  const selected = [];
  const owners = new Set();
  for (const edge of choices) {
    const ownerId = edge.item.ownerUserId;
    if (owners.has(ownerId)) continue;
    owners.add(ownerId);
    selected.push(edge);
    if (selected.length >= limit) break;
  }
  return selected;
}

// Select one listing per owner per pass so a member with many listings cannot
// occupy most of the semantic candidate pool before other members are seen.
function selectRoundRobinByOwner(items, limit) {
  const groups = new Map();
  for (const item of items) {
    const ownerId = item.ownerUserId;
    if (!groups.has(ownerId)) groups.set(ownerId, []);
    groups.get(ownerId).push(item);
  }
  const owners = [...groups.keys()];
  const selected = [];
  for (let round = 0; selected.length < limit; round++) {
    let added = false;
    for (const ownerId of owners) {
      const item = groups.get(ownerId)[round];
      if (!item) continue;
      selected.push(item);
      added = true;
      if (selected.length >= limit) break;
    }
    if (!added) break;
  }
  return selected;
}

function needText(item) {
  // Preserve the legacy description fallback for reranking old deterministic
  // candidates; concept discovery uses explicitNeedText below.
  return explicitNeedText(item) || (typeof item.description === 'string' ? item.description.trim() : '') || item.title || '';
}

/** Semantic reranking only: deterministic candidate discovery remains the safety/filtering layer. */
export async function rerankSwapMatchesSemantically({ matches, listings, embed }) {
  if (typeof embed !== 'function') throw new TypeError('EMBEDDING_PROVIDER_REQUIRED');
  const directMatches = Array.isArray(matches?.directMatches) ? matches.directMatches : [];
  const circularChains = Array.isArray(matches?.circularChains) ? matches.circularChains : [];
  // No provider call (and no cost) when deterministic discovery found no candidates.
  if (directMatches.length === 0 && circularChains.length === 0) return { directMatches: [], circularChains: [] };
  const byId = new Map(listings.map(item => [item.id, item]));
  const relevantIds = new Set([...directMatches, ...circularChains].flatMap(item => item.listings ?? []));
  const used = new Map();
  for (const item of listings) {
    if (!relevantIds.has(item.id)) continue;
    used.set(`offer:${item.id}`, offerText(item));
    used.set(`need:${item.id}`, needText(item));
  }
  const keys = [...used.keys()];
  const vectors = await embed(keys.map(key => used.get(key)));
  if (!Array.isArray(vectors) || vectors.length !== keys.length || vectors.some(vector => !Array.isArray(vector) || vector.length === 0 || vector.some(value => !Number.isFinite(value)))) throw new Error('INVALID_EMBEDDING_RESULT');
  const dimension = vectors[0]?.length;
  if (vectors.some(vector => vector.length !== dimension)) throw new Error('EMBEDDING_DIMENSION_MISMATCH');
  const vectorByKey = new Map(keys.map((key, index) => [key, vectors[index]]));
  const scorePath = ids => {
    const pairs = [];
    for (let i = 0; i < ids.length - 1; i++) {
      const giver = byId.get(ids[i]); const receiver = byId.get(ids[i + 1]);
      if (!giver || !receiver) return null;
      pairs.push({ fromListingId: giver.id, toListingId: receiver.id,
        semanticScore: Math.round(cosine(vectorByKey.get(`need:${giver.id}`), vectorByKey.get(`offer:${receiver.id}`)) * 100) });
    }
    return pairs;
  };
  const rerank = item => {
    const path = item.type === 'DIRECT' ? [item.listings[0], item.listings[1], item.listings[0]] : [...item.listings, item.listings[0]];
    const semanticEdges = scorePath(path);
    if (semanticEdges === null) return { ...item, semanticScore: 0 };
    const baseEdges = new Map((item.directionalScores ?? []).map(edge => [`${edge.fromListingId}->${edge.toListingId}`, edge]));
    const directionalScores = semanticEdges.map(edge => {
      const base = baseEdges.get(`${edge.fromListingId}->${edge.toListingId}`);
      const baseScore = Number.isFinite(base?.score) ? base.score : Number(item.score) || 0;
      return { ...base, ...edge, score: Math.round(baseScore * 0.45 + edge.semanticScore * 0.55) };
    });
    const semanticScore = Math.round(semanticEdges.reduce((sum, edge) => sum + edge.semanticScore, 0) / semanticEdges.length);
    const weakestLink = directionalScores.reduce((min, edge) => edge.score < min.score ? edge : min, directionalScores[0]);
    const averageScore = Math.round(directionalScores.reduce((sum, edge) => sum + edge.score, 0) / directionalScores.length);
    const score = item.type === 'CIRCULAR'
      ? Math.round(weakestLink.score * 0.7 + averageScore * 0.3)
      : averageScore;
    return {
      ...item,
      consentRequired: true,
      score,
      averageScore,
      directionalScores,
      weakestLinkScore: weakestLink.score,
      weakestLink,
      semanticScore,
      reasons: [...new Set([...(item.reasons ?? []), `Compatibilité sémantique IA : ${semanticScore}/100`, `Maillon le plus faible après reclassement : ${weakestLink.score}/100`])],
      rankingMethod: 'EMBEDDINGS_RERANKED'
    };
  };
  const compare = (a, b) => b.weakestLinkScore - a.weakestLinkScore || b.score - a.score;
  return {
    directMatches: directMatches.map(rerank).sort(compare),
    circularChains: circularChains.map(rerank).sort(compare)
  };
}

/**
 * Semantic candidate discovery can find conceptually related offers even when
 * the deterministic lexical filter finds nothing. It is bounded by maxListings
 * and never creates or accepts an exchange.
 */
export async function discoverSemanticSwapMatches({ listings, userId, embed, embeddingStore = null, threshold = 0.72, maxChainSize = 4, maxResults = 20, maxListings = 240, maxPathExpansions = 5_000, maxNeighborsPerListing = 12 }) {
  if (typeof embed !== 'function') throw new TypeError('EMBEDDING_PROVIDER_REQUIRED');
  if (!userId || !Array.isArray(listings)) throw new TypeError('INVALID_MATCHING_INPUT');
  // A listing ID identifies one graph node. Duplicate IDs would overwrite
  // vector/index entries and could fabricate a path, so keep the first record.
  const seenListingIds = new Set();
  const eligible = listings.filter(item => {
    if (!item?.id || typeof item.id !== 'string' || !item.id.trim() || !item?.ownerUserId || seenListingIds.has(item.id)) return false;
    seenListingIds.add(item.id);
    return item.status === 'PUBLISHED' && (item.listingMode ?? 'EXCHANGE') === 'EXCHANGE';
  });
  const withoutExplicitNeed = eligible.filter(item => !hasExplicitNeed(item)).length;
  const withoutUsableOffer = eligible.filter(item => !hasUsableOffer(item)).length;
  // An offer alone is not evidence of willingness to receive a particular
  // item. Likewise, a need cannot be matched when the offered object has no
  // usable title/category/description after privacy filtering. Keep legacy
  // listings in deterministic matching, but exclude incomplete records here.
  const semanticEligible = eligible.filter(item => hasExplicitNeed(item) && hasUsableOffer(item));
  // Rank listing completeness before applying pool limits. This prevents
  // old/incomplete entries from occupying scarce embedding slots; ties are
  // deterministic by listing ID, and other members remain round-robin balanced.
  const mine = rankSemanticListings(semanticEligible.filter(item => item.ownerUserId === userId));
  const others = rankSemanticListings(semanticEligible.filter(item => item.ownerUserId !== userId));
  const poolLimit = Math.max(2, Math.min(500, Number(maxListings) || 120));
  const maxSize = Math.max(3, Math.min(4, Number(maxChainSize) || 4));
  const neighborLimit = Math.max(1, Math.min(30, Number(maxNeighborsPerListing) || 12));
  const expansionLimit = Math.max(100, Math.min(20_000, Number(maxPathExpansions) || 5_000));
  // Reserve at least two thirds of the bounded pool for other members. A user
  // with many listings must not crowd every potential exchange partner out.
  const ownLimit = Math.min(mine.length, Math.max(1, Math.floor(poolLimit / 3)));
  const selectedMine = mine.slice(0, ownLimit);
  const selectedOthers = selectRoundRobinByOwner(others, poolLimit - selectedMine.length);
  const bounded = [...selectedMine, ...selectedOthers];
  const candidatePoolTruncated = selectedMine.length < mine.length || selectedOthers.length < others.length;
  if (!selectedMine.length || !selectedOthers.length) return {
    directMatches: [], circularChains: [], semanticCandidatePoolSize: bounded.length,
    candidatePoolLimit: poolLimit, candidatePoolTruncated, selectedOwnListings: selectedMine.length, selectedOtherListings: selectedOthers.length,
    excludedWithoutExplicitNeed: withoutExplicitNeed, excludedWithoutUsableOffer: withoutUsableOffer,
    pathExpansions: 0, searchTruncated: false, expansionLimit, neighborLimit, maxChainSize: maxSize
  };
  let vectors;
  if (embeddingStore) {
    const cached = await embeddingStore.getOrCreateForListings(bounded.map(item => ({
      id: item.id, offerText: offerText(item), needText: explicitNeedText(item)
    })));
    vectors = bounded.flatMap(item => {
      const pair = cached.get(item.id);
      if (!pair?.offer || !pair?.need) throw new Error('PERSISTED_EMBEDDING_MISSING');
      return [pair.offer, pair.need];
    });
  } else {
    // Identical offer/need phrases occur frequently. Embed each distinct text
    // once per search, then restore the original positional vector layout.
    const texts = bounded.flatMap(item => [offerText(item), explicitNeedText(item)]);
    const uniqueTexts = [...new Set(texts)];
    const uniqueVectors = await embed(uniqueTexts);
    if (!Array.isArray(uniqueVectors) || uniqueVectors.length !== uniqueTexts.length || uniqueVectors.some(vector => !Array.isArray(vector) || !vector.length || vector.some(value => !Number.isFinite(value)))) throw new Error('INVALID_EMBEDDING_RESULT');
    const dimension = uniqueVectors[0].length;
    if (uniqueVectors.some(vector => vector.length !== dimension)) throw new Error('EMBEDDING_DIMENSION_MISMATCH');
    const vectorByText = new Map(uniqueTexts.map((text, index) => [text, uniqueVectors[index]]));
    vectors = texts.map(text => vectorByText.get(text));
  }
  const indexById = new Map(bounded.map((item, index) => [item.id, index]));
  const edgeScore = (from, to) => {
    if (!from || !to || from.ownerUserId === to.ownerUserId) return 0;
    return cosine(vectors[indexById.get(from.id) * 2 + 1], vectors[indexById.get(to.id) * 2]);
  };
  const thresholdValue = Math.max(0.5, Math.min(0.99, Number(threshold) || 0.72));
  const directMatches = [];
  for (const own of selectedMine) for (const other of selectedOthers) {
    const a = edgeScore(own, other), b = edgeScore(other, own);
    if (a >= thresholdValue && b >= thresholdValue) {
      const semanticScore = Math.round(((a + b) / 2) * 100);
      const directionalScores = [{ fromListingId: own.id, toListingId: other.id, score: Math.round(a * 100) }, { fromListingId: other.id, toListingId: own.id, score: Math.round(b * 100) }];
      const weakest = directionalScores.reduce((min, edge) => edge.score < min.score ? edge : min, directionalScores[0]);
      directMatches.push({ type: 'DIRECT', listings: [own.id, other.id], participantIds: [userId, other.ownerUserId], score: semanticScore, semanticScore, directionalScores, weakestLinkScore: weakest.score, weakestLink: weakest, reasons: [`Correspondance conceptuelle IA : ${semanticScore}/100`, `Compatibilité dans les deux sens : ${Math.round(a * 100)}/100 et ${Math.round(b * 100)}/100`], rankingMethod: 'SEMANTIC_CANDIDATE_DISCOVERY', consentRequired: true });
    }
  }
  // Precompute and cap each node's strongest outgoing edges. This prevents
  // exponential DFS growth when an embedding provider returns broad similarities.
  const neighbors = new Map();
  for (const from of bounded) {
    const choices = bounded
      .filter(to => to.ownerUserId !== from.ownerUserId && to.id !== from.id)
      .map(to => ({ item: to, score: edgeScore(from, to) }))
      .filter(edge => edge.score >= thresholdValue)
      .sort((a, b) => b.score - a.score || String(a.item.id).localeCompare(String(b.item.id)));
    const diversifiedChoices = selectBestNeighborPerOwner(choices, neighborLimit);
    neighbors.set(from.id, diversifiedChoices);
  }
  const chains = new Map();
  let pathExpansions = 0;
  let searchTruncated = false;
  for (const start of selectedMine) {
    const walk = (current, path, owners, scores) => {
      if (path.length >= 2) {
        const closing = edgeScore(current, start);
        if (path.length >= 3 && closing >= thresholdValue) {
          const ids = path.map(item => item.id);
          // Order matters: two cycles containing the same people can represent
          // different barter directions and must not overwrite one another.
          const key = ids.join('>');
          if (!chains.has(key)) {
            const allScores = [...scores, closing];
            const average = allScores.reduce((sum, value) => sum + value, 0) / allScores.length;
            const weakest = Math.min(...allScores);
            const score = Math.round((weakest * 0.7 + average * 0.3) * 100);
            const directionalScores = path.map((item, index) => ({ fromListingId: item.id, toListingId: path[(index + 1) % path.length].id, score: Math.round(allScores[index] * 100) }));
            const weakestLink = directionalScores.reduce((min, edge) => edge.score < min.score ? edge : min, directionalScores[0]);
            chains.set(key, { type: 'CIRCULAR', listings: ids, participantIds: [...owners], score, semanticScore: score, directionalScores, weakestLinkScore: weakestLink.score, weakestLink, reasons: [`Chaîne conceptuelle IA : ${score}/100`, `Maillon le plus faible : ${Math.round(weakest * 100)}/100`], rankingMethod: 'SEMANTIC_CANDIDATE_DISCOVERY', consentRequired: true });
          }
        }
      }
      if (path.length >= maxSize || searchTruncated) return;
      for (const edge of neighbors.get(current.id) ?? []) {
        if (searchTruncated) return;
        const next = edge.item;
        if (owners.includes(next.ownerUserId) || path.some(item => item.id === next.id)) continue;
        if (pathExpansions >= expansionLimit) { searchTruncated = true; return; }
        pathExpansions++;
        walk(next, [...path, next], [...owners, next.ownerUserId], [...scores, edge.score]);
      }
    };
    walk(start, [start], [userId], []);
    if (searchTruncated) break;
  }

  const limit = Math.max(1, Math.min(50, Number(maxResults) || 20));
  return {
    directMatches: directMatches.sort((a, b) => b.weakestLinkScore - a.weakestLinkScore || b.score - a.score || a.listings.join(':').localeCompare(b.listings.join(':'))).slice(0, limit),
    // Rank a chain by its weakest directional link first: a high average
    // must not hide one fragile leg in a multi-member barter cycle.
    circularChains: [...chains.values()].sort((a, b) => b.weakestLinkScore - a.weakestLinkScore || b.score - a.score || a.listings.join(':').localeCompare(b.listings.join(':'))).slice(0, limit),
    semanticCandidatePoolSize: bounded.length,
    candidatePoolLimit: poolLimit, candidatePoolTruncated,
    selectedOwnListings: selectedMine.length, selectedOtherListings: selectedOthers.length,
    excludedWithoutExplicitNeed: withoutExplicitNeed,
    excludedWithoutUsableOffer: withoutUsableOffer,
    pathExpansions,
    searchTruncated,
    expansionLimit,
    neighborLimit,
    maxChainSize: maxSize
  };
}
