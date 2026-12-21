-- TROC 3.13 — métadonnées et modération des photos d'annonces.
-- Les fichiers restent dans un stockage objet privé ; cette migration ne crée aucun accès public.
BEGIN;
ALTER TABLE listing_photos
  ADD COLUMN content_type text,
  ADD COLUMN byte_size integer,
  ADD COLUMN moderation_status text NOT NULL DEFAULT 'PENDING';

ALTER TABLE listing_photos
  ADD CONSTRAINT listing_photos_content_type_check
    CHECK (content_type IS NULL OR content_type IN ('image/jpeg','image/png','image/webp')),
  ADD CONSTRAINT listing_photos_byte_size_check
    CHECK (byte_size IS NULL OR byte_size BETWEEN 1 AND 8388608),
  ADD CONSTRAINT listing_photos_moderation_status_check
    CHECK (moderation_status IN ('PENDING','APPROVED','REJECTED'));

CREATE INDEX listing_photos_listing_moderation_idx
  ON listing_photos (listing_id, moderation_status, position);
COMMIT;
