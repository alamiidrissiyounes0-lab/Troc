-- TROC 2.3 — contraintes et index complémentaires. Migration à appliquer manuellement
-- sur une base de développement dédiée après sauvegarde et revue du schéma existant.
BEGIN;
ALTER TABLE listings ADD CONSTRAINT listings_currency_mad_check
  CHECK (currency = 'MAD');
CREATE INDEX IF NOT EXISTS listings_published_recent_idx
  ON listings (created_at DESC, id) WHERE status = 'PUBLISHED';
CREATE INDEX IF NOT EXISTS listings_city_category_type_idx
  ON listings (lower(city), lower(category), listing_type) WHERE status = 'PUBLISHED';
COMMIT;
