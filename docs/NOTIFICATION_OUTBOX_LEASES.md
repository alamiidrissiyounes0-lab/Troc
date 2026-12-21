# TROC 3.1 — Baux de traitement de l'outbox

La migration 008 ajoute `locked_by` et `lease_expires_at` à `notification_outbox`.

- Un worker réserve un lot avec `FOR UPDATE SKIP LOCKED`.
- Chaque réservation porte un identifiant de worker et un bail limité (30 à 3 600 secondes).
- Un autre worker peut reprendre un élément `PROCESSING` uniquement après expiration du bail.
- La réussite et le retry peuvent être clôturés avec vérification du propriétaire du bail.
- Un retry efface le bail et conserve le backoff exponentiel déjà prévu.

Déploiement : appliquer manuellement les migrations 001 à 008 dans l'ordre. Ne pas démarrer plusieurs consommateurs avant application de la migration 008.

Limites : aucun fournisseur de push n'est configuré. La sémantique est « au moins une fois » ; un fournisseur peut recevoir un doublon si le worker s'arrête après livraison distante mais avant confirmation locale. Une clé d'idempotence fournisseur devra être utilisée lors de l'intégration FCM/APNs/Web Push.
