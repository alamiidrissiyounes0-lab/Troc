# TROC 2.8 — Négociation des échanges

## Règles
- Une négociation porte sur une version immuable des conditions et des annonces.
- Toute personne participant à l'échange peut proposer une révision avant le démarrage.
- Une révision peut modifier les conditions et/ou les annonces, mais jamais la liste des participants.
- Les annonces doivent appartenir au participant qui les offre et être publiées, ou déjà réservées par cet échange accepté.
- Une révision remet l'échange à `NEGOTIATING`, efface tous les consentements et crée une nouvelle version. Tous les participants doivent donc accepter à nouveau exactement cette version.
- Après `IN_PROGRESS`, aucune révision n'est autorisée.
- Une proposition expire après 72 heures sans renouvellement ; une révision redémarre ce délai.
- Les versions précédentes restent consultables par les seuls participants.

## API
- `PUT /api/v1/exchanges/:id/revision` — corps JSON : `terms` (texte ou null) et/ou `listings` (tableau `{ listingId, offeredByUserId }`).
- `GET /api/v1/exchanges/:id/terms-history` — historique chronologique, réservé aux participants.
- Les routes exigent une session authentifiée ; l'identité de l'acteur provient de la session, jamais du corps envoyé par le client.

## Expiration
Le délai est enregistré dans `exchanges.expires_at` et vérifié lors d'une révision ou d'un consentement. La version 2.8 ne fournit pas encore de worker planifié qui balaie les propositions inactives en arrière-plan ; l'expiration est appliquée à la prochaine action concernée. Un worker dédié devra être intégré avant production.

## Migration
Appliquer manuellement `database/migrations/006_exchange_negotiation.sql` après les migrations 001 à 005. Les migrations ne sont jamais lancées automatiquement par le serveur.

## Limites de validation
Les tests de cette version utilisent le dépôt mémoire. Le dépôt PostgreSQL a été étendu, mais n'a pas été exécuté contre une instance PostgreSQL réelle ni soumis à des tests de concurrence.
