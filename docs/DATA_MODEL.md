# TROC 2.1 — modèle de données

## Tables
- `users`, `profiles`, `professional_accounts` : identité de compte et profil public/privé.
- `listings`, `listing_photos` : biens et services, avec clés d'objets privées plutôt que des URL publiques permanentes.
- `exchanges`, `exchange_participants`, `exchange_listings` : échanges directs ou circulaires et participants ordonnés (2 à 4 côté règles métier).
- `listing_reservations` : une réservation active maximum par annonce grâce à la clé primaire `listing_id`.
- `exchange_events` : journal append-only des événements métier (l'append-only doit être renforcé par les rôles SQL en déploiement).

## Réservation atomique
`reserve_exchange_listings(uuid)` verrouille l'échange puis les annonces dans l'ordre stable de leurs identifiants. Elle vérifie leur disponibilité, insère toutes les réservations et passe toutes les annonces à `RESERVED`. Une exception annule la transaction appelante : aucune réservation partielle ne doit subsister. L'appelant doit exécuter la fonction dans une transaction PostgreSQL.

## Points de sécurité à compléter avant production
- Lier `professional_account_id` au propriétaire de l'annonce via contrainte/trigger ou logique transactionnelle vérifiée.
- Appliquer les droits SQL minimaux et empêcher la modification/suppression des événements par le rôle applicatif.
- Ajouter les politiques de rétention, sauvegardes chiffrées et restauration testée.
- Les consentements doivent être écrits par le serveur après authentification du participant, jamais à partir d'un identifiant fourni librement par le client.
- Les migrations ne sont pas exécutées sur une base réelle dans cette livraison.
