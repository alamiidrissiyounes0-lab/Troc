import { createHash } from 'node:crypto';

function fingerprint(offerText, needText) {
  return createHash('sha256').update(JSON.stringify([offerText, needText]), 'utf8').digest('hex');
}
function parseVector(value) {
  if (Array.isArray(value)) return value.map(Number);
  if (typeof value !== 'string' || !/^\[.*\]$/.test(value)) return null;
  const inner = value.slice(1, -1);
  if (!inner) return [];
  const vector = inner.split(',').map(Number);
  return vector.every(Number.isFinite) ? vector : null;
}
function serializeVector(vector) {
  return `[${vector.join(',')}]`;
}

/**
 * Reuses listing embeddings until either the offer/need text or model changes.
 * The repository is responsible for server-only PostgreSQL access.
 */
export function createPersistentSwapEmbeddingStore({
  repository, embed, model = 'text-embedding-3-small', dimensions = 1536
} = {}) {
  if (!repository || typeof repository.getSwapListingEmbeddings !== 'function' ||
      typeof repository.saveSwapListingEmbedding !== 'function') {
    throw new TypeError('SWAP_EMBEDDING_REPOSITORY_REQUIRED');
  }
  if (typeof embed !== 'function') throw new TypeError('EMBEDDING_PROVIDER_REQUIRED');
  if (!model || !Number.isInteger(dimensions) || dimensions !== 1536) {
    throw new TypeError('UNSUPPORTED_EMBEDDING_CONFIGURATION');
  }

  return {
    async getOrCreateForListings(items) {
      if (!Array.isArray(items) || items.some(item =>
        !item?.id || typeof item.offerText !== 'string' || !item.offerText.trim() ||
        typeof item.needText !== 'string' || !item.needText.trim()
      )) throw new TypeError('INVALID_SWAP_EMBEDDING_LISTINGS');
      if (!items.length) return new Map();

      const ids = [...new Set(items.map(item => item.id))];
      const existingRows = await repository.getSwapListingEmbeddings(ids);
      const existing = new Map(existingRows.map(row => [row.listing_id, row]));
      const result = new Map();
      const missing = [];

      for (const item of items) {
        const contentFingerprint = fingerprint(item.offerText, item.needText);
        const row = existing.get(item.id);
        const offer = row?.embedding_model === model && Number(row.embedding_dimensions) === dimensions &&
          row.content_fingerprint === contentFingerprint ? parseVector(row.offer_embedding) : null;
        const need = row?.embedding_model === model && Number(row.embedding_dimensions) === dimensions &&
          row.content_fingerprint === contentFingerprint ? parseVector(row.need_embedding) : null;
        if (offer?.length === dimensions && need?.length === dimensions) {
          result.set(item.id, { offer, need });
        } else {
          missing.push({ ...item, contentFingerprint });
        }
      }

      if (missing.length) {
        // Deduplicate identical offer/need phrases across listings before paying
        // for embeddings, then reuse the returned vector for every occurrence.
        const uniqueTexts = [...new Set(missing.flatMap(item => [item.offerText, item.needText]))];
        const vectors = await embed(uniqueTexts);
        if (!Array.isArray(vectors) || vectors.length !== uniqueTexts.length ||
            vectors.some(vector => !Array.isArray(vector) || vector.length !== dimensions ||
              vector.some(value => !Number.isFinite(value)))) {
          throw new Error('INVALID_PERSISTED_EMBEDDING_RESULT');
        }
        const vectorByText = new Map(uniqueTexts.map((text, index) => [text, vectors[index]]));
        await Promise.all(missing.map(async item => {
          const offer = vectorByText.get(item.offerText);
          const need = vectorByText.get(item.needText);
          await repository.saveSwapListingEmbedding({
            listingId: item.id, model, dimensions,
            offerEmbedding: serializeVector(offer),
            needEmbedding: serializeVector(need),
            contentFingerprint: item.contentFingerprint
          });
          result.set(item.id, { offer, need });
        }));
      }
      return result;
    }
  };
}
