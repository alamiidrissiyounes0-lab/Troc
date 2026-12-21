const DEFAULT_REPEAT_PENALTY = 4;

/**
 * Reorders an already-ranked SWAP result set to avoid repeatedly showing the
 * same members. Compatibility scores are never changed and no candidate is
 * discarded. The small penalty is applied only to the presentation order.
 */
export function diversifySwapSuggestions(items, ownerOfListing, { repeatPenalty = DEFAULT_REPEAT_PENALTY } = {}) {
  if (!Number.isFinite(repeatPenalty) || repeatPenalty < 0 || repeatPenalty > 20) throw new RangeError('INVALID_REPEAT_PENALTY');
  if (!Array.isArray(items) || items.length < 2) return (items ?? []).map((item, index) => ({ ...item, diversityRank: index + 1, diversityPenalty: 0 }));
  if (typeof ownerOfListing !== 'function') throw new TypeError('OWNER_LOOKUP_REQUIRED');

  const remaining = items.map((item, index) => ({ item, index, owners: [...new Set((item.listings ?? []).map(ownerOfListing).filter(owner => owner !== null && owner !== undefined))] }));
  const appearances = new Map();
  const ordered = [];

  while (remaining.length) {
    let bestIndex = 0;
    let bestPenalty = Infinity;
    let bestUtility = -Infinity;
    for (let index = 0; index < remaining.length; index++) {
      const candidate = remaining[index];
      const penalty = candidate.owners.reduce((sum, owner) => sum + (appearances.get(owner) ?? 0) * repeatPenalty, 0);
      // Diversity is only a tie-breaker: it must never promote a chain whose
      // weakest participant-to-participant link is worse than another chain.
      const weakest = Number.isFinite(candidate.item.weakestLinkScore) ? candidate.item.weakestLinkScore : null;
      const bestWeakest = Number.isFinite(remaining[bestIndex]?.item?.weakestLinkScore) ? remaining[bestIndex].item.weakestLinkScore : null;
      const score = Number.isFinite(candidate.item.score) ? candidate.item.score : 0;
      const utility = score - penalty;
      const weakestIsBetter = weakest !== null && bestWeakest !== null && weakest > bestWeakest;
      const weakestIsWorse = weakest !== null && bestWeakest !== null && weakest < bestWeakest;
      if (weakestIsBetter || (!weakestIsWorse && (utility > bestUtility || (utility === bestUtility && candidate.index < remaining[bestIndex].index)))) {
        bestIndex = index;
        bestPenalty = penalty;
        bestUtility = utility;
      }
    }
    const [chosen] = remaining.splice(bestIndex, 1);
    ordered.push({ ...chosen.item, diversityRank: ordered.length + 1, diversityPenalty: bestPenalty });
    for (const owner of chosen.owners) appearances.set(owner, (appearances.get(owner) ?? 0) + 1);
  }
  return ordered;
}
