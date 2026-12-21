# TROC — note de continuité technique (20 décembre 2026)

Ce document complète les notes historiques de `PROJECT_STATE.md`. En cas de contradiction, les faits vérifiés ci-dessous et le journal de conversation du 20 décembre 2026 prévalent sur les anciens paragraphes de préparation.

## PostgreSQL / Neon — validation déjà réalisée

- Le projet Neon `Troc- test` comporte une branche de test isolée `troc-schema-test` (base `troc_test`) et une branche `production` (base `neondb`).
- Les 33 migrations SQL (001 à 033) ont déjà été appliquées et contrôlées sur la branche de test. La production n'a pas été ciblée.
- Les contrôles effectués sur la branche de test ont relevé 34 tables, 1 vue, 46 routines et 8 triggers ; les tests SQL fonctionnels et de concurrence ont été exécutés, puis les données temporaires supprimées.
- Ne pas recommencer les migrations ni présenter la validation SQL Neon comme non réalisée.
- Reste distinctement à faire : lancer les tests d'intégration Node.js de l'application contre cette base Neon depuis un environnement disposant de `pg` et de `TROC_TEST_DATABASE_URL`. Dans le conteneur de reprise, `npm run test:postgres` s'arrête avant toute migration avec `TROC_TEST_DATABASE_URL_REQUIRED` ; aucune migration n'a été exécutée par cette commande.

## Validation locale de l'archive 3.171.0 expiry-fix

- `npm test` : 500 tests, 488 réussis, 0 échec, 12 ignorés.
- `npm run check` : réussi.
- `npm run release:verify` avant cette note : manifeste cohérent, 227 fichiers, aucune différence.
- `unzip -t` : archive ZIP intègre, aucune erreur.
- Ces résultats ne valident pas un build Android/Flutter natif, un navigateur réel, un fournisseur d'embeddings externe ou l'intégration Node.js avec PostgreSQL réel.

## Gift Hub / dons

- Aucun module ou dossier nommé `Gift Hub` / `GiftHub` n'est présent dans l'archive 3.171.0.
- Un sous-système de dons existe réellement : demande de don, acceptation/refus, remise physique, confirmation de réception, signalement et résolution administrative des litiges. Les routes API, adaptateurs mémoire/PostgreSQL, clients Web et Flutter et tests correspondants sont présents.
- Le produit ne doit pas être déclaré complet au seul motif que le sous-système de dons existe. L'utilisateur considère Gift Hub indispensable, mais a également autorisé son remplacement si un composant séparé est inutile. Traiter le sous-système de dons comme le candidat de remplacement intégré ; ne pas inventer une spécification distincte de Gift Hub qui n'a pas été retrouvée.

## GitHub

- Dépôt privé `alamiidrissiyounes0-lab/Troc`, branche par défaut `main`.
- Vérification du 20 décembre : dépôt vide (`size=0`), droits d'écriture disponibles.
- Les actions GitHub disponibles savent créer des blobs, arbres et commits, mais aucun outil de transfert de fichiers depuis le conteneur local vers ces actions n'a été trouvé. Aucun fichier factice ne doit être poussé pour simuler l'import complet.

## Règle métier à réconcilier

- Le code 3.171.0 expose encore `LOAN_FOR_SERVICE` (prêt contre service) en plus de `LOAN_FREE`.
- La décision métier exprimée par l'utilisateur est qu'un prêt doit être gratuit et impliquer uniquement la restitution du même bien, sans service en contrepartie. Cette divergence doit être traitée dans un lot dédié, avec compatibilité des données existantes et tests, sans prétendre qu'elle est déjà corrigée.

## Reprise suivante — vérifications fraîches

- Archive de continuité reçue et vérifiée par `unzip -t` : aucune erreur ZIP.
- `node --test` exécuté à nouveau le 20 décembre : 500 tests, 488 réussis, 0 échec, 12 ignorés.
- `npm run check` : exit 0.
- `npm run release:verify` : `MANIFEST_OK checked=228 missing=0 added=0 changed=0`.
- Neon revérifié en lecture seule sur le projet `late-scene-61906762`, branche `br-shy-pond-bna6c87u` (`troc-schema-test`), base `troc_test` : état `ready`, table `troc_schema_migrations` = 33 migrations, de `001_core_schema.sql` à `033_swap_member_feedback.sql`. Aucun SQL d'écriture ni migration lancé durant cette reprise.
- Le script `npm run test:postgres` requiert toujours `TROC_TEST_DATABASE_URL`. Le conteneur ne possède pas cette variable ni `node_modules`; aucun test Node.js connecté à Neon n'a donc été exécuté. L'appel Neon MCP ne transmet pas automatiquement un secret de connexion au conteneur local.
- Règle produit à respecter : l'utilisateur a précisé qu'un prêt doit être gratuit et seulement soumis à la restitution du même bien, jamais conditionné à un service. Le code conserve encore le mode historique `LOAN_FOR_SERVICE` dans les validations, API, interfaces et workflows. Ne pas le présenter comme décision produit approuvée. Une migration compatible doit d'abord préserver les anciens dossiers et annonces, puis retirer ce mode des nouvelles publications et parcours actifs, avec tests adaptés.
- Le dépôt GitHub privé reste vide ; aucun transfert de l'archive complète n'a été effectué.
