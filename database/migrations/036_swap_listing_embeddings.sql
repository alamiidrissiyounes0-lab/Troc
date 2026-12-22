-- TROC 3.174: durable vector storage for semantic SWAP matching.
-- This migration only prepares storage; it does not call an embedding provider
-- or generate embeddings. The server remains the only component allowed to
-- read/write these vectors. Model/dimension are explicit to prevent mixing.
BEGIN;

CREATE EXTENSION IF NOT EXISTS vector;

CREATE TABLE swap_listing_embeddings (
  listing_id uuid PRIMARY KEY REFERENCES listings(id) ON DELETE CASCADE,
  embedding_model text NOT NULL DEFAULT 'text-embedding-3-small'
    CHECK (length(btrim(embedding_model)) BETWEEN 1 AND 120),
  embedding_dimensions smallint NOT NULL DEFAULT 1536
    CHECK (embedding_dimensions = 1536),
  offer_embedding vector(1536) NOT NULL,
  need_embedding vector(1536) NOT NULL,
  content_fingerprint char(64) NOT NULL
    CHECK (content_fingerprint ~ '^[0-9a-f]{64}$'),
  generated_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX swap_listing_embeddings_model_idx
  ON swap_listing_embeddings (embedding_model, updated_at DESC);

COMMENT ON TABLE swap_listing_embeddings IS
  'Private server-side semantic vectors for SWAP listing offers and explicit needs; never exposed to mobile clients.';
COMMENT ON COLUMN swap_listing_embeddings.content_fingerprint IS
  'SHA-256 fingerprint of normalized offer and need text, used to detect when embeddings must be refreshed.';

COMMIT;
