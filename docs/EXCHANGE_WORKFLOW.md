# Parcours d'un échange — TROC 2.7

## Règles
- Un échange direct comporte deux participants ; un échange circulaire en comporte trois ou quatre. Aucun échange ne peut dépasser quatre participants au total.
- Chaque participant doit être associé à au moins une annonce dont il est réellement propriétaire.
- Le créateur donne son accord en soumettant la proposition ; chaque autre participant doit consentir explicitement.
- Les annonces sont réservées ensemble uniquement lorsque tous les participants ont consenti.
- La réservation est exécutée dans la transaction PostgreSQL de consentement final, avec verrouillage des annonces dans un ordre stable et appel à `reserve_exchange_listings`.
- Un échange ne démarre qu'après acceptation complète.
- La clôture exige une confirmation individuelle de chaque participant.
- L'annulation libère les réservations et remet les annonces réservées à l'état `PUBLISHED`.

## Routes HTTP
- `POST /api/v1/exchanges` — créer une proposition authentifiée. Le serveur fixe l'initiateur depuis la session.
- `POST /api/v1/exchanges/:id/consent` — consentement explicite (`{ "consent": true }`).
- `POST /api/v1/exchanges/:id/start` — démarrer après consentement unanime.
- `POST /api/v1/exchanges/:id/confirm-completion` — confirmation individuelle de réalisation.
- `POST /api/v1/exchanges/:id/cancel` — annuler et libérer les annonces.

## Limites de validation
Les tests 2.7 utilisent l'adaptateur mémoire et vérifient les règles métier. Le dépôt PostgreSQL utilise des transactions, `FOR UPDATE` et la fonction SQL `reserve_exchange_listings`, mais n'a pas encore été exécuté contre une instance PostgreSQL réelle. Les migrations ne sont jamais lancées automatiquement.
