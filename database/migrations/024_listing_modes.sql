-- TROC 3.98: modes d'annonce distincts, sans monnaie ni crédit interne.
-- EXCHANGE : annonce destinée à un échange de biens/services.
-- DONATION : don sans aucune contrepartie.
-- LOAN_FOR_SERVICE : prêt temporaire d'un bien contre un service précisément décrit.
BEGIN;

ALTER TABLE listings
  ADD COLUMN listing_mode text NOT NULL DEFAULT 'EXCHANGE'
    CHECK (listing_mode IN ('EXCHANGE','DONATION','LOAN_FOR_SERVICE')),
  ADD COLUMN loan_service_description varchar(1000);

ALTER TABLE listings
  ADD CONSTRAINT listings_mode_service_terms_check CHECK (
    (listing_mode = 'LOAN_FOR_SERVICE'
      AND listing_type = 'GOODS'
      AND loan_service_description IS NOT NULL
      AND length(btrim(loan_service_description)) BETWEEN 10 AND 1000)
    OR
    (listing_mode IN ('EXCHANGE','DONATION') AND loan_service_description IS NULL)
  );

CREATE INDEX listings_mode_search_idx ON listings (listing_mode, city, category, status)
  WHERE status = 'PUBLISHED';

COMMIT;
