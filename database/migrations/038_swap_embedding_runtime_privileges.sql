-- TROC 3.176: grant the application role access to the persistent SWAP embedding cache.
-- The runtime role intentionally receives no automatic access to future tables.
-- This migration grants only the four operations required by the server repository.
BEGIN;
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'troc_app') THEN
    EXECUTE 'GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.swap_listing_embeddings TO troc_app';
  END IF;
END $$;
COMMIT;
