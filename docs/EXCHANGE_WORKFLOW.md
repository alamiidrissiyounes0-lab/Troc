# Parcours d'un échange — TROC 2.7

## Règles
- Un échange direct comporte deux participants ; un échange circulaire en comporte trois ou quatre. Aucun échange ne peut dépasser quatre participants au total.
- Chaque participant doit être associé à au moins une annonce dont il est réellement propriétaire.
- Le créateur donne son accord en soumettant la proposition ; chaque autre participant doit consentir explicitement.
- Les annonces sont réservées ensemble uniquement lorsque tous les participants ont consenti.
- La réservation est exécutée dans la transaction PostgreSQL de consentement final, avec verrouillage des annonces dans un ordre stable et appel à `reserve_exchange_listings`.
- Un échange ne démarre qu'après acceptation complète et confirmation de présence de tous les participants.
- Chaque remise est déclarée par le propriétaire de l'annonce ; seul le destinataire affecté peut confirmer ou contester la réception.
- La réception de toutes les annonces ne clôture pas l'échange : chaque participant doit ensuite confirmer individuellement la réalisation globale.
- Les annonces restent réservées jusqu'à la dernière confirmation finale ; elles passent alors à `EXCHANGED`.
- L'annulation libère les réservations uniquement si aucune remise physique n'a été déclarée. Après le début des remises, une réconciliation est obligatoire.

## Routes HTTP
- `POST /api/v1/exchanges` — créer une proposition authentifiée. Le serveur fixe l'initiateur depuis la session.
- `POST /api/v1/exchanges/:id/consent` — consentement explicite (`{ "consent": true }`).
- `POST /api/v1/exchanges/:id/start` — démarrer après consentement et disponibilité unanimes.
- `POST /api/v1/exchanges/:id/transfers/:listingId/hand-over` — le propriétaire déclare la remise physique.
- `POST /api/v1/exchanges/:id/transfers/:listingId/receipt` — le destinataire confirme la réception ou ouvre une contestation motivée.
- `POST /api/v1/exchanges/:id/confirm-completion` — chaque participant confirme la réalisation globale après toutes les réceptions.
- `POST /api/v1/exchanges/:id/cancel` — annuler avant toute remise physique ; sinon, réconciliation nécessaire.

## Limites de validation
Les tests 2.7 utilisent l'adaptateur mémoire et vérifient les règles métier. Le dépôt PostgreSQL utilise des transactions, `FOR UPDATE` et la fonction SQL `reserve_exchange_listings`, mais n'a pas encore été exécuté contre une instance PostgreSQL réelle. Les migrations ne sont jamais lancées automatiquement.
