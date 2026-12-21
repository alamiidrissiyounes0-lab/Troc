# Prêt gratuit — première implémentation 3.125.0

## Règle produit
Le prêt est la mise à disposition temporaire et gratuite d'un bien. La seule obligation du bénéficiaire est de restituer le même bien. Aucun argent, service, échange, jeton ou contrepartie n'est demandé. Le don reste un transfert définitif ; l'échange reste un échange.

## Livré dans cette version
- Nouveau mode d'annonce `LOAN_FREE`, réservé aux biens matériels et sans champ de service.
- Machine d'état indépendante : demande, acceptation/refus, remise du bien, déclaration de restitution par l'emprunteur, confirmation par le prêteur, clôture.
- Ouverture d'un litige avec motif obligatoire ; aucune résolution automatique du litige.
- Adaptateur mémoire et routes API dédiées : `POST /api/v1/listings/:id/free-loan-requests`, `GET /api/v1/my/free-loans`, `POST /api/v1/free-loans/:id/actions`.
- Migration PostgreSQL 029 pour le mode et les tables dédiées.

## Limites à ne pas masquer
Le dépôt PostgreSQL dédié à `LOAN_FREE` n'est pas encore implémenté ni branché au serveur PostgreSQL ; les routes dédiées sont donc disponibles dans l'adaptateur mémoire de développement seulement. Les écrans web et Flutter ne sont pas encore raccordés à ce nouveau parcours. La migration 029 doit être testée sur une base PostgreSQL réelle avant production. Le mode historique `LOAN_FOR_SERVICE` est conservé pour ne pas casser les données existantes, mais ne représente pas la règle produit retenue pour les nouveaux prêts gratuits.
