# Registre des validations

| Version | Élément | Résultat |
|---|---|---|
| 0.1–1.8 | Historique des validations précédemment consignées | Conservé selon l'historique de travail ; non rejoué ici |
| 1.9 | Console d'administration annoncée dans l'échange précédent | Archive annoncée précédemment ; fichiers sources non présents dans cet espace d'exécution |
| 2.0 | Politique d'échange | 6 tests exécutés : 6 réussis, 0 échec |
| 2.0 | Endpoint HTTP santé | 1 test exécuté : réussi |

Contrôle syntaxique `npm run check` : réussi. Total : 7 tests, 7 réussis, 0 échec. Les tests unitaires ne constituent pas une validation d'intégration ou de production.

| 2.1 | Contrat du schéma SQL et réservation atomique (inspection statique) | 5 tests exécutés : 5 réussis, 0 échec |

Les tests 2.1 vérifient la présence des contraintes et séquences SQL attendues. Aucune instance PostgreSQL n'a été utilisée : la validité d'exécution SQL, les transactions concurrentes et l'intégration réelle restent à tester.
| 2.2 | Adaptateur PostgreSQL avec pool simulé | 5 tests exécutés : 5 réussis, 0 échec |
| 2.2 | Contrôle syntaxique des fichiers modifiés | Réussi |

La version 2.2 ajoute l'adaptateur PostgreSQL mais n'a pas été testée contre un serveur PostgreSQL réel. Les validations antérieures ne sont pas rejouées.
| 2.3 | Politique profils/annonces (tests ciblés) | 7 tests exécutés : 7 réussis, 0 échec |
| 2.3 | Dépôt PostgreSQL profils/annonces avec pool simulé | 5 tests exécutés : 5 réussis, 0 échec |
| 2.3 | Contrôle syntaxique des deux nouveaux modules | Réussi |

Les validations 2.3 portent uniquement sur les nouveaux modules. Le dépôt utilise un pool simulé ; aucune instance PostgreSQL réelle ni intégration HTTP/authentification n'a été testée. Les validations antérieures ne sont pas rejouées.
| 2.4 | Politique et service d'authentification, hachage scrypt, cycle de session | 7 tests exécutés : 7 réussis, 0 échec |
| 2.4 | Contrôle syntaxique des trois modules d'authentification | Réussi |

Les tests 2.4 couvrent les nouvelles fonctions uniquement. Le dépôt PostgreSQL utilise encore un serveur simulé ; les routes HTTP, la base réelle, la vérification des coordonnées et les contrôles de sécurité avant production ne sont pas validés. Les tests antérieurs n'ont pas été rejoués.
| 2.5 | Routes HTTP inscription/connexion/déconnexion et identité de session | 5 tests d'intégration ciblés avec adaptateur mémoire : 5 réussis, 0 échec |

Contrôle syntaxique des modules HTTP et du dépôt mémoire : réussi. Archive ZIP : contrôle d’intégrité réussi.

La version 2.5 protège les transitions d'échange par une session authentifiée et ignore tout `actorId` transmis par le client. Les tests ciblés ne remplacent pas une validation sur PostgreSQL réel ni un audit de sécurité avant production.

| 2.6 | Routes HTTP annonces (création authentifiée, recherche publique, modification et statut propriétaire) | 7 tests ciblés exécutés : 7 réussis, 0 échec |
| 2.6 | Contrôle syntaxique des modules modifiés | Réussi |

Les tests 2.6 utilisent l’adaptateur mémoire. Le serveur assemble désormais le dépôt PostgreSQL des annonces lorsque `DATABASE_URL` est défini, mais aucune instance PostgreSQL réelle n’a été utilisée dans cette validation. Les tests des versions antérieures n’ont pas été rejoués.

| 2.7 | Parcours échange direct/circulaire, consentements, réservation en bloc, démarrage, confirmations et annulation (adaptateur mémoire) | 10 tests exécutés : 10 réussis, 0 échec |
| 2.7 | Contrôle syntaxique des modules workflow et serveur | Réussi |

Les tests 2.7 sont ciblés sur les nouvelles règles. Le dépôt PostgreSQL a été écrit avec transactions et verrouillage de lignes, mais aucune instance PostgreSQL réelle n'a été utilisée. Les versions antérieures ne sont pas rejouées.

| 2.8 | Négociation versionnée : historique immuable, révision des conditions/annonces, invalidation de tous les consentements, interdiction après démarrage | 13 tests du workflow exécutés : 13 réussis, 0 échec (dont les 10 cas du workflow 2.7 rejoués dans le même fichier) |
| 2.8 | Migration 006 : snapshots des versions de conditions et index d'expiration | Contrôle syntaxique JavaScript réussi ; migration SQL relue statiquement, non appliquée à une base PostgreSQL réelle |

La durée de validité initiale est de 72 heures. Dans cette version, l'expiration est appliquée lors d'une action de consentement ou de révision ; le balayage automatique périodique reste à construire. Les validations des autres modules n’ont pas été rejouées. Les 10 tests du workflow 2.7 ont toutefois été réexécutés avec les 3 nouveaux tests 2.8 dans le même fichier.

| 2.9 | Expiration des échanges échus (annulation, libération conditionnelle des annonces, idempotence) | 2 tests exécutés : à confirmer dans le rapport d'exécution |
| 2.9 | Worker périodique et adaptateur PostgreSQL maintenance/outbox | 1 test de contrat worker ; contrôle syntaxique ciblé |
| 2.9 | Migration 007 : outbox durable et fan-out générique déclenché par les événements d'échange | Inspection statique uniquement ; migration non appliquée à PostgreSQL réel |

La livraison des notifications vers un fournisseur externe n'est pas encore activée : aucune intégration FCM/APNs/Web Push/SMS n'est revendiquée. Le worker d'expiration démarre avec le serveur. La validation de concurrence et l'exécution sur PostgreSQL réel restent à faire.


| 3.0 | Unification du magasin d’échanges mémoire entre méthodes legacy et workflow | 4 tests ciblés exécutés : 4 réussis, 0 échec |
| 3.0 | Garde HTTP : refus de la route générique `/transition` pour les échanges gérés par le workflow | Couvert par le test HTTP ciblé ci-dessus |
| 3.0 | Contrôle syntaxique `npm run check` | Réussi |

Les tests 3.0 ont été exécutés uniquement sur le nouveau périmètre d’unification. Aucun test antérieur inchangé n’a été rejoué. Les tests utilisent l’adaptateur mémoire ; ils ne valident ni le comportement PostgreSQL réel, ni les migrations, ni la concurrence de production. La route générique conserve son usage pour les anciens enregistrements qui ne sont pas gérés par le workflow.

| 3.1 | Outbox PostgreSQL : baux de traitement, reprise des notifications bloquées après crash, verrouillage `SKIP LOCKED`, clôture/retry conditionnés au worker propriétaire | 3 tests ciblés exécutés : résultats consignés après exécution |
| 3.1 | Migration 008 : colonnes de bail et index partiel | Inspection statique uniquement ; migration non appliquée sur PostgreSQL réel |

Les baux empêchent qu'une notification reste indéfiniment en `PROCESSING` après l'arrêt brutal d'un worker. Ils ne fournissent pas encore un transport FCM/APNs/Web Push : la livraison réelle et l'idempotence côté fournisseur restent à intégrer.

## TROC 3.2 — revendication exclusive des annonces
- Ajout de `database/migrations/009_active_listing_claims.sql` : revendication unique par annonce dès l'affectation à une proposition, y compris avant consentement complet.
- Ajout de déclencheurs de libération lors de la suppression d'une affectation ou du passage à un état terminal (`COMPLETED`, `CANCELLED`, `REJECTED`).
- La reprise des données existantes échoue en cas de doublon actif : résolution manuelle obligatoire avant migration.
- Tests de contrat SQL : résultats consignés après exécution ci-dessous.
- Limite : migration non exécutée sur PostgreSQL réel ; la concurrence entre deux connexions reste à valider sur une instance réelle.
- `npm run check` : réussi.
- `node --test tests/active-listing-claims-schema.test.mjs` : 4/4 réussis.
- `npm test` : 68/68 réussis (suite complète de la version 3.2).
- PostgreSQL réel : non exécuté ; aucun client/serveur PostgreSQL ou Docker n'est disponible dans cet environnement.
- Archive : créée après validation ; intégrité ZIP contrôlée séparément.

## TROC 3.3 — installation et exploitation PostgreSQL
- Runner de migrations avec verrou consultatif, journal des migrations et contrôle SHA-256 des fichiers déjà appliqués.
- Environnement PostgreSQL local Docker Compose, port lié à localhost.
- Scripts de sauvegarde custom-format, vérification du dump et empreinte SHA-256 ; restauration destructive avec confirmation explicite.
- Tests ciblés `tests/migration-runner.test.mjs` : 4/4 réussis.
- Contrôle syntaxique `npm run check` : réussi.
- Suite complète `npm test` : 72/72 réussis. Les tests des versions antérieures ont été rejoués dans cette suite complète.
- Limite : aucun Docker, `psql`, `pg_dump` ou serveur PostgreSQL n'est disponible dans l'environnement courant ; aucune exécution réelle des migrations, sauvegarde ou restauration n'est revendiquée.

## TROC 3.4 — cohérence des comptes professionnels et révocation des sessions
- Migration 010 : contrôle préalable des incohérences existantes entre propriétaire d'annonce et propriétaire du compte professionnel ; la migration s'arrête explicitement si elle en détecte.
- Clé étrangère composite : une annonce rattachée à un compte professionnel doit appartenir au même utilisateur.
- Déclencheur PostgreSQL : toute transition de compte hors `ACTIVE` révoque les sessions encore actives.
- Index partiel pour faciliter le nettoyage des sessions expirées.
- Tests ciblés `tests/account-ownership-security.test.mjs` : à exécuter ; ils vérifient les contrats SQL statiquement, pas l'exécution PostgreSQL.
- Tests ciblés `tests/account-ownership-security.test.mjs` : 4/4 réussis.
- `npm run check` : réussi.
- Suite complète `npm test` : 76/76 réussis.
- Endpoint `/health` : version annoncée alignée sur `3.4.0`.
- Limite : validation statique du SQL uniquement ; migration 010 non appliquée à PostgreSQL réel. Les tests complets n'exécutent pas de base PostgreSQL.

## TROC 3.5 — continuité, état de référence et intégrité des livraisons
- Ajout de `docs/PROJECT_STATE.md` : point de reprise canonique pour les décisions produit, l'architecture, les règles métier et l'état technique vérifiable.
- Ajout de `docs/PROJECT_CONTINUITY.md` : procédure de sauvegarde indépendante et de reprise dans une nouvelle conversation.
- Ajout de `scripts/release-manifest.js` : génération et vérification d'un inventaire SHA-256 des fichiers du paquet, hors manifeste, `.git` et `node_modules`.
- Tests ciblés `tests/release-manifest.test.mjs` : 5 cas couvrant création, intégrité, modification, ajout/suppression et format invalide.
- La vérification d'empreintes détecte les altérations mais ne constitue pas une sauvegarde : une copie indépendante reste nécessaire.


## TROC 3.6 — audit de cohérence de livraison
- Avant modification, la version 3.5 a été extraite et contrôlée : `npm test` = 81/81 réussis ; `npm run check` réussi ; `npm run release:verify` = `MANIFEST_OK checked=63 missing=0 added=0 changed=0`.
- Anomalie découverte : l’archive 3.5 utilisait le dossier racine `TROC_3.3/`, bien que `package.json` indique 3.5.0 ; `/health` renvoyait encore 3.4.0.
- Correction en 3.6 : dossier racine `TROC_3.6/`, version package 3.6.0, version `/health` 3.6.0 et test HTTP de non-régression.
- `npm test` : 82 tests exécutés, 82 réussis, 0 échec.
- `npm run check` : réussi.
- `npm run release:manifest` : 63 fichiers inscrits.
- `npm run release:verify` : `MANIFEST_OK checked=63 missing=0 added=0 changed=0`.
- `unzip -t TROC_3.6.zip` : aucune erreur d’archive.
- Les tests sont principalement unitaires, adaptateurs mémoire et contrats/pools simulés ; aucune validation PostgreSQL réelle n’est revendiquée.

## TROC 3.7 — parité des revendications d'annonces dans l'adaptateur mémoire
- Correction d'un écart découvert pendant l'audit : la migration PostgreSQL 009 imposait une revendication dès la création de proposition, mais l'adaptateur mémoire ne reproduisait pas cette exclusivité.
- Ajout d'une carte de revendications actives dans l'adaptateur mémoire ; détection des doublons à l'initialisation des données, création, révision, expiration, annulation et clôture.
- Ajout de tests ciblés couvrant le conflit entre propositions, le conflit lors d'une révision, la libération après annulation et le cycle de clôture.
- `npm test` : 86/86 réussis, 0 échec.
- `npm run check` : réussi.
- `npm run release:manifest` : 65 fichiers inscrits ; `npm run release:verify` : `MANIFEST_OK checked=65 missing=0 added=0 changed=0`.
- Limite : ces tests valident l'adaptateur mémoire. La concurrence PostgreSQL réelle et les migrations restent à valider sur une instance PostgreSQL.


## TROC 3.8 — alignement de la livraison et reprise documentaire
- Base 3.7 extraite depuis la bibliothèque ; `npm test` exécuté avant modification : 86/86 réussis.
- Anomalie constatée : archive nommée 3.7 mais dossier racine interne `TROC_3.6/`.
- Correction : dossier racine `TROC_3.8/`, `package.json` 3.8.0, endpoint `/health` 3.8.0 et test HTTP mis à jour.
- Mise à jour de `PROJECT_STATE.md`, `PROJECT_CONTINUITY.md` et README.
- Tests après modification et manifeste : résultats consignés dans la livraison 3.8 après exécution.
- Limites inchangées : aucune migration appliquée à PostgreSQL réel ; aucune application Flutter/Next.js intégrée ; notifications externes non raccordées ; modules profils complets, messagerie, photos, réputation, modération et administration à intégrer.

## TROC 3.9 — durcissement HTTP
- Base de départ : archive 3.8 extraite depuis la bibliothèque ; avant modification, `npm test` = 86/86 réussis, `npm run check` réussi et manifeste `MANIFEST_OK checked=65 missing=0 added=0 changed=0`.
- Ajout d'en-têtes de sécurité HTTP sur les réponses JSON et les réponses de connexion/déconnexion : `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: strict-origin-when-cross-origin` et `Cache-Control: no-store`.
- Lecture JSON limitée à 1 000 000 octets ; rejet anticipé si `Content-Length` dépasse la limite, et réponse HTTP 413 `BODY_TOO_LARGE` si le flux dépasse la limite.
- Deux tests de non-régression ajoutés pour le dépassement déclaré et le dépassement constaté pendant la lecture ; assertions ajoutées pour les en-têtes.
- `npm test` : 88/88 réussis.
- `npm run check` : réussi.
- Limites : cette version ne réalise toujours pas de validation PostgreSQL réelle ni d'audit de sécurité indépendant. Les en-têtes sont une défense complémentaire et ne remplacent pas TLS correctement configuré, une politique CSRF adaptée aux cookies, une limitation de débit et une configuration de proxy de production.


## TROC 3.10.0 — profils utilisateurs
- Ajout de `GET /api/v1/profile`, `PUT /api/v1/profile` et `GET /api/v1/profiles/:userId`.
- Visibilité `PUBLIC`/`PRIVATE` appliquée dans les deux adaptateurs.
- Validation des champs de profil et tests HTTP d'accès privé/non authentifié.
- Suite complète : à confirmer par exécution dans cette livraison.
- PostgreSQL réel : non exécuté.


## TROC 3.11.0 — annonces visibles depuis un profil
- Ajout `GET /api/v1/profiles/:userId/listings` ; vérification de visibilité du profil avant consultation.
- Adaptateur mémoire : filtre propriétaire + `PUBLISHED`, tri récent, pagination bornée.
- Adaptateur PostgreSQL : requête paramétrée propriétaire + statut `PUBLISHED`, pagination bornée.
- Tests ajoutés : route HTTP n'expose ni brouillons ni annonces d'autres membres ; profil privé masqué ; contrat SQL propriétaire/statut/pagination.
- `npm test` : 92/92 réussis, 0 échec.
- `npm run check` : réussi.
- `npm run release:manifest` : 65 fichiers ; `npm run release:verify` : `MANIFEST_OK checked=65 missing=0 added=0 changed=0`.
- Limite : le test PostgreSQL est un test de contrat avec pool simulé, pas une validation sur serveur PostgreSQL réel.

## TROC 3.12.0 — consultation publique d'une annonce
- Ajout `GET /api/v1/listings/:listingId` : seule une annonce `PUBLISHED` est consultable ; les autres statuts et identifiants inconnus sont masqués par une réponse 404.
- La réponse peut inclure le profil du propriétaire uniquement si la visibilité de ce profil autorise le visiteur ; les profils privés restent masqués.
- Adaptateurs mémoire et PostgreSQL alignés ; requête SQL paramétrée et limitée aux annonces publiées.
- Tests HTTP : annonce publiée accessible, profil privé non exposé, brouillon et identifiant inconnu masqués.
- Tests de contrat SQL : filtre strict sur l'identifiant et le statut `PUBLISHED`.
- `npm test` : 94/94 réussis, 0 échec.
- `npm run check` : réussi.
- `npm run release:manifest` : 65 fichiers ; `npm run release:verify` : `MANIFEST_OK checked=65 missing=0 added=0 changed=0`.
- Limite : contrat PostgreSQL simulé, aucune validation sur serveur PostgreSQL réel.


## TROC 3.13.0 — fondation de sécurité des photos
- Ajout de la politique métier des photos : JPEG/PNG/WebP uniquement, 8 Mio maximum, 8 positions, affichage seulement si annonce publiée et photo approuvée.
- Migration 011 : colonnes de métadonnées et état de modération, index de lecture par annonce.
- Tests : politique de formats, taille, positions et affichage ; contrat de migration.
- Limite explicite : aucun upload réel, antivirus/inspection binaire, stockage objet ni génération d'URL signée n'est intégré. PostgreSQL réel non exécuté.


## TROC 3.14.0
- Ajout du service de stockage local privé : noms générés par UUID, écriture exclusive, permissions 0700/0600, validation des signatures JPEG/PNG/WebP et rejet des clés de chemin arbitraires.
- Tests ajoutés pour le cycle de stockage, les signatures falsifiées, les limites de taille et les tentatives de traversal.
- Le service n'est pas encore branché à l'API ni à PostgreSQL ; aucune réception HTTP de fichier ni URL signée n'est disponible.
- Validation complète à exécuter avant livraison.
- Après alignement du test `/health` sur 3.14.0 : `npm test` et `npm run check` exécutés ; résultats finaux consignés après vérification ci-dessous.
- Résultat final confirmé après correction du test de version `/health` : `npm test` 103/103 réussis, 0 échec ; `npm run check` réussi ; manifeste `MANIFEST_OK checked=70 missing=0 added=0 changed=0`.

## TROC 3.15.0 — raccordement HTTP du stockage photo privé
- Ajout `POST /api/v1/listings/:listingId/photos` : session requise, propriétaire vérifié côté serveur, flux binaire limité à 8 Mio, signature JPEG/PNG/WebP vérifiée par le stockage privé.
- Ajout `DELETE /api/v1/listings/:listingId/photos/:photoId` : suppression limitée au propriétaire de l'annonce.
- Ajout `GET /api/v1/listing-photos/:photoId` : ne sert une photo que si elle est `APPROVED` et si l'annonce est `PUBLISHED` ; réponse `404` sinon ; aucun chemin de stockage n'est exposé.
- Adaptateurs mémoire et PostgreSQL : ajout/suppression de métadonnées, choix d'une position libre parmi huit, requêtes limitées au propriétaire.
- Migration 012 : unicité de position et trigger transactionnel pour plafonner à huit photos par annonce.
- Tests HTTP : authentification, contrôle du propriétaire, signature du fichier, statut de modération, suppression ; tests de contrat SQL ajoutés.
- PostgreSQL réel non exécuté ; stockage local uniquement ; aucun outil de modération ni statut APPROVED administrable dans cette version ; pas de scan antivirus, rééchantillonnage, suppression EXIF ou stockage objet distribué.


## TROC 3.16.0 — modération administrateur des photos
- Migration 013 : rôle `users.role` (MEMBER par défaut, ADMIN), table d'audit `listing_photo_moderation_events`.
- Authentification enrichie avec le rôle issu de la session/base ; aucune possibilité d'auto-promotion via API.
- `GET /api/v1/admin/listing-photos/pending` : réservé aux ADMIN, pagination bornée, sans clé de stockage.
- `PATCH /api/v1/admin/listing-photos/:photoId/moderation` : approbation/rejet depuis PENDING uniquement ; motif obligatoire de 5 à 500 caractères pour un rejet ; journalisation transactionnelle en PostgreSQL.
- Tests HTTP mémoire : accès non authentifié/refus membre, accès admin, approbation, rejet motivé, prévention de double modération.
- La migration 013 n'a pas été exécutée sur un serveur PostgreSQL réel ; la promotion initiale d'un administrateur reste une opération DBA hors API.


## TROC 3.17.0 — sécurité communautaire
- Migration 014 : `user_blocks`, `user_reports`, `user_report_events`, contraintes de cible, auto-signalement, états et audit.
- Ajout API de signalement d'annonces/membres, file de revue réservée ADMIN, décisions motivées, API de blocage privé et réversible.
- Tests : accès membre/admin, confidentialité de la file, validation et doublons, auto-signalement, audit/revue unique, blocage idempotent et retrait.
- Limites : blocage non encore raccordé aux propositions d'échange ou messagerie ; PostgreSQL réel non exécuté ; migration 014 non appliquée en environnement réel.
- Résultats de validation de la livraison consignés après exécution complète ci-dessous.
- Résultat final : `npm test` 119/119 réussis, 0 échec ; `npm run check` réussi ; manifeste SHA-256 `MANIFEST_OK checked=77 missing=0 added=0 changed=0`.


## TROC 3.18.0 — application des blocages au workflow d'échange
- Ajout de contrôles de blocage bidirectionnels entre toutes les paires de participants à la création d'échanges directs/circulaires.
- Révision et consentement refusés si un blocage est créé après la proposition ; le déblocage autorise les nouvelles propositions.
- Tests de régression : paire bloquée, blocage en cours de négociation, déblocage.
- Résultat final : `npm test` 124/124 réussis, 0 échec ; `npm run check` réussi ; manifeste SHA-256 `MANIFEST_OK checked=77 missing=0 added=0 changed=0`.
- Limite : PostgreSQL testé par contrats/mocks seulement, pas de serveur réel ; messagerie non développée.


## TROC 3.19.0 — sérialisation transactionnelle des blocages
- Ajout de verrous consultatifs transactionnels PostgreSQL par paire de membres, avec tri déterministe.
- Création, révision, consentement et démarrage d'échange prennent les verrous avant de contrôler les blocages.
- Blocage et déblocage prennent le même verrou avant mutation ; les opérations concurrentes sont donc sérialisées.
- Vérification de code/contrats uniquement : aucun serveur PostgreSQL ni Docker/psql disponible dans l'environnement ; aucune validation réelle revendiquée.
- Résultat final 3.19.0 : `npm test` 126/126 réussis, 0 échec ; `npm run check` réussi ; manifeste SHA-256 `MANIFEST_OK checked=78 missing=0 added=0 changed=0`.

## TROC 3.20.0 — diagnostic des migrations PostgreSQL
- Ajout d'un comparateur pur pour distinguer migrations appliquées, en attente, checksum divergents et versions enregistrées inconnues du code courant.
- Ajout de `npm run db:status`, qui utilise `BEGIN READ ONLY` et ne modifie pas le schéma ; il ne remplace pas l'exécution des migrations ni les tests d'intégration.
- Tests unitaires ajoutés pour état aligné et trois catégories d'écart.
- Version du endpoint `/health` alignée sur 3.20.0.
- Résultat final : `npm test` 128/128 réussis, 0 échec ; `npm run check` réussi ; manifeste SHA-256 `MANIFEST_OK checked=81 missing=0 added=0 changed=0`. La commande `db:status` n'a pas été exécutée faute de base PostgreSQL réelle configurée.


## TROC 3.21.0 — harnais de tests PostgreSQL live
- Ajout du lanceur `scripts/postgres-integration.js` et de `npm run test:postgres`.
- Garde-fou : variable distincte `TROC_TEST_DATABASE_URL` obligatoire et nom de base contenant `test` ; refus avant toute migration si absent/non conforme. Le script ne crée ni ne supprime la base elle-même.
- Trois scénarios live ajoutés : registre des 15 migrations, deux insertions concurrentes sur une annonce unique (une seule acceptée), rollback transactionnel après annonce indisponible. Les fixtures créées par les tests sont supprimées.
- `npm test` : 128 réussis, 0 échec, 3 tests PostgreSQL live ignorés (absence de `TROC_TEST_DATABASE_URL`).
- `npm run check` réussi ; manifeste : `MANIFEST_OK checked=83 missing=0 added=0 changed=0` avant mise à jour finale du manifeste.
- Aucun serveur PostgreSQL réel disponible : aucune validation live revendiquée.

## TROC 3.22.0 — premier client web
- Ajout de `web/index.html`, `web/styles.css`, `web/app.js` : interface responsive et premiers parcours annonces/authentification/publication.
- Ajout de tests de contrat statiques du client web : présence des formulaires et routes, zones de statut accessibles, rendu sans `innerHTML`, cookie same-origin et points de rupture responsive.
- Mise à jour de `package.json` et de `/health` à 3.22.0.
- Résultats de validation à consigner après exécution de la suite complète et du contrôle de manifeste.
- Limites : tests statiques, pas de navigateur réel, pas de serveur PostgreSQL réel, pas d'hébergement HTTPS/reverse proxy configuré.


## Mise à jour 3.23.0
Interface web enrichie d'un espace personnel (lecture/édition du profil, visibilité publique/privée et déconnexion). Tests du client web renforcés. Les tests réels PostgreSQL et le déploiement restent à effectuer.

## TROC 3.23.0 — espace personnel web
- 131 tests réussis, 0 échec ; 3 tests PostgreSQL live ignorés faute de `TROC_TEST_DATABASE_URL` et de serveur disponible.
- `node --check` sur le client web et les modules ciblés : réussi ; `npm run check` : réussi.
- Manifeste : 88 fichiers ; `npm run release:verify` : 88 vérifiés, 0 manquant, 0 ajouté, 0 modifié.
- Fonctionnalités web : lecture/édition du profil, choix PUBLIC/PRIVATE, restauration de session via endpoint profil, déconnexion.
- Non validés : navigateur réel, HTTPS, PostgreSQL réel, déploiement web public.

## TROC 3.24.0 — consultation publique des annonces et profils
- Les cartes d'annonces ouvrent désormais le détail via `GET /api/v1/listings/:listingId`.
- Le détail affiche le profil propriétaire uniquement lorsque l'API le rend visible ; les profils privés restent masqués côté serveur.
- Depuis le détail, ouverture du profil public et affichage de ses annonces publiées via `GET /api/v1/profiles/:userId` et `/listings`.
- Les contenus API sont insérés avec `textContent` et des éléments DOM, sans `innerHTML`.
- Tests : `npm test` = 132 réussis, 0 échec, 3 tests PostgreSQL live ignorés faute de base dédiée ; navigateur réel non testé.
- Limites : aucune validation PostgreSQL réelle, aucune livraison mobile, aucun hébergement/déploiement web configuré.

## TROC 3.25.0 — création de proposition directe depuis le web
- Ajout de `GET /api/v1/my/listings`, authentifié et limité aux annonces publiées appartenant au membre connecté.
- Ajout d'un formulaire web de proposition directe depuis le détail d'une annonce, avec sélection d'une annonce personnelle et conditions facultatives.
- Envoi via `POST /api/v1/exchanges` ; les contrôles serveur existants restent la source d'autorité (appartenance, état publié, blocage, participants et réservation exclusive).
- L'autre membre ne donne aucun consentement implicite : le statut initial reste `PROPOSED` et le consentement individuel demeure requis.
- Premier passage `npm test` : 132 réussis, 1 échec (version `/health` restée à 3.24.0), 3 tests PostgreSQL live ignorés. Correction de la version health effectuée ; suite à relancer.
- Validation finale après correction du numéro de version : `npm test` = 134 réussis, 0 échec, 3 tests PostgreSQL live ignorés.
- `npm run check` réussi ; `npm run release:manifest` écrit un manifeste de 88 fichiers ; `npm run release:verify` = `MANIFEST_OK checked=88 missing=0 added=0 changed=0`.
- `node --check web/app.js` est inclus dans `npm run check`. Aucun navigateur réel, serveur PostgreSQL réel ou déploiement HTTPS n'a été utilisé.
- Test HTTP ciblé ajouté pour `GET /api/v1/my/listings` : refuse une session absente et ne renvoie que les annonces publiées appartenant au membre authentifié. Suite finale mise à jour : 134 réussis, 0 échec, 3 tests PostgreSQL live ignorés.


## TROC 3.26.0

- `npm test`: 136 passed, 0 failed, 3 skipped (PostgreSQL live tests; no `TROC_TEST_DATABASE_URL`).
- `npm run check`: passed.
- Web client contract includes member exchange inbox and lifecycle controls.
- No browser E2E or real PostgreSQL execution.


## TROC 3.27.0 — interface de négociation
- Ajout dans « Mes échanges » de l’état des consentements individuels par participant.
- Ajout de l’accès à l’historique des versions des conditions via `GET /api/v1/exchanges/:id/terms-history`.
- Ajout d’un formulaire de révision des conditions via `PUT /api/v1/exchanges/:id/revision`. La règle serveur existante crée une nouvelle version et invalide les consentements antérieurs ; l’interface l’explique explicitement.
- Les contenus sont construits avec les API DOM et `textContent`, sans `innerHTML`.
- Tests automatisés à confirmer dans le présent jalon ; PostgreSQL live et navigateur réel non exécutés.


## TROC 3.28.0 — révision des annonces
- Ajout d’un sélecteur d’annonce personnelle dans l’éditeur de révision web.
- Les annonces des autres participants sont conservées dans le payload ; la validation finale reste côté serveur.
- Ajout d’un test de contrat client couvrant le remplacement d’annonce et le maintien du consentement versionné.
- `npm test` : 137 réussis, 0 échec, 3 ignorés (tests PostgreSQL réels sans base de test configurée).
- `npm run check` et contrôles syntaxiques web/API réussis. Manifeste : 88 fichiers, 0 manquant, 0 ajouté, 0 modifié après génération.
- ZIP vérifié ; aucun test navigateur ni PostgreSQL réel exécuté.

## TROC 3.29.0 — messagerie privée
- Migration 015 : table `exchange_messages`, contrainte composite garantissant que l'expéditeur participe à l'échange, texte non vide limité à 4 000 caractères, index de chronologie. Contrôle statique uniquement ; non appliquée sur PostgreSQL réel.
- Adaptateur mémoire et adaptateur PostgreSQL : lecture paginée, envoi transactionnel, validation du statut de l'échange, vérification du participant et des blocages ; verrous consultatifs partagés avec le mécanisme de blocage PostgreSQL.
- Routes HTTP authentifiées GET/POST sur `/api/v1/exchanges/:id/messages` ; contrôle d'accès participant, validation de message et erreurs HTTP dédiées.
- Interface web : conversation au niveau de chaque échange ; contenu inséré avec `textContent` via helper DOM, formulaire limité à 4 000 caractères.
- Tests automatisés après intégration : à confirmer après le passage complet final. Les tests PostgreSQL live (désormais 4 scénarios) restent ignorés sans `TROC_TEST_DATABASE_URL`. Aucun navigateur réel exécuté.
- Limites : pas de WebSocket/temps réel, accusés de lecture, notifications connectées, modération de messages ni limitation distribuée de débit.
- Validation finale 3.29.0 : `npm test` = **145 réussis, 0 échec, 4 ignorés** (quatre scénarios PostgreSQL live sans `TROC_TEST_DATABASE_URL`). `npm run check` réussi ; contrôles syntaxiques API, client web et adaptateurs réussis.
- Manifeste final : **92 fichiers**, `MANIFEST_OK checked=92 missing=0 added=0 changed=0`.
- Aucun PostgreSQL réel, navigateur réel, déploiement ou service WebSocket utilisé dans cette validation.


## TROC 3.30.0 — outbox des messages privés
- Ajout du fan-out transactionnel `EXCHANGE_MESSAGE` vers les autres participants d'un échange, sans exposer le corps du message dans le payload de notification.
- Adaptateur mémoire aligné ; tests couvrant destinataires, absence du contenu privé, SQL d'enqueue et rollback si l'outbox est indisponible.
- Validation finale : `npm test` = **146 réussis, 0 échec, 4 ignorés** (tests PostgreSQL live sans base de test configurée) ; `npm run check` réussi. Aucun fournisseur push ni PostgreSQL réel n'est connecté dans cet environnement.


## TROC 3.31.0 — worker de livraison des notifications
- Worker isolé : claim batch, livraison par fournisseur injecté, confirmation SENT, retry sur erreur, traitement des résultats obsolètes.
- Adaptateur HTTP : HTTPS obligatoire, bearer token facultatif, timeout, clé d'idempotence, aucun texte du message dans le payload.
- Tests ciblés `tests/notification-delivery-worker.test.mjs` : succès, retry avec code d'erreur assaini, HTTPS/idempotence, validation des dépendances.
- Intégration serveur facultative via `NOTIFICATION_DELIVERY_URL`, désactivée par défaut et refusée sans `DATABASE_URL`.
- À confirmer après exécution : suite complète, check, manifeste et archive. PostgreSQL réel et passerelle externe non testés.
- `npm test` : 154 tests exécutés, 150 réussis, 0 échec, 4 ignorés (tests PostgreSQL live sans base configurée).
- `npm run check` : réussi.
- `npm run release:manifest` : 95 fichiers ; `npm run release:verify` : `MANIFEST_OK checked=95 missing=0 added=0 changed=0`.
- `src/http/app.js` `/health` et `package.json` annoncent `3.31.0`.
- PostgreSQL réel, fournisseur push externe et test navigateur : non exécutés.

## TROC 3.33.0 — accusés de lecture

- Ajout migration 016 et contraintes d'intégrité des reçus de lecture.
- Adaptateurs mémoire et PostgreSQL, routes authentifiées, consultation des reçus réservée à l'expéditeur, et marquage des messages entrants par le client web.
- `npm test` : 158 tests, 154 passés, 0 échec, 4 ignorés (tests PostgreSQL live sans `TROC_TEST_DATABASE_URL`).
- `npm run check` : réussi.
- Pas de PostgreSQL réel ni de navigateur réel ; ces résultats ne valent pas validation de production.

## TROC 3.33.0 — messagerie temps réel SSE
- Ajout du flux authentifié `GET /api/v1/exchanges/:id/messages/events`, réservé aux participants.
- Ajout de `LISTEN/NOTIFY` PostgreSQL et publication transactionnelle de métadonnées de message après commit ; connexion LISTEN dédiée à chaque abonné.
- Adaptateur mémoire avec diffusion événementielle ; client web rafraîchit le fil à réception.
- Données diffusées limitées à l'identifiant d'échange, l'identifiant de message et l'expéditeur ; aucun contenu privé dans le flux.
- Suite automatisée : résultats consignés après exécution ci-dessous ; tests PostgreSQL live restent ignorés sans `TROC_TEST_DATABASE_URL`.
- Résultat final confirmé : `npm test` = 156 réussis, 0 échec, 4 ignorés (intégrations PostgreSQL live faute de base dédiée) ; `npm run check` réussi.


## TROC 3.33.1 — correction d'une assertion d'intégration
- Inspection de l'archive 3.33.0 récupérée de la bibliothèque : 16 migrations SQL `001` à `016`.
- Correction du test PostgreSQL live qui attendait à tort 15 lignes alors que son nom annonçait 16.
- Version package et endpoint health : 3.33.1.
- PostgreSQL réel : non exécuté, aucun serveur/client PostgreSQL ou Docker disponible dans cet environnement.

## Mise à jour documentaire sur TROC 3.33.1 — procédure PostgreSQL
- Ajout de `docs/POSTGRESQL_VALIDATION_RUNBOOK.md` avec les étapes de création d'une base Docker isolée nommée `troc_test`, lancement des contrôles, périmètre des quatre tests live présents, conservation des résultats et suppression du volume jetable.
- `npm run test:postgres` n'a pas été exécuté pendant cette mise à jour documentaire ; aucun PostgreSQL réel n'est donc validé ici.
- Aucun changement applicatif ; version package maintenue à 3.33.1.

## TROC 3.34.0 — extension des tests d'intégration PostgreSQL
- Ajout d'un cinquième scénario live : abonnement réel `LISTEN/NOTIFY`, émission d'un message par l'adaptateur PostgreSQL, vérification de l'événement reçu après commit, contrôle de l'outbox (destinataire exact et absence du corps privé), accusé de lecture persistant et idempotent, et restriction de consultation des reçus à l'expéditeur.
- Le scénario est conditionné à `TROC_TEST_DATABASE_URL` et reste ignoré si aucune base de test n'est configurée.
- Version package, endpoint `/health` et contrat HTTP alignés sur `3.34.0`.
- Résultats d'exécution à consigner après les contrôles de cette livraison. Aucun résultat PostgreSQL réel ne sera revendiqué sans base dédiée effective.

- Résultats 3.34.0 : `npm test` = **161 tests, 156 passés, 0 échec, 5 ignorés** (les cinq scénarios PostgreSQL live, car `TROC_TEST_DATABASE_URL` est absente). `npm run check` réussi. `npm run release:manifest` : 96 fichiers ; `npm run release:verify` : `MANIFEST_OK checked=96 missing=0 added=0 changed=0`.
- Vérification environnement : aucun exécutable `docker`, `podman`, `psql`, `postgres` ou `initdb` disponible. PostgreSQL réel, SSE sur serveur réel, accusés de lecture réels et livraison push restent non validés.


## TROC 3.35.0 — resynchronisation client SSE
- Le client web ne ferme plus `EventSource` à chaque événement ; il s'appuie sur la reconnexion automatique native.
- Resynchronisation via `GET /messages?limit=50` à l'ouverture/reconnexion et à chaque notification SSE ; les données d'événement ne sont pas utilisées comme source de contenu.
- Verrou anti-chevauchement et mise en file d'une actualisation supplémentaire ; fermeture du fil nettoie le flux et empêche les rafraîchissements ultérieurs.
- Test de contrat ajouté pour le maintien du flux, les déclencheurs de resynchronisation et le regroupement des actualisations.
- Validation de cette livraison à renseigner après exécution ci-dessous.
- Résultats TROC 3.35.0 : `npm test` = **162 tests, 157 réussis, 0 échec, 5 ignorés** (les cinq scénarios PostgreSQL live, faute de `TROC_TEST_DATABASE_URL`). `npm run check` réussi ; `node --check web/app.js` et `node --check src/http/app.js` réussis.
- Manifeste : 96 fichiers, `MANIFEST_OK checked=96 missing=0 added=0 changed=0`.
- Environnement : aucun binaire `docker`, `podman`, `psql`, `postgres` ou `initdb` trouvé. Aucun navigateur réel, PostgreSQL réel ou test de coupure réseau réel exécuté.


## TROC 3.36.0 — sécurité des connexions
- Ajout d'un limiteur mémoire par e-mail normalisé et adresse réseau : 8 échecs / 15 minutes par défaut ; réponse 429 avec Retry-After ; remise à zéro après authentification réussie.
- Couverture : tests unitaires du limiteur, isolation par source, expiration de fenêtre, réinitialisation, service d'authentification et contrat HTTP.
- `npm test` : 165 tests, 160 réussis, 0 échec, 5 ignorés (intégrations PostgreSQL live sans `TROC_TEST_DATABASE_URL`).
- `npm run check` : réussi ; contrôles syntaxiques API et tests ciblés réussis.
- Non validé : PostgreSQL réel, multi-instance, charge, navigateur réel, déploiement. Limiteur local au processus ; remplacement distribué requis avant déploiement horizontal.


## TROC 3.37.0 — révocation des sessions multi-appareils
- `npm test` : **169 tests, 164 réussis, 0 échec, 5 ignorés** (cinq tests PostgreSQL live sans `TROC_TEST_DATABASE_URL`).
- Tests ajoutés : révocation simultanée de deux sessions par `POST /api/v1/auth/logout-all`, refus sans authentification, contrat du dépôt PostgreSQL sur compte actif/session non révoquée/non expirée et révocation par utilisateur.
- Adaptateur mémoire : sessions révoquées pour l'utilisateur ; recherche de session n'accepte que les comptes `ACTIVE`.
- À valider séparément : vraie base PostgreSQL, navigateur réel, protection CSRF complète, test multi-instance, déploiement et audit externe.


## TROC 3.38.0 — protection CSRF par contrôle d'origine
- Ajout du contrôle centralisé sur les méthodes mutantes quand le cookie de session est utilisé sans Bearer : `Origin` doit être HTTP(S) et son hôte doit correspondre à `Host`; `Sec-Fetch-Site`, s'il est fourni, doit être `same-origin`. Refus HTTP 403 avec code stable.
- Tests ciblés : origine intersite refusée, origine absente refusée, `Sec-Fetch-Site: same-site` refusé, appel Bearer indépendant d'Origin. Suite HTTP ciblée : 18/18 réussis.
- Résultats complets à consigner après la suite complète et `npm run check`.
- Non validé : navigateur réel, proxy inversé de production, audit CSRF indépendant, PostgreSQL réel et déploiement.
- Résultats TROC 3.38.0 : `npm test` = **172 tests, 167 réussis, 0 échec, 5 ignorés** (cinq tests PostgreSQL live sans `TROC_TEST_DATABASE_URL`). `npm run check` réussi. Suite HTTP ciblée : 18/18 réussis.
- Manifeste : **98 fichiers**, `MANIFEST_OK checked=98 missing=0 added=0 changed=0`.
- Version package : 3.38.0 ; endpoint `/health` : 3.38.0.
- Aucune validation navigateur réel, PostgreSQL réel, proxy inversé de production, test multi-instance, déploiement ou audit indépendant effectuée.


## TROC 3.39.0 — gestion des sessions par appareil
- Ajout de `GET /api/v1/auth/sessions` et `DELETE /api/v1/auth/sessions/:id`. Les sessions listées sont actives et non expirées ; seules les métadonnées minimales sont exposées.
- Révocation limitée au compte authentifié et à l'identifiant UUID exact ; les sessions d'autres comptes ne peuvent pas être ciblées.
- Résultats : `npm test` = **176 tests, 171 réussis, 0 échec, 5 ignorés** (tests PostgreSQL live sans `TROC_TEST_DATABASE_URL`). `npm run check` réussi.
- Manifeste : **98 fichiers**, `MANIFEST_OK checked=98 missing=0 added=0 changed=0`.
- Version package et `/health` : 3.39.0. PostgreSQL réel et navigateur non validés.


## TROC 3.40.0 — changement de mot de passe
- Ajout de POST /api/v1/auth/change-password : contrôle du mot de passe actuel, politique de robustesse, hash scrypt existant et révocation de toutes les sessions.
- Adaptateur PostgreSQL : mise à jour du hash et révocation des sessions dans une transaction unique. Adaptateur mémoire aligné.
- Test ajouté : mauvais mot de passe refusé sans couper la session, bon mot de passe accepté, anciennes sessions invalidées, ancien mot de passe refusé et nouveau accepté.
- Récupération par e-mail non implémentée ; aucun fournisseur d'envoi ni vérification d'adresse configuré.
- Résultats complets à renseigner après exécution de la suite et vérification du manifeste.


## TROC 3.41.0 — compare-and-swap changement mot de passe
- Tests ciblés (`auth-security`, `http-auth-integration`, `postgres-auth-repository-contract`) : **37 réussis, 0 échec, 0 ignoré**.
- Couverture nouvelle : deux demandes simultanées utilisant le même ancien mot de passe ne peuvent pas toutes deux écraser le mot de passe ; le contrat SQL impose `password_hash` attendu dans le `WHERE` avant révocation des sessions.
- La validation PostgreSQL réelle reste à effectuer : le test SQL du dépôt est un test de contrat statique.
- Résultats de la suite complète, du contrôle syntaxique et du manifeste à compléter après exécution de la release.
- Résultats complets TROC 3.41.0 : `npm test` = **180 tests, 175 réussis, 0 échec, 5 ignorés** (tests PostgreSQL live faute de `TROC_TEST_DATABASE_URL`).
- `npm run check` réussi ; `node --check web/app.js` réussi.
- Manifeste : **98 fichiers**, `MANIFEST_OK checked=98 missing=0 added=0 changed=0`.
- Non validé : PostgreSQL réel, navigateur réel, multi-instance, test de charge, déploiement et audit de sécurité indépendant.


## TROC 3.42.0 — limitation des tentatives de changement de mot de passe
- Ajout d'un limiteur séparé pour la route de changement de mot de passe, indexé sur l'identifiant de compte et la source réseau, avec 5 échecs / 15 minutes par défaut.
- Réponse 429 + `Retry-After` après dépassement ; compteur réinitialisé après succès.
- Tests ciblés ajoutés pour le service et la route HTTP ; le test HTTP confirme que le bon mot de passe n'est pas vérifié après blocage et que la réponse est limitée.
- Limite : limiteur local en mémoire, non coordonné entre instances. Les tests de service/HTTP n'établissent ni comportement PostgreSQL réel, ni résistance à la charge.

## TROC 3.43.0 — limite globale des changements de mot de passe
- Ajout d'une limite par compte toutes sources confondues (10 échecs / 15 minutes), en plus de la limite par compte + source (5 / 15 minutes).
- Test ciblé : les échecs depuis plusieurs sources sont agrégés et la demande suivante est limitée.
- Résultats complets à renseigner après exécution de la suite, contrôle syntaxique, manifeste et intégrité ZIP.
- PostgreSQL réel, navigateur réel, multi-instance et déploiement non validés.
- Résultats complets TROC 3.43.0 : `npm test` = **183 tests, 178 réussis, 0 échec, 5 ignorés** (intégrations PostgreSQL live sans `TROC_TEST_DATABASE_URL`). `npm run check` réussi ; `node --check web/app.js` réussi.
- Manifeste : **98 fichiers**, `MANIFEST_OK checked=98 missing=0 added=0 changed=0`. ZIP vérifié par `unzip -t`.
- PostgreSQL réel, navigateur réel, multi-instance, charge, déploiement et audit indépendant non validés.


## TROC 3.44.0 — couverture d'intégration PostgreSQL pour l'authentification
- Ajout d'un test PostgreSQL live ciblé sur `createPostgresAuthRepository.updatePasswordAndRevokeSessions`.
- Vérifications prévues sur moteur réel : hash périmé rejeté sans révocation, hash correct accepté et session révoquée dans la même transaction.
- Le test reste conditionnel à `TROC_TEST_DATABASE_URL` ; son ajout ne signifie pas qu'il a été exécuté ici.
- Résultats de validation locale et manifeste à renseigner après exécution des commandes de release.

- Résultats TROC 3.44.0 : `npm test` = **184 tests, 178 réussis, 0 échec, 6 ignorés** (les six scénarios PostgreSQL live, sans `TROC_TEST_DATABASE_URL`). `npm run check` et `node --check web/app.js` réussis.
- Manifeste : **98 fichiers**, `MANIFEST_OK checked=98 missing=0 added=0 changed=0`.
- Aucun exécutable Docker/Podman/PostgreSQL disponible ; le nouveau scénario d'authentification PostgreSQL est écrit mais non exécuté sur moteur réel.


## TROC 3.45.0 — intégration PostgreSQL du cycle compte/session
- Ajout d’un scénario live sur le dépôt PostgreSQL d’authentification : création de compte, détection d’e-mail en doublon, recherche du compte, création de session, lecture d’une session active, révocation et vérification de son inactivité.
- Le test crée un utilisateur isolé avec une adresse `example.invalid` et nettoie le compte via la suppression de sa fixture.
- Le scénario reste conditionnel à `TROC_TEST_DATABASE_URL` ; il n’est pas réputé exécuté tant que cette variable ne cible pas une base jetable dédiée.
- Résultats TROC 3.45.0 : `npm test` = **185 tests, 178 réussis, 0 échec, 7 ignorés** (les sept scénarios PostgreSQL live, sans `TROC_TEST_DATABASE_URL`). `npm run check` réussi.
- Manifeste : **98 fichiers**, `MANIFEST_OK checked=98 missing=0 added=0 changed=0`.
- Aucun moteur PostgreSQL réel n’a été exécuté ici ; le nouveau scénario reste à lancer via `npm run test:postgres` sur une base jetable `*_test`.


## TROC 3.46.0 — scénario PostgreSQL du dépôt annonces
- Nouveau scénario live du dépôt PostgreSQL des annonces : insertion, consultation publique, cloisonnement par propriétaire, refus d’une tentative de modification par un tiers, modification autorisée, archivage et masquage de l’annonce archivée.
- Deux utilisateurs fixtures et une annonce sont créés ; le nettoyage est assuré par le teardown du test. Aucun schéma n'est modifié (16 migrations).
- Validation locale : `npm test` **186 tests, 178 réussis, 0 échec, 8 ignorés** ; `npm run check` réussi. Les huit tests live sont ignorés sans `TROC_TEST_DATABASE_URL`.
- Aucun test PostgreSQL réel n'a été exécuté dans cet environnement. Le scénario doit être lancé sur une base jetable dédiée dont le nom contient `test`.


## TROC 3.47.0 — réservation atomique d’un échange circulaire à trois participants
- Ajout d’un test PostgreSQL live pour un échange `CIRCULAR` réunissant trois participants et trois annonces détenues respectivement par chacun. Le test vérifie la réservation des trois annonces dans une transaction, leurs statuts `RESERVED` et l’événement `LISTINGS_RESERVED` avec le compte exact de trois annonces.
- `npm test` : **187 tests, 178 réussis, 0 échec, 9 ignorés** (neuf tests PostgreSQL live sans `TROC_TEST_DATABASE_URL`).
- `npm run check` et `node --check web/app.js` réussis.
- PostgreSQL réel non exécuté ; test ajouté mais non validé sur moteur. Migrations inchangées : 001–016.


## TROC 3.48.0 — scénarios PostgreSQL quatre participants et concurrence
- Deux nouveaux tests live sont ajoutés. Le premier crée un échange circulaire à quatre via le dépôt PostgreSQL, applique les trois consentements manquants, puis vérifie quatre réservations et quatre consentements. Le second lance deux créations concurrentes partageant une annonce et vérifie qu'une seule revendication active subsiste, sans réserver les annonces propres à la tentative perdante.
- `npm test` : **189 tests, 178 réussis, 0 échec, 11 ignorés**. Les 11 tests ignorés sont les tests PostgreSQL live, car `TROC_TEST_DATABASE_URL` n'est pas définie.
- `npm run check` : réussi.
- Le endpoint `/health`, le test HTTP de version et `package.json` sont alignés sur 3.48.0.
- PostgreSQL réel non exécuté ; aucun résultat ne doit être présenté comme une validation sur serveur PostgreSQL. Migrations inchangées : 001–016.


## Mise à jour 3.49.0 — ordre stable des verrous d’annonces
- Ajout d’un scénario PostgreSQL live qui lance simultanément deux propositions portant sur les mêmes deux annonces, mais avec les annonces fournies dans des ordres inverses. Le test exige un seul échange gagnant, un refus métier pour l’autre et deux revendications appartenant exclusivement au gagnant.
- Ajout d’un test de contrat qui vérifie que la création et la révision trient les identifiants d’annonces et utilisent `ORDER BY id FOR UPDATE` pour réduire les risques d’interblocage.
- Ce scénario PostgreSQL est conditionné à `TROC_TEST_DATABASE_URL` ; sans base de test réelle, il reste ignoré. Le test de contrat statique ne remplace pas l’exécution multi-transaction sur PostgreSQL.

## TROC 3.50.0 — expiration sûre lors d’un consentement
- Correction d’un défaut dans `consentExchange` PostgreSQL : lorsqu’un échange était expiré au moment où un participant tentait de consentir, l’état passait à `CANCELLED` mais les annonces déjà réservées et les lignes `listing_reservations` n’étaient pas libérées par cette branche.
- La branche d’expiration libère désormais les annonces `RESERVED`, supprime les réservations, annule l’échange et inscrit l’événement d’expiration dans la même transaction.
- La vérification d’appartenance au groupe intervient avant l’expiration. Un non-participant ne peut donc pas provoquer l’annulation ni être enregistré comme acteur de l’événement.
- Deux tests ciblés avec client PostgreSQL simulé vérifient la libération et l’ordre des opérations, ainsi que le refus d’un intrus. Ces tests ne remplacent pas une exécution sur un vrai serveur PostgreSQL.
- Validation locale : `npm test` **193 tests, 181 réussis, 0 échec, 12 ignorés** ; `npm run check` réussi ; `node --check web/app.js` réussi.
- Manifeste : **99 fichiers**, `MANIFEST_OK checked=99 missing=0 added=0 changed=0`.
- Les 12 tests PostgreSQL live restent ignorés sans `TROC_TEST_DATABASE_URL`. Aucune migration ajoutée : 16 migrations inchangées. PostgreSQL réel, navigateur réel, déploiement et audit indépendant non validés.



## TROC 3.52.0 — confirmations de réalisation idempotentes
- Modification du dépôt mémoire et du dépôt PostgreSQL : une confirmation répétée par le même participant ne crée pas de second événement d’audit. Le participant doit toujours être membre et l’échange doit être `IN_PROGRESS`.
- La transaction PostgreSQL verrouille l’échange avec `FOR UPDATE`, vérifie l’appartenance, n’écrit l’horodatage que s’il est absent et n’ajoute l’événement qu’à la première confirmation.
- Ajout de deux tests mémoire : répétition idempotente et refus d’un intrus.
- `npm test` : **195 tests, 183 réussis, 0 échec, 12 ignorés**. `npm run check` et `node --check web/app.js` réussis.
- `npm run release:manifest` : 99 fichiers ; `npm run release:verify` : `MANIFEST_OK checked=99 missing=0 added=0 changed=0`.
- Les 12 tests PostgreSQL live ne sont pas exécutés faute de `TROC_TEST_DATABASE_URL`. Pas de validation PostgreSQL réelle, navigateur réel, déploiement ou audit indépendant. Aucune migration ajoutée.


## TROC 3.52.0 — ouverture sécurisée d’un litige
- Ajout de `POST /api/v1/exchanges/:id/dispute`. Seul un participant peut ouvrir un litige, uniquement depuis `ACCEPTED` ou `IN_PROGRESS`.
- Un motif est obligatoire, nettoyé des espaces périphériques et limité à 20–2 000 caractères. Le dépôt mémoire et PostgreSQL appliquent la même règle.
- PostgreSQL verrouille la ligne de l’échange (`FOR UPDATE`), passe l’état à `DISPUTED` et écrit l’événement avec le motif dans `exchange_events` au sein d’une transaction. Les annonces restent revendiquées/réservées : aucun transfert ou clôture ne doit avoir lieu pendant le litige.
- Tests mémoire : ouverture par un participant, refus d’un intrus, motif trop court, refus d’un second litige. Les tests ciblés du workflow ont réussi.
- Limite explicite : cette livraison permet de signaler et figer un litige, mais ne fournit PAS encore d’interface de médiation, de décision administrative, de collecte sécurisée de pièces jointes, de délais de réponse ou de notifications. La seule issue automatisée existante demeure l’annulation par un participant ; une politique de résolution impartiale doit être conçue avant lancement.
- Aucun changement de schéma SQL : réutilisation du journal `exchange_events`. PostgreSQL réel et navigateur réel non validés.


## TROC 3.53.0 — file administrative des litiges
- Tests ciblés `admin-exchange-disputes.test.mjs` : 2/2 réussis.
- Test de contrat du dépôt PostgreSQL `postgres-admin-disputes.test.mjs` : vérifie le filtre `DISPUTED`, le dernier événement de litige et les bornes de pagination ; pool simulé, pas une instance PostgreSQL.
- Suite complète `npm test` : résultat final après alignement de la version `/health` consigné dans la livraison.
- `npm run check` : résultat final consigné dans la livraison.
- PostgreSQL réel, navigateur réel et déploiement : non exécutés.

## 3.54.0 — administrative dispute resolution
- Added ADMIN-only dispute resolution endpoint and repository methods for memory and PostgreSQL.
- Automated tests cover access control, restoring prior state, cancellation/releasing inventory, required decision reason, and preventing duplicate resolution.
- PostgreSQL transaction behavior is implemented but requires live PostgreSQL integration testing; do not treat contract/unit tests as live database validation.


## 3.55.0 — dispute freeze and persisted admin role
- Focused exchange workflow, dispute resolution, and workflow-unification tests: 29/29 passed before the role-query contract assertions were added.
- Added PostgreSQL auth repository contract assertions: persisted role is selected for user lookup by id/email and active-session lookup; public registration INSERT does not accept a role field.
- Full suite: 206 total, 194 passed, 0 failed, 12 skipped (live PostgreSQL tests require `TROC_TEST_DATABASE_URL`). `npm run check` passed.
- No migration added; existing role column is supplied by migration 013. No live PostgreSQL server was available for validation.

## 3.56.0 — one-time first administrator bootstrap
- Added migration 017 `admin_role_audit_events` table for durable privileged-role audit records.
- Added a server-side CLI bootstrap. It requires explicit confirmation, an existing ACTIVE account, no existing ADMIN, and a transaction-scoped PostgreSQL advisory lock; role update and audit event commit atomically.
- No public HTTP endpoint or registration field can grant ADMIN. Subsequent role management remains intentionally outside the public API and requires a controlled DBA process.
- New tests cover successful bootstrap and audit, existing ADMIN refusal, missing/inactive account refusal, and explicit confirmation requirement.
- Full suite: **210 tests, 198 passed, 0 failed, 12 skipped**. The skipped tests require a live `TROC_TEST_DATABASE_URL`.
- `npm run check` passed. The bootstrap script and migration were not executed against a live PostgreSQL instance. This validates application-level behavior with a simulated client, not actual database behavior.

| 3.57.0 | Suspension/réactivation administrative (adaptateur mémoire + HTTP) | 3 tests : 3 réussis |
| 3.57.0 | Contrat migration 018 et transaction PostgreSQL (inspection statique) | Réussi |
| 3.57.0 | Suite complète | 214 tests : 202 réussis, 0 échec, 12 ignorés |
| 3.57.0 | `npm run check` | Réussi |
| 3.57.0 | Manifeste | 108 fichiers : aucun fichier manquant, ajouté ou modifié après génération |

Les 12 tests ignorés requièrent une base PostgreSQL de test. Aucun test live ni déploiement réel n'a été effectué pour la version 3.57.0.


## 3.58.0 — suspension des comptes et visibilité des annonces
- Tests mémoire : annonces d'un compte suspendu absentes de la recherche, du détail et de la liste publique du propriétaire ; nouvel échange refusé si un participant est suspendu.
- Tests de contrat PostgreSQL : jointures `users.account_status='ACTIVE'` pour les annonces publiques/photos et verrou `FOR SHARE` des comptes avant verrouillage des annonces.
- Suite complète : **218 tests, 206 réussis, 0 échec, 12 ignorés**. Les 12 tests ignorés nécessitent `TROC_TEST_DATABASE_URL`.
- PostgreSQL live, navigateur réel et déploiement : non exécutés.


## 3.59.0 — suspension and existing exchange workflow
- Memory tests: proposal consent/revision freeze; in-progress completion/cancellation freeze; reserved inventory retained; workflow resumes after account reactivation.
- PostgreSQL repository contract: ACTIVE participant check uses `FOR SHARE OF u` and is called by revision, consent, start, completion confirmation, and cancellation. This is a source-contract assertion, not live DB validation.
- Full suite: **222 tests, 210 passed, 0 failed, 12 skipped**. Skipped tests require `TROC_TEST_DATABASE_URL`.
- No migration added. Live PostgreSQL, browser, and deployment tests were not run.

## 3.60.0 — suspension et messagerie privée
- Test mémoire : membre suspendu interdit d'envoi et de nouvelle souscription ; l'historique reste accessible aux autres participants et un participant actif peut encore écrire — réussi.
- Contrat PostgreSQL : envoi verrouille le compte expéditeur avec `FOR SHARE` et refuse `SUSPENDED` avant insertion du message — réussi avec client simulé.
- Flux SSE : contrôle périodique du statut via `findUserById`, événement `access-revoked` puis fermeture si le compte est suspendu — vérification syntaxique réussie ; navigateur réel non exécuté.
- Suite complète : **224 tests, 212 réussis, 0 échec, 12 ignorés**. Les 12 tests ignorés requièrent `TROC_TEST_DATABASE_URL`.
- `npm run check` : réussi. PostgreSQL réel, navigateur réel et déploiement : non exécutés.

## 3.61.0 — notifications et suspension
- Worker : un destinataire suspendu n'est pas transmis au fournisseur ; la notification est différée de 15 minutes et ne consomme pas progressivement son budget de tentatives — réussi.
- PostgreSQL : contrat de requête vérifiant la sélection des seuls destinataires `ACTIVE`, la vérification finale du statut et la remise en attente avec libération du bail — réussi avec client simulé, non équivalent à un test serveur.
- Suite complète : **227 tests, 215 réussis, 0 échec, 12 ignorés**.
- `npm run check` : réussi. Aucun test PostgreSQL live, navigateur réel ou déploiement effectué.


## 3.62.0 — préférences de notifications
- API HTTP : lecture/mise à jour authentifiées des préférences, refus des champs inconnus et maintien du canal sécurité obligatoire — testé.
- Adaptateur mémoire : valeurs par défaut et validation stricte des quatre booléens — testé.
- Worker : catégorie désactivée supprimée de la livraison sans appel fournisseur ni retries ; événements `SECURITY_*` restent livrables — testé avec faux dépôt/fournisseur.
- PostgreSQL : contrats SQL et migration 019 vérifiés statiquement ; aucune exécution sur serveur PostgreSQL.
- Tests globaux à consigner après relance finale ; navigateur réel et déploiement non exécutés.
- Suite complète finale : **235 tests, 223 réussis, 0 échec, 12 ignorés** ; `npm run check` réussi ; manifeste `111` fichiers, `missing=0`, `added=0`, `changed=0`.


## 3.63.0 — centre de notifications personnel
- Ajout de l'historique durable in-app, alimenté par trigger depuis l'outbox. Liaison unique `outbox_id`, clés étrangères destinataire et outbox, index utilisateur/date et non-lus.
- API authentifiée : liste bornée à 50, pagination offset, filtre unreadOnly, compteur non-lus, marquage individuel et global. Les requêtes SQL utilisent systématiquement le user_id authentifié.
- Tests ajoutés : isolation par destinataire, pagination/lecture en mémoire, bornage de limite, contrats SQL de lecture et marquage, contrat de migration.
- Première suite complète : 238 tests, 225 réussis, 1 échec dû au test de santé qui attendait encore 3.62.0 après bump de version, 12 ignorés. Test de santé corrigé ; relancer suite complète avant release.
- PostgreSQL live, navigateur réel et déploiement non exécutés. L'interface visuelle du centre reste à développer.
- Relance après correction de la version attendue par le test `/health` : **238 tests, 226 réussis, 0 échec, 12 ignorés**. Les 12 tests PostgreSQL live nécessitent `TROC_TEST_DATABASE_URL` et restent non exécutés.
- `npm run check` : réussi ; `npm run test:migrations` : 4/4 réussis ; `npm run release:verify` : `checked=114 missing=0 added=0 changed=0`.
- Aucun test sur serveur PostgreSQL réel, aucun test navigateur réel, aucune intégration mobile ou déploiement effectués.
- Ajout d'un test HTTP complet des routes du centre : authentification obligatoire, liste limitée aux notifications du compte connecté, refus du marquage d'une notification appartenant à un autre compte, marquage global. Suite finale après ce test : **239 tests, 227 réussis, 0 échec, 12 ignorés**.


## TROC 3.64.0 — interface web du centre de notifications

- Ajout d’un accès Notifications visible après authentification, avec compteur des notifications non lues.
- Ajout d’une fenêtre dédiée : liste chronologique, filtre non lues, lecture individuelle, lecture globale et pagination par lots de 20.
- Les textes sont rendus avec `textContent` et limités à 240 caractères ; aucune donnée de notification n’est injectée comme HTML.
- L’interface utilise les routes existantes `/api/v1/notifications`, `/read`, `/read-all`.
- Déconnexion : fermeture du centre et remise à zéro du compteur côté interface.
- Cette livraison concerne le client web ; elle ne constitue pas encore l’interface Flutter mobile.
- Validation navigateur réel non effectuée ; tests automatisés et contrôles statiques uniquement.

### Release 3.64.0 — web notification center

- `npm run check`: passed.
- `npm test`: 242 tests, 230 passed, 0 failed, 12 skipped (PostgreSQL live tests unavailable without `TROC_TEST_DATABASE_URL`).
- New static contract tests cover authenticated notification entry, accessible dialog, scoped API calls, safe text rendering, unread filter, pagination, and responsive styles.
- `npm run release:manifest`: wrote 115 entries.
- `npm run release:verify`: `MANIFEST_OK checked=115 missing=0 added=0 changed=0`.
- Browser-driven end-to-end validation and real PostgreSQL execution were not performed.


| 3.65.0 | Notification deep-link to matching exchange and private conversation (web contract tests) | 1 new test passed; full suite: 243 total, 231 passed, 0 failed, 12 skipped |
| 3.65.0 | JavaScript syntax check (`npm run check`) | Passed |

The 12 skipped tests require a configured disposable PostgreSQL test database. No real browser E2E or live PostgreSQL validation was performed for this release.

## 3.66.0 — fondation mobile
- Ajout endpoint natif `POST /api/v1/auth/token` sans changer le flux de cookie HttpOnly du web.
- Ajout d'un test HTTP de retour du jeton Bearer et de son usage sur une route protégée.
- Projet Flutter initial : connexion, stockage sécurisé, lecture des échanges, déconnexion.
- Validation Node : voir résultats de livraison 3.66.0.
- Flutter/Dart indisponibles : aucune validation de dépendances, analyse Dart, test Flutter ou compilation native.
- PostgreSQL live non exécuté.


## TROC 3.67.0
- Ajout mobile : recherche/consultation des annonces par ville et catégorie dans Flutter ; navigation basse entre annonces et échanges ; méthode API avec encodage des paramètres.
- Ajout de `mobile/test/app_smoke_test.dart` ; test non exécuté car Flutter/Dart ne sont pas installés dans l'environnement.
- Mise à jour de `package.json`, `mobile/pubspec.yaml`, endpoint `/health` et test de version vers 3.67.0.
- Les tests Node.js et contrôles syntaxiques seront consignés avec leurs résultats réels après exécution.


## TROC 3.68.0
- Mobile : détail d'annonce, onglet « Mes annonces », formulaire de publication connecté aux endpoints existants.
- Backend : numéro de version `/health`, `package.json` et `mobile/pubspec.yaml` alignés sur 3.68.0.
- `npm run check` : réussi. `npm test` : 244 tests, 232 réussis, 0 échec, 12 ignorés (tests PostgreSQL live).
- `npm run release:manifest` : 121 entrées ; `npm run release:verify` : `MANIFEST_OK checked=121 missing=0 added=0 changed=0`.
- Aucune analyse Dart, test Flutter ou compilation Android/iOS n'est revendiquée, faute de SDK Flutter/Dart.


## TROC 3.69.0
- Client Flutter : ajout des méthodes d'édition et de changement de statut, avec actions UI Modifier / Archiver.
- Contrat des routes réutilise les routes backend déjà présentes (`PUT /api/v1/listings/:id`, `PATCH /api/v1/listings/:id/status`).
- `npm run check` : réussi. `npm test` : 245 tests, 233 réussis, 0 échec, 12 ignorés (tests PostgreSQL live). Le nouveau test de contrat mobile est inclus et réussi.
- Flutter/Dart non disponibles ; aucun test Flutter ni build Android/iOS effectué.
- PostgreSQL réel et E2E navigateur non exécutés.


## TROC 3.70.0 — gestion des photos depuis le mobile

- Ajout de `image_picker` au client Flutter. Depuis le menu de chaque annonce personnelle, le membre peut choisir une photo de la galerie, la transférer à l’API en binaire (`image/jpeg`, `image/png`, `image/webp`) et supprimer une photo qu’il vient d’ajouter pendant la session de gestion.
- Le client limite localement le fichier à 8 Mo et rappelle que les photos restent en attente de modération. Le serveur conserve les contrôles d’authentification, de propriété, de signature réelle du fichier, de quota et de stockage privé existants.
- L’interface ne prétend pas afficher la bibliothèque complète des photos existantes : aucun endpoint de lecture des photos privées du propriétaire n’existe encore. La liste affichée dans ce dialogue concerne uniquement les photos envoyées pendant la session courante.
- Dépendance `image_picker` déclarée ; les dossiers de plateformes Flutter Android/iOS ne sont pas encore générés dans ce dépôt. Les permissions natives et les builds restent à configurer/valider avec Flutter.
- Tests Node.js de contrat vérifient la présence du client API, des contrôles et de l’interface ; ils ne remplacent pas les tests Flutter sur appareils.

## TROC 3.71.0 — galerie persistante des photos
- Ajout des routes authentifiées de liste propriétaire et de réordonnancement ; ajout des méthodes correspondantes dans les dépôts mémoire et PostgreSQL.
- Le réordonnancement PostgreSQL est transactionnel, verrouille l'annonce et les photos, vérifie la totalité de l'ensemble attendu et décale temporairement les positions pour respecter l'index unique.
- Flutter : chargement initial de la galerie, statuts de modération et motif éventuel, déplacement haut/bas, ajout et suppression d'une photo existante.
- Tests : `npm run check` réussi ; suite complète à consigner après exécution finale. PostgreSQL live, Flutter/Dart, tests navigateur et builds natifs non exécutés faute d'environnement de validation.
- Résultat final vérifié : `npm run check` réussi ; `npm test` = **249 tests, 237 réussis, 0 échec, 12 ignorés**. Les 12 ignorés correspondent aux tests nécessitant PostgreSQL de test ; ils ne constituent pas une validation PostgreSQL live.
- Aucune analyse Flutter, aucun test Flutter, aucun test navigateur réel et aucun build Android/iOS exécutés : SDK/outils natifs absents de cet environnement.


## TROC 3.72.0 — aperçus privés de la galerie mobile
- Ajout de `GET /api/v1/listings/:listingId/photos/:photoId/content`, protégé par authentification Bearer/cookie et vérification stricte de propriété dans le dépôt. Les images sont servies avec `private, no-store` et `nosniff`; aucun lien public ni clé de stockage n'est exposé.
- Le dépôt mémoire et PostgreSQL fournissent uniquement les métadonnées internes nécessaires après vérification du propriétaire.
- Le client Flutter télécharge les octets avec son jeton conservé dans le stockage sécurisé et affiche les aperçus via `Image.memory` dans la galerie, y compris les photos en attente ou refusées, accessibles seulement à leur propriétaire.
- Les tests Node ajoutent la vérification du contrôle de propriété et un contrat client/route/aperçu. `npm run check` réussit ; `npm test` : 251 tests, 239 réussis, 0 échec, 12 ignorés (tests PostgreSQL live sans base configurée). Ils ne remplacent pas les tests Flutter ou appareils réels.

## TROC 3.73.0 — proposition d'échange direct depuis mobile
- Ajout de la méthode client Flutter `createExchange` vers `POST /api/v1/exchanges` avec authentification Bearer.
- Ajout d'une action depuis le détail d'annonce, choix d'une annonce personnelle publiée, construction des participants et affectations d'annonces conformément au contrat métier, saisie de conditions facultatives et rappel des modalités de rencontre physique.
- Test de contrat Node vérifiant le routage client, le payload, la connexion au endpoint et les avertissements de sécurité de rencontre.
- Limites : tests Flutter/Dart et builds Android/iOS non exécutés ; tests PostgreSQL live non exécutés ; pas encore d'écran mobile de consentement/négociation complet ni de proposition circulaire mobile.
- Résultat final vérifié pour 3.73.0 : `npm run check` réussi ; `npm test` = **253 tests, 241 réussis, 0 échec, 12 ignorés**. Les 12 tests nécessitant PostgreSQL de test sont ignorés faute de base configurée ; aucune validation PostgreSQL live n'est revendiquée.
- Manifeste : **125 fichiers**, `MANIFEST_OK checked=125 missing=0 added=0 changed=0`. Archive ZIP testée sans erreur ; SHA-256 `a22e018df91228fc45f54923f5c748a4ace565e0ce3fda2c44de710bf65d19d0`.
- Un premier test a correctement signalé que le test de santé attendait encore 3.72.0 ; assertion mise à jour, suite complète relancée ensuite avec succès.


## TROC 3.75.0 — consentement mobile
- L'onglet « Mes échanges » affiche l'état, les conditions et les annonces (titre/ville) avant de proposer un consentement explicite.
- Le bouton « Donner mon accord » appelle la route existante `POST /api/v1/exchanges/:id/consent`; le backend conserve les règles de consentement unanime et de réservation atomique.
- Les listes des adaptateurs mémoire et PostgreSQL incluent les métadonnées non sensibles des annonces affectées.
- Un test de contrat Node vérifie le client, la route et la présentation des annonces avant consentement. Ce test n'est pas un test Flutter ni une validation PostgreSQL live.
- Résultat final 3.75.0 : `npm run check` réussi ; `npm test` = **255 tests, 243 réussis, 0 échec, 12 ignorés**. Les 12 tests ignorés nécessitent une vraie base PostgreSQL de test ; aucune exécution PostgreSQL live n'est revendiquée.

## 3.75.0
- Ajout d'un test de contrat vérifiant les appels authentifiés mobile PUT revision et GET terms-history ainsi que les commandes UI de négociation et historique.
- Les tests de contrat Node ne constituent pas une exécution Flutter. PostgreSQL live reste non exécuté dans cet environnement.


## TROC 3.76.0 — remplacement d’annonce pendant la négociation mobile
- Le formulaire Flutter de révision charge les annonces publiées appartenant au membre connecté et identifie son annonce déjà affectée à l’échange. Il peut conserver cette annonce ou la remplacer par une autre annonce publiée.
- Le payload de révision transmet la liste complète des affectations : les annonces des autres participants sont conservées à l’identique et seule l’affectation du membre courant est remplacée. Le backend continue de vérifier propriété, disponibilité, conflits de réservation, participants et état de l’échange.
- Toute révision déclenche le mécanisme serveur existant : nouvelle version d’historique, réinitialisation de tous les consentements et nouvelle période d’expiration. Aucun argent, crédit ou token n’est introduit.
- Le test de contrat Node vérifie le transport authentifié de `listings`, le sélecteur d’annonces personnelles et la conservation des affectations des autres participants. Il ne remplace pas une compilation ou un test Flutter réel.
- Limites inchangées : aucun test Flutter sur appareil, aucun build Android/iOS et aucun test PostgreSQL live exécuté dans cet environnement.

- Vérification 3.76.0 : `npm run check` réussi ; `npm test` = **257 tests, 245 réussis, 0 échec, 12 ignorés**. Manifeste : 127 fichiers, `MANIFEST_OK checked=127 missing=0 added=0 changed=0`. Pas de Flutter/Dart SDK, pas de build natif et pas de PostgreSQL live exécuté.


## TROC 3.77.0 — refus explicite d’une proposition mobile

- Ajout du refus d’une proposition depuis Flutter et de l’endpoint authentifié `/api/v1/exchanges/:id/reject`.
- Refus limité aux états `PROPOSED` et `NEGOTIATING`, avec contrôle de participant et compte actif.
- Libération des annonces et des claims, événement `EXCHANGE_REJECTED`; PostgreSQL traité dans une transaction.
- Tests ajoutés : refus, libération/réutilisation des annonces, refus d’un non-participant, refus interdit après acceptation, contrats API/UI.
- `npm run check` réussi. `npm test` : **261 tests, 249 réussis, 0 échec, 12 ignorés**. Les 12 tests ignorés nécessitent PostgreSQL live ; aucun test sur une instance PostgreSQL réelle n’est revendiqué.

## TROC 3.78.0 — création circulaire mobile à trois membres
- Test de contrat ajouté pour vérifier la construction des trois participants, l’affectation d’une annonce à chaque propriétaire et le refus de sélectionner deux annonces appartenant au même membre.
- Le contrôle est un test statique de contrat Node ; il ne compile pas le code Dart et ne remplace pas un test sur appareil.
- PostgreSQL live, Flutter/Dart SDK, builds Android/iOS et tests navigateur réels non exécutés.


## 3.79.0 — readiness collectif
- Ajout d'un test mémoire à trois participants vérifiant que l'état reste ACCEPTED après les première et deuxième confirmations et ne passe à IN_PROGRESS qu'après la troisième.
- Test de contrat vérifie migration, endpoint mobile et contrôles mémoire/PostgreSQL.
- Les tests PostgreSQL live sont conditionnels à `TROC_TEST_DATABASE_URL`; ils ne sont pas réputés exécutés sans base configurée.
- Flutter/Dart absent : pas de compilation ni de test appareil revendiqué.


## TROC 3.80.0 — création circulaire mobile à quatre membres
- Ajout du parcours Flutter à quatre participants : annonce du membre connecté et trois annonces d’autres propriétaires distincts.
- Test de contrat vérifiant le nombre de participants, les affectations, l’unicité des propriétaires externes et le bouton d’accès. Ce test statique ne compile pas Flutter.
- Le workflow commun conserve consentement individuel et point de préparation collectif avant démarrage.
- Validation finale : `npm run check` réussi ; `npm test` = 266 tests, 254 réussis, 0 échec, 12 ignorés. Flutter/Dart SDK et PostgreSQL live indisponibles dans l’environnement ; aucune validation native ou PostgreSQL réelle n’est revendiquée.


## TROC 3.82.0 — visualisation des échanges circulaires
- Test de contrat ajouté : vérifie la représentation de la chaîne depuis l’ordre des participants, l’association de l’annonce à son propriétaire, le compteur de consentements et l’absence d’affichage des coordonnées privées.
- Ce test est un contrôle statique du contrat d’interface ; il ne compile pas Flutter et ne prouve pas le rendu sur appareil.
- Limite fonctionnelle documentée : destinataire de chaque remise dérivé de l’ordre circulaire des participants, non persisté comme champ explicite de chaque affectation.


## TROC 3.82.0

- `npm run check` : réussi. `npm test` : 270 tests, 258 réussis, 0 échec, 12 ignorés (PostgreSQL live).
- Ajout de 3 tests unitaires du routage explicite `recipientUserId`; migration 022 et requêtes SQL contrôlées statiquement.
- PostgreSQL live non exécuté ; ne pas assimiler les tests de contrat à une validation du moteur.

## TROC 3.83.0
- Ajout affichage propriétaire/annonce/destinataire explicite dans les cartes web et la chaîne mobile.
- Ajout de deux tests de contrat statiques client web/mobile.
- À valider : `npm run check`, suite complète, manifeste et archive ; aucun résultat PostgreSQL live, Flutter ou navigateur réel ne doit être revendiqué sans exécution correspondante.
- Validation finale 3.83.0 : `npm run check` réussi ; `npm test` = 272 tests, 260 réussis, 0 échec, 12 ignorés (tests PostgreSQL live conditionnels) ; manifeste 136 entrées, `MANIFEST_OK checked=136 missing=0 added=0 changed=0` ; ZIP testé sans erreur.
- Aucun PostgreSQL live, build Flutter, test sur appareil ou test navigateur réel effectué.


## 3.84.0 (en validation)
- Ajout du protocole de remise et de double confirmation par annonce.
- Validation finale : 276 tests, 264 réussis, 0 échec, 12 ignorés. `npm run check` réussi ; tests PostgreSQL live non exécutés dans cet environnement.
- Aucun build Flutter ni test navigateur réel effectué.


## TROC 3.85.0
- Interface web : affichage du statut de chaque remise et commandes séparées propriétaire/destinataire ; contestation avec motif.
- Flutter : méthodes API dédiées et commandes conditionnelles selon le rôle et le statut.
- Deux tests de contrat statique couvrent les parcours web et Flutter.
- `npm run check` : réussi. `npm test` : 278 tests, 266 réussis, 0 échec, 12 ignorés.
- Pas de PostgreSQL live, de build Flutter, de test sur appareil ni de test navigateur réel.


## TROC 3.86.0
- Correction du statut retourné par `confirmExchangeListingReceipt` côté PostgreSQL après la dernière réception.
- Ajout de `tests/postgres-transfer-completion-state.test.mjs` (2 tests de contrat).
- À valider dans cette release : `npm run check`, `npm test`, manifeste, intégrité ZIP. PostgreSQL live non revendiqué.


## TROC 3.87.0
- Ajout de notifications d'outbox lors des événements de transfert : remise déclarée, réception confirmée et réception contestée.
- Tests unitaires de l'adaptateur mémoire : destinataires, types d'événements et absence du motif dans le payload.
- Validation finale : 283 tests, 271 réussis, 0 échec, 12 ignorés ; `npm run check` réussi ; manifeste 141/141. PostgreSQL live non exécuté.


## TROC 3.88.0
- Centre de notifications web : filtre de catégorie (remises/réceptions, litiges, messages, autres).
- API et dépôts mémoire/PostgreSQL : filtre serveur paramétré ; pagination et cloisonnement par utilisateur conservés.
- Tests supplémentaires : filtres mémoire, contrat SQL paramétré, contrat interface.
- `npm run check` réussi ; `npm test` = 286 tests, 274 réussis, 0 échec, 12 ignorés ; `MANIFEST_OK checked=142 missing=0 added=0 changed=0`. PostgreSQL live, navigateur réel et compilation Flutter non revendiqués.

## TROC 3.89.0
- Rafraîchissement périodique du centre web via REST (15 s, dialogue ouvert et onglet visible), reprise après retour de visibilité, arrêt à la fermeture/déconnexion.
- Tests de contrat ajoutés pour cycle de vie du minuteur et actualisation au retour de visibilité.
- Pas de SSE notifications, push mobile, navigateur réel ou PostgreSQL live revendiqués.


## TROC 3.90.0 — notification des décisions administratives
- La résolution d’un litige (`RESUME` ou `CANCEL`) crée désormais une notification `EXCHANGE_UPDATED` pour chaque participant concerné.
- L’écriture de l’événement d’audit, la modification de l’état et l’ajout des notifications sont dans la même transaction PostgreSQL.
- Le payload de notification contient l’identifiant de l’échange et la décision, mais jamais le motif confidentiel de l’administrateur.
- L’adaptateur mémoire applique le même comportement. Un test HTTP vérifie les destinataires et l’absence du motif privé.
- Validation : `npm run check` réussi ; `npm test` = 290 tests, 278 réussis, 0 échec, 12 ignorés. Les 12 tests ignorés nécessitent PostgreSQL live.
- Aucun test PostgreSQL réel, navigateur réel ou build Flutter n’est revendiqué.


## 3.91.0 — contrôle de reprise après litige
- Test mémoire multi-transferts : états `RECEIVED`, `HANDED_OVER` et `PENDING` vérifiés après reprise.
- Test de contrat PostgreSQL : la remise en état ne cible que les transferts `DISPUTED`.
- Aucune base PostgreSQL réelle n'est utilisée par ces tests.


## 3.92.0 — préflight PostgreSQL
- `npm run check` : réussi.
- `npm test` : 296 tests, 284 réussis, 0 échec, 12 ignorés (tests PostgreSQL live sans `TROC_TEST_DATABASE_URL`).
- Le préflight PostgreSQL est conçu pour être strictement en lecture seule ; tests unitaires de validation URL, nom de base, état primaire et privilèges. Le runner live bloque avant migration si le préflight échoue.
- Aucune connexion PostgreSQL réelle n'a été réalisée dans cet environnement. Pas de build Flutter, test sur appareil ou navigateur réel.


## 3.93.0
- Ajout de `src/db/migration-plan.js`, `scripts/migration-plan.js` et tests unitaires de planification.
- La commande `npm run db:plan` est conçue pour être strictement en lecture seule (`BEGIN READ ONLY` puis `ROLLBACK`).
- Tests ciblés couvrent les migrations en attente, les checksums divergents et les versions appliquées inconnues.
- PostgreSQL réel non connecté ; aucune migration réelle exécutée ; Flutter et navigateur réels non testés.


## 3.94.0
- Durcissement du runner `test:postgres` : prise en charge des erreurs `spawn`, attente de l'événement `close`, distinction des codes non nuls et des terminaisons par signal.
- Tests ajoutés pour les quatre comportements du lanceur ; le contrôle syntaxique inclut les nouveaux modules.
- `npm run check` : réussi. `npm test` : 304 tests, 292 réussis, 0 échec, 12 ignorés.
- Aucun serveur PostgreSQL réel n'était disponible ; les 12 tests conditionnels restent ignorés. Aucun build Flutter, essai appareil ou navigateur réel revendiqué.

- 3.95.0 : recherche partielle insensible à la casse pour ville/catégorie ; tests mémoire/API et contrat SQL ajoutés.


## 3.96.0
- `GET /api/v1/my/listings` expose à un membre authentifié l'ensemble de ses annonces et statuts, sans fuite des annonces d'un autre membre.
- Contrats mémoire/HTTP et SQL PostgreSQL ajoutés ; pagination bornée, filtre du compte actif, tri par modification.
- `npm run check` : réussi. `npm test` : 308 tests, 296 réussis, 0 échec, 12 ignorés.
- Aucun PostgreSQL live, build Flutter, essai sur appareil ou navigateur réel revendiqué.


## TROC 3.98.0 — modes de proposition

- Ajout de la migration 024 pour `EXCHANGE`, `DONATION` et `LOAN_FOR_SERVICE` avec contrainte de service attendu obligatoire pour un prêt de bien.
- Validation métier et adaptateurs mémoire/PostgreSQL alignés ; recherche API filtrable par mode.
- Formulaires web et Flutter adaptés pour publier/modifier une annonce selon son mode ; filtres de recherche par mode sur web et Flutter.
- Les parcours de demande/réception d'un don et le cycle complet du prêt (accords, échéance, restitution, service rendu, litige) ne sont pas encore implémentés. Le workflow d'échange standard bloque explicitement les annonces `DONATION` et `LOAN_FOR_SERVICE`.
- Contrôles disponibles : `npm run check` réussi ; `npm test` = 321 tests, 309 réussis, 0 échec, 12 ignorés ; manifeste SHA-256 : 156 fichiers vérifiés. Non disponibles dans cet environnement : Flutter SDK, PostgreSQL réel, navigateur automatisé et déploiement.


## 3.105.0 — DONATION

- Migration 026 et adaptateurs PostgreSQL/mémoire ajoutés.
- Demande limitée aux annonces publiées en mode DONATION ; le donneur accepte/refuse ; remise puis confirmation par le bénéficiaire ; signalement de litige.
- Réservation conditionnelle effectuée dans la transaction d'acceptation ; clôture de l'annonce après confirmation de réception.
- Routes HTTP authentifiées, espace web « Mes dons » et méthodes du client API Flutter ajoutés.
- Tests automatisés : voir résultat de release dans README ; les tests live PostgreSQL restent ignorés sans base dédiée.


## 3.106.0
- Flutter : ajout du parcours mobile DONATION (demande depuis annonce, onglet Mes dons, actions selon rôle et état). Vérification par test de contrat source ; aucun build Flutter revendiqué (SDK/Dart absents).
- PostgreSQL : notification outbox ajoutée aux transactions de demande et d’action pour les prêts contre service et les dons. Tests de contrat SQL/source ; aucune exécution live revendiquée.
- Les notifications in-app sont durables via l’outbox/inbox existante ; aucun service push externe n’est connecté.

## 3.107.0
- Résolution administrative des litiges de dons avec audit et notifications des deux membres.
- Décision CANCEL bloquée après remise physique ; RESUME restaure l'état pré-litige ; double résolution refusée.
- Migration 027 ajoutée. Tests de contrat PostgreSQL et tests HTTP/mémoire ajoutés ; aucune validation PostgreSQL live revendiquée.

## 3.108.0
- Ajout du centre de notifications Flutter et des méthodes API de consultation, compteur non lu, lecture individuelle et lecture globale.
- Tests de contrat : routes inbox consommées par le client, écran et actions présentes ; contrôle additionnel refusant la résolution d'un litige de don par un membre non administrateur.
- Limites : tests Flutter statiques uniquement, sans SDK Flutter/Dart ni appareil ; aucun fournisseur de push natif configuré.


## TROC 3.109.0
- Ajout du panneau web de résolution administrative des litiges de dons, caché par défaut et affiché uniquement si le rôle authentifié est `ADMIN`.
- Tests de contrat couvrant la visibilité du panneau, les décisions et le motif ; contrôle transactionnel du verrouillage `FOR UPDATE`, de l'audit, de l'outbox, du commit/rollback.
- Ajout de `docs/OPERATIONS_DISPUTES_AND_RELEASE.md` avec les étapes de traitement et la checklist de pré-déploiement.
- Résultats de `npm test`, `npm run check`, manifeste et archive consignés dans la livraison. Aucun navigateur réel, PostgreSQL live ou build Flutter revendiqué.

## TROC 3.110.0
- Correction du cycle de litige de don lorsque l'état précédent était `REQUESTED` ; test de non-régression couvrant `RESUME` et `CANCEL` sans altération indue du statut de l'annonce.
- Endpoint `/health/ready` ajouté et testé pour les états prêt/indisponible ; version de `/health` synchronisée avec le paquet.
- Checklist de lancement pilote ajoutée dans `docs/PILOT_LAUNCH_CHECKLIST.md`.
- `npm test` : 369 tests, 357 réussis, 0 échec, 12 ignorés.
- `npm run check` : réussi.
- `npm run release:manifest` : 182 fichiers ; `npm run release:verify` : 182 vérifiés, 0 manquant, 0 ajouté, 0 modifié.
- Limites : aucun PostgreSQL live, navigateur automatisé, build Flutter ou déploiement de production exécuté ; limiteur de connexion reste local au processus.


## 3.111.0
- Vérification du contexte des litiges de prêt et prévention des doubles ouvertures de litige pour dons/prêts.
- Tests unitaires et contrat SQL ajoutés ; migration 028 ajoutée.
- Checklist opérationnelle du pilote ajoutée.

## TROC 3.112.0
- `REJECT` ajouté au workflow de prêt contre service : réservé au prêteur lorsque l'état est `REQUESTED`, enregistre `LOAN_REJECTED` et clôt sans remise. Tests domaine, contrat web et contrat Flutter mis à jour.
- `GET /health/live` ajouté et testé indépendamment de la disponibilité de la base ; `/health/ready` demeure dépendant du contrôle du dépôt.
- Documentation de lancement complétée sur la supervision, les alertes et le rate limiting distribué.
- `npm test` : 374 tests, 362 réussis, 0 échec, 12 ignorés.
- `npm run check` : réussi.
- Manifeste : 183 contrôlés, 0 manquant, 0 ajouté, 0 modifié.
- Aucune validation PostgreSQL live, navigateur réel, build Flutter ou production revendiquée.

## 3.117.0
- Ajout de la barrière `pilot:preflight` et tests unitaires de ses règles de configuration.
- Exécution PostgreSQL réelle non disponible dans l'environnement de travail ; le script doit être lancé sur la préproduction avant le pilote.


## 3.118.0
- Parcours HTTP direct à deux membres : publication, recherche, proposition, consentement, démarrage, remises, réceptions et clôture.
- Contrôle négatif : un compte non participant ne peut pas consentir à l’échange.
- Alignement des versions API, endpoints de santé et Flutter sur `3.118.0`.
- `npm test` : 386 tests, 374 réussis, 0 échec, 12 ignorés (tests nécessitant un environnement externe ou volontairement conditionnels).
- `npm run check` : réussi. Vérification PostgreSQL réelle, navigateur et compilation Android non exécutés dans cet environnement.


## 3.119.0
- Deux parcours HTTP circulaires complets : 3 et 4 membres, consentements, démarrage collectif, routage des remises, confirmations de réception et clôture.
- Tests négatifs : démarrage prématuré, remise par non-participant ou destinataire, réception confirmée par le propriétaire.
- Version API/health/Flutter alignée sur `3.119.0`.


## TROC 3.120.0 — sécurisation de l’annulation après remise physique

- Une décision administrative `CANCEL` est désormais refusée si au moins une remise physique a commencé (`HANDED_OVER`, `DISPUTED` ou `RECEIVED`).
- Cette protection empêche de republier automatiquement un objet qui peut déjà être entre les mains d’un autre membre. La résolution doit passer par une reprise encadrée ou une réconciliation manuelle hors automatisation.
- Même garde-fou dans les adaptateurs mémoire et PostgreSQL ; test de contrat PostgreSQL ajouté.
- Tests : 378 réussis, 0 échec, 12 ignorés (390 au total).
- Vérification PostgreSQL réelle et compilation Flutter non exécutées dans cet environnement.


## TROC 3.121.0 — état de réconciliation des échanges en litige

- Ajout d’un instantané administratif en lecture seule : participants, annonces concernées, détenteur déclarant, destinataire, état et horodatages des remises/réceptions.
- Ajout de `GET /api/v1/admin/exchange-disputes/:id/reconciliation`, réservé aux administrateurs.
- Le résumé distingue les remises en attente, effectuées, reçues et contestées. Il signale qu’une revue manuelle est nécessaire dès qu’une remise a commencé.
- Cet outil documente les déclarations enregistrées ; il ne prouve pas matériellement la possession et ne décide pas du bien-fondé d’un litige.
- Tests : logique de synthèse, état inconnu, litige fermé et contrôle d’accès administrateur.
- PostgreSQL : ajout de la lecture administrative de l’instantané de réconciliation, avec participants, affectations, transferts et événement d’ouverture du litige.


## TROC 3.122.0
- Extension du moteur circulaire de 4 à 8 participants maximum, limite centralisée dans le domaine et appliquée aussi à la création PostgreSQL.
- Parcours HTTP complet vérifié à 3, 4 et 5 membres ; test de routage à 8 membres et rejet au-delà.
- `npm test` : 396 tests, 384 réussis, 0 échec, 12 ignorés.
- `npm run check` : réussi.
- `npm run release:verify` : 194 fichiers contrôlés, 0 manquant, 0 ajouté, 0 modifié.
- Aucune intégration PostgreSQL réelle, compilation Flutter ou test sur appareil Android exécuté.

## TROC 3.126.0
- Tests locaux : 390 réussis, 0 échec, 12 ignorés (402 au total).
- `npm run check` : réussi, y compris le nouveau dépôt PostgreSQL du prêt gratuit et son test de contrat.
- Manifeste SHA-256 : 204 fichiers vérifiés, 0 manquant, 0 ajouté, 0 modifié après génération.
- Le test du dépôt PostgreSQL est un contrôle de contrat statique ; aucune base PostgreSQL réelle n'a été démarrée et la migration 029 n'a pas été appliquée ici.
- Flutter/Dart n'étant pas installés, aucun build Android n'est revendiqué.


## Version 3.130.0
- Ajout de la résolution administrative des litiges de prêt gratuit, route PATCH réservée ADMIN.
- Tests ciblés : `tests/admin-free-loan-dispute-resolution.test.mjs` et `tests/admin-free-loan-disputes.test.mjs` : 5 réussis, 0 échec.
- Règle de sécurité : `CLOSE_NOT_HANDED_OVER` interdit si le prêt a atteint l’état précédant litige `ITEM_HANDED_OVER` ou ultérieur.
- L’adaptateur PostgreSQL est transactionnel et verrouille `free_loans` avec `FOR UPDATE`; aucune validation PostgreSQL réelle n’est revendiquée.


## TROC 3.133.0
- Ajout de filtres API/Web au journal des décisions de prêts gratuits : administrateur, décision, période.
- Tests ajoutés : contrôle d'accès ADMIN, validation des filtres, requête SQL paramétrée et pagination bornée.
- Migration 031 : index composites du journal.
- Les tests PostgreSQL sont des tests de contrat/mock ; aucune base PostgreSQL réelle n'a été utilisée. L'unification des journaux de modération, comptes, dons et échanges reste à réaliser.


## TROC 3.134.0
- Vue SQL d'agrégation des audits administratifs existants et route ADMIN de consultation avec filtres paramétrés/pagination bornée.
- Test d'intégration mémoire : accès réservé ADMIN, filtre catégorie/administrateur, bornage pagination.
- Migration 032 non exécutée sur une instance PostgreSQL réelle dans cet environnement. Les autres catégories de la vue sont donc à confirmer après migration réelle.


## TROC 3.135.0 — socle de matching Swap
- Base : archive 3.134.0 récupérée depuis la Bibliothèque.
- Ajout : moteur déterministe de compatibilité directe et recherche de cycles circulaires (3 à 8 participants), avec motifs de classement et obligation de consentement.
- Route API authentifiée `GET /api/v1/swaps/matches` ajoutée ; elle ne crée ni ne réserve aucun échange.
- Tests ciblés : 7/7 réussis. Suite complète : 416 réussis, 0 échec, 12 ignorés (428 au total). `npm run check` réussi.
- Non réalisé : intégration API/UI, moteur IA sémantique, validation PostgreSQL réelle et build Android.

## TROC 3.136.0 — reclassement sémantique configurable
- Tests spécifiques : fournisseur désactivé sans configuration, validation HTTPS, format de requête embeddings, validation des vecteurs et reclassement sémantique.
- Suite complète : à confirmer après harmonisation de la version des endpoints et du client Flutter.
- Limites : fournisseur IA externe non configuré ; pas de test d'intégration réel ni de test Android.


## TROC 3.139.0 — interface et portée du matching
- Interface Web : suggestions de troc accessibles après authentification ; détails consultables par annonce.
- API : recherche paginée plafonnée à 500 annonces, plafond exposé dans la réponse.
- Sécurité métier : `consentRequired: true` forcé après reclassement sémantique.
- Vérification automatisée : 435 tests, 423 réussis, 0 échec, 12 ignorés (intégrations PostgreSQL sans base dédiée).
- `npm run check` réussi. Les tests sur PostgreSQL réel, navigateur et appareils ne sont pas certifiés par cette vérification.

## TROC 3.139.0 — intégration Android des suggestions

- Client Flutter : méthode `swapMatches` authentifiée.
- Interface : nouvel onglet Suggestions, cartes de correspondances directes et circulaires, indication du statut IA et rappel du consentement.
- Tests de contrat Node ajoutés pour le client et l'interface Flutter.
- Compilation et tests Flutter natifs non exécutés : SDK Flutter/Dart absent.

## TROC 3.139.0 — détails SWAP et actions Android

- Ajout de résumés d'annonces minimisés aux réponses du moteur de correspondance ; test HTTP vérifiant les titres attendus et l'absence de description/e-mail/téléphone.
- Ajout de la fiche de détail Android, du lancement explicite d'une proposition directe et de l'accès au parcours de configuration d'une chaîne.
- `npm test` : 438 tests, 426 réussis, 0 échec, 12 ignorés.
- `npm run check` : réussi. `npm run release:verify` : `MANIFEST_OK checked=219 missing=0 added=0 changed=0`.
- Flutter/Dart SDK absent dans l'environnement : aucune validation native Android revendiquée.


## TROC 3.140.0 — préremplissage des chaînes SWAP
- Ajout du passage des IDs d'annonces détectées vers le parcours de proposition circulaire Android.
- Le parcours retrouve les annonces publiées par pagination et préselectionne les annonces identifiées par SWAP, tout en conservant la possibilité de les modifier.
- Tests source/contrat dédiés ajoutés. Validation Flutter native non exécutée faute de SDK.


## TROC 3.142.0 — intégrité des chaînes SWAP
- Correction de la fermeture des cycles : compatibilité de retour vérifiée contre l’annonce initiale exacte.
- Contrat métier : `listings.length === participantIds.length`, sans propriétaire répété.
- Tests ciblés du moteur SWAP : 7/7 réussis après correction. Suite complète à confirmer dans cette livraison.
- Aucune validation native Flutter ni PostgreSQL réelle n’est revendiquée.

## TROC 3.142.0 — pertinence SWAP
- Score de compatibilité recentré sur le recoupement entre l'offre (titre/catégorie) et le besoin (champs explicites ou description historique).
- Refus d'un match sans recoupement lexical, même si ville/catégorie/nature sont identiques.
- Trois tests dédiés ajoutés ; compilation Flutter/Android non réalisée (SDK absent).


## TROC 3.143.0 — valeurs déclarées SWAP

Tests ajoutés : écart de valeurs informatif, score inchangé, absence d'estimation correctement signalée et comparaison par maillon circulaire. Les valeurs ne sont jamais utilisées comme condition d'acceptation ni comme compensation.

| 3.144.0 | Métadonnées de fraîcheur SWAP et contrat HTTP | En attente de validation complète de la suite |


## TROC 3.145.0 — reclassement sémantique SWAP
- Champs explicites du besoin transmis au fournisseur avant la description historique.
- Appel fournisseur évité en l'absence de candidat ; encodage limité aux annonces concernées.
- Validation stricte des indices et des vecteurs.
- Tests ciblés SWAP : 24/24 réussis. `npm run check` : réussi. `npm test` : 450 tests, 438 réussis, 0 échec, 12 ignorés.


## TROC 3.146.0 — découverte conceptuelle SWAP
- Tests dédiés : découverte d'un échange conceptuel sans recoupement lexical et respect des statuts/modes d'annonces.
- La route SWAP active la découverte uniquement si un fournisseur d'embeddings est injecté ; en cas d'échec, retour aux résultats déterministes.
- Plafond de découverte sémantique : 120 annonces par requête ; les résultats ne déclenchent aucune transaction.
- `npm test` : 453 tests, 441 réussis, 0 échec, 12 ignorés.
- `npm run check` : réussi. Manifeste : `MANIFEST_OK checked=219 missing=0 added=0 changed=0`.
- Tests dédiés : échange conceptuel direct sans recoupement lexical, chaîne circulaire à trois participants et filtrage des annonces non éligibles.


## TROC 3.147.0 — robustesse des chaînes SWAP
- Exploration bornée pour limiter l’explosion combinatoire : plafond par défaut de 5 000 extensions et 12 voisins par annonce.
- Classement circulaire pénalisant le lien le plus faible ; préservation des cycles dirigés distincts.
- Métadonnées de diagnostic `pathExpansions` et `searchTruncated` dans la réponse sémantique.
- Tests ciblés sémantiques et HTTP : 16/16 réussis.
- `npm test` : 455 tests, 443 réussis, 0 échec, 12 ignorés.
- `npm run check` : réussi. Validation native Flutter/Android et PostgreSQL réel non exécutée dans cet environnement.

## TROC 3.148.0 — équilibre et précision du pool SWAP
- Ajout de `offerDescription` au texte vectorisé de l'offre, sans fusionner offre et besoin.
- Répartition bornée du pool : au plus un tiers d'annonces propres et le reste réservé aux autres membres ; indicateurs de troncature et de composition renvoyés par l'API.
- Tests ajoutés pour la description d'offre et les comptes possédant beaucoup d'annonces.
- `npm run check` : réussi. `npm test` : 457 tests, 445 réussis, 0 échec, 12 ignorés. Tests ciblés sémantiques : 15/15 réussis. Validation Android native et PostgreSQL réel non exécutée.


## TROC 3.149.0 — filtrage des besoins implicites en découverte SWAP
- La découverte IA ne vectorise que les annonces dont le propriétaire a formulé un besoin explicite, dans un champ dédié ou au début de la description historique via une formule de recherche reconnue.
- Les descriptions générales ne sont plus assimilées à des demandes ; les annonces concernées restent disponibles au moteur déterministe.
- La réponse expose le nombre d'annonces écartées via `excludedWithoutExplicitNeed`.
- Tests ajoutés : exclusion sans appel au fournisseur et maintien du consentement requis pour les résultats retenus.
- `npm test` : 459 tests, 447 réussis, 0 échec, 12 ignorés.
- `npm run check` : réussi. Manifeste et intégrité ZIP à vérifier après génération.


## TROC 3.150.0 — transparence des scores directionnels SWAP
- Ajout des scores par direction pour les échanges directs et des scores de chaque transition pour les chaînes circulaires.
- Ajout de tests vérifiant l'ordre des transitions et le score du maillon le plus faible.
- La persistance des préférences/refus des membres reste hors périmètre de cette version : aucun stockage de feedback n'est revendiqué.
- Validation : npm test = 461 tests, 449 réussis, 0 échec, 12 ignorés ; npm run check réussi ; manifeste vérifié après génération.


## TROC 3.151.0 — retours membres SWAP

- Ajout stockage feedback par membre/annonce, avec trois états autorisés.
- Routes authentifiées POST et DELETE ; un membre ne peut pas donner un feedback sur sa propre annonce.
- Les retours sont privés et appliqués au classement ; `HIDE_LISTING` exclut l'annonce des suggestions du membre.
- Migration PostgreSQL 033 ajoutée ; exécution sur instance réelle non effectuée.
- Suite complète : 464 tests, 452 réussis, 0 échec, 12 ignorés.
- `npm run check` réussi ; contrat PostgreSQL testé avec pool simulé.
- Migration PostgreSQL 033 non exécutée sur une instance réelle. Les boutons de feedback des interfaces web et Flutter restent à raccorder.

## TROC 3.152.0 — réactions SWAP dans les interfaces
- Interface Web : boutons « Intéressé », « Pas intéressé » et « Masquer » sur les annonces externes des suggestions ; envoi via l'API authentifiée et rechargement des suggestions après succès.
- Interface Flutter : mêmes trois réactions dans le détail d'une suggestion ; client API mobile ajoute aussi la méthode de retrait de préférence.
- Les réactions ne valent jamais acceptation d'un échange. L'annulation de préférence n'a pas encore de commande visible dans les interfaces.
- `npm test` : 466 tests, 454 réussis, 0 échec, 12 ignorés.
- `npm run check` : réussi. Manifeste : 222 fichiers, aucun fichier manquant/ajouté/modifié après génération.
- Aucun SDK Flutter/Dart disponible : compilation Android native non exécutée. Migration PostgreSQL non exécutée sur une instance réelle.


## TROC 3.153.0 — cohérence des préférences SWAP
- L'API expose l'état privé `memberFeedback` sur chaque annonce détaillée d'une suggestion.
- Les interfaces Web et Flutter affichent le choix courant et offrent son retrait explicite.
- Tests de contrat ajoutés pour l'exposition de l'état et les commandes d'annulation.
- La validation de cette version est en cours ; ne pas considérer les tests natifs Flutter ni PostgreSQL réel comme exécutés.


## TROC 3.154.0 — décroissance temporelle des préférences SWAP

Ajout d'un classement pondéré dans le temps : les retours positifs et négatifs perdent progressivement leur poids (demi-vie 30 jours), tandis que le masquage reste persistant jusqu'au retrait volontaire. Tests dédiés couvrant demi-vie, masquage et bornes de score.


## TROC 3.155.0 — diversité SWAP
- Tests dédiés couvrant l'ordre diversifié, les chaînes circulaires, la conservation des candidats, les égalités et la validation des paramètres.
- À compléter après exécution : suite complète, contrôle syntaxique, manifeste de livraison et intégrité ZIP.
- Résultat final : `npm test` = 473 tests, 461 réussis, 0 échec, 12 ignorés.
- `npm run check` : réussi.
- Manifeste : 226 fichiers ; vérification `missing=0`, `added=0`, `changed=0`.
- Archive ZIP : intégrité vérifiée par `unzip -t` ; aucune erreur détectée.
- Non exécuté : compilation Flutter/Android native et tests sur une instance PostgreSQL réelle.


## TROC 3.156.0 — élargissement du bassin SWAP
- Tests ciblés : 25 réussis, 0 échec.
- Suite complète `npm test` : 475 tests, 463 réussis, 0 échec, 12 ignorés.
- `npm run check` : réussi.
- Manifeste : 226 fichiers ; vérification `missing=0`, `added=0`, `changed=0`.
- Découverte sémantique : plafond 240 annonces ; collecte déterministe : 500 annonces.
- Les annonces des autres membres sont réparties par propriétaire, un élément par tour.
- Non exécuté : compilation Flutter/Android native et tests sur une instance PostgreSQL réelle.


## TROC 3.157.0 — diversification des voisins SWAP
- Tests ciblés du fournisseur sémantique : vérification de la priorité aux membres distincts dans le plafond de voisins et de l’identification du maillon faible : 23 réussis, 0 échec.
- Contrôle syntaxique : à rejouer dans la validation complète. Les tests ne valident pas un fournisseur d’embeddings réel ni un serveur PostgreSQL réel.


## TROC 3.160.0 — robustesse et alternatives SWAP
- Tests ciblés `swap-matching` : 16 réussis, 0 échec.
- Vérifie les scores directionnels, le maillon faible, la conservation des cycles orientés alternatifs et les plafonds d'exploration.
- `npm test` : 480 tests, 468 réussis, 0 échec, 12 ignorés.
- `npm run check` : réussi.
- Manifeste : 226 fichiers ; `missing=0`, `added=0`, `changed=0`.
- Compilation Flutter/Android native et test sur PostgreSQL réel non exécutés.

### TROC 3.160.0 — cohérence des métadonnées et troncature du pool SWAP
- Tests ciblés `tests/swap-matching-http.test.mjs` et `tests/swap-matching.test.mjs` : 22 réussis, 0 échec.
- Nouveau test : retour privé et fraîcheur présents sur les annonces d'une chaîne circulaire.
- Nouveau test : distinction exacte entre 500 annonces et plus de 500 via une sonde à l'offset 500.
- La suite complète et le contrôle syntaxique restent à exécuter après ces modifications.
- Validation après intégration des compléments : `npm test` = 482 tests, 470 réussis, 0 échec, 12 ignorés.
- `npm run check` : réussi.
- PostgreSQL réel et compilation Flutter/Android native : non exécutés dans cet environnement.

## TROC 3.160.0 — contrôle de réciprocité et unicité des nœuds

- Ajout d'une condition de réciprocité stricte pour les échanges directs déterministes.
- Déduplication des identifiants d'annonce dans les deux moteurs de découverte.
- Tests de non-réciprocité et de collisions d'identifiants ajoutés.
- Première validation ciblée : 42/42 tests SWAP réussis.
- Première exécution complète : 472 réussis, 12 ignorés, 1 échec uniquement lié aux références de version 3.159.0 encore présentes dans le client Flutter et les tests de contrat ; ces références ont été alignées sur 3.160.0. Résultat complet à confirmer après relance.

Validation finale 3.160.0 : 485 tests, 473 réussis, 0 échec, 12 ignorés ; `npm run check` réussi ; manifeste régénéré et vérifié sur 226 fichiers (aucun écart). PostgreSQL réel et compilation Flutter/Android non exécutés dans cette validation.


## TROC 3.161.0 — confidentialité IA et déduplication

- Ajout du nettoyage des coordonnées de contact détectables avant embeddings externes et de plafonds de longueur.
- Ajout de la déduplication des textes identiques avant vectorisation.
- Tests dédiés : coordonnées retirées, textes identiques envoyés une seule fois.
- Validation complète à effectuer après synchronisation des versions et régénération du manifeste.

Validation finale TROC 3.161.0 : `npm test` = 487 tests, 475 réussis, 0 échec, 12 ignorés ; `npm run check` réussi ; manifeste régénéré et vérifié sur 226 fichiers (`missing=0`, `added=0`, `changed=0`). Les tests PostgreSQL en environnement réel et la compilation Flutter/Android ne sont pas exécutés dans cette validation.


## TROC 3.164.0 — intégration SWAP sémantique de bout en bout

- Test HTTP ajouté : deux annonces dont les termes ne se recoupent pas lexicalement peuvent être rapprochées par embeddings simulés si les besoins sont compatibles dans les deux directions.
- Assertions : statut hybride actif, provenance sémantique, consentement humain requis, aucune transaction créée par la suggestion.
- Fournisseur simulé uniquement ; aucun appel réseau ni fournisseur IA réel utilisé dans ce test.
- Validation complète et manifeste : à renseigner après exécution des commandes de livraison.

## TROC 3.171.0 — durcissement des accès PostgreSQL et extension des tests live

- Branche Neon de test `troc-schema-test` / base `troc_test` uniquement ; branche de production laissée intacte.
- Création du rôle de groupe `troc_app` (`NOLOGIN`, sans superutilisateur, création de base/rôles, réplication ni `BYPASSRLS`) et du compte de connexion `troc_runtime` (accès Neon `read_only`, héritage des droits `troc_app`). Aucun secret de connexion n'est consigné dans le dépôt.
- Droits vérifiés : DML sur toutes les tables fonctionnelles (aucun privilège manquant), `SELECT` sur `admin_audit_journal`, usage de toutes les séquences ; aucun droit sur `troc_schema_migrations`, aucun `CREATE` dans `public`. Le droit `SELECT` direct que le profil Neon `read_only` avait accordé au rôle `troc_runtime` sur la table de migrations a été explicitement révoqué.
- `reserve_exchange_listings(uuid)` exécutable par le rôle runtime seulement ; fonctions déclencheurs TROC retirées de `PUBLIC` et non exécutables directement par le runtime. Les déclencheurs ont néanmoins été exercés par une réservation et par l'insertion d'une notification.
- Essai réel avec `troc_runtime` : réservation circulaire à trois participants = 3 annonces réservées sur 3 ; essais SQL des dons, prêts gratuits, prêts contre service, messages et notifications = écritures constatées, puis rollback intégral.
- Ajout de `database/operations/postgres-runtime-role.sql` et `docs/POSTGRESQL_RUNTIME_ACCESS.md`. Le runner de migrations révoque désormais explicitement les droits du runtime sur `troc_schema_migrations` après sa création.
- Correction des fixtures d'intégration PostgreSQL : hash de mot de passe désormais fourni et destinataire explicite des annonces d'échange ; nettoyage des enregistrements de dons et des deux types de prêts.
- Ajout de trois tests d'intégration live pour le cycle complet d'un don, d'un prêt gratuit et d'un prêt contre service. Le lanceur sépare désormais l'URL propriétaire (préflight/migrations) de `TROC_RUNTIME_TEST_DATABASE_URL` (tests live) afin de ne pas exiger les droits DDL du compte applicatif.
- `npm test` : 504 tests, 489 réussis, 0 échec, 15 ignorés. Les 15 tests live PostgreSQL ne sont pas comptés comme réussis : ils nécessitent `TROC_TEST_DATABASE_URL` et le client Node `pg` dans l'environnement d'exécution.
- `npm run check` : réussi.
- Limites restantes : les parcours SQL ont été exercés sous le rôle runtime, mais les 15 tests d'intégration du dépôt n'ont pas encore été lancés via Node contre Neon ; séparation stricte des accès membre/admin non implémentée (pool commun) ; RLS non activée car l'identité PostgreSQL par utilisateur n'est pas propagée par transaction ; production non migrée et serveur non déployé.

## TROC 3.172.0 — amélioration de l'entrée mobile
- L'écran Android n'affiche plus une fausse URL `api.example.com`.
- L'URL API peut être fournie par `--dart-define=TROC_API_URL=...` ou saisie par l'utilisateur après déploiement.
- Le parcours de création de compte utilise l'endpoint d'inscription déjà présent, contrôle la confirmation du mot de passe et enchaîne sur la connexion.
- Tests contractuels ajoutés pour vérifier l'absence de l'URL fictive et la présence du parcours d'inscription.
- Vérification Flutter native non exécutée dans cet environnement : Flutter SDK indisponible.
- Suite complète `npm test` après la mise à jour 3.172.0 : **512 tests, 497 réussis, 0 échec, 15 ignorés**. Les 15 tests ignorés correspondent aux scénarios qui nécessitent une base PostgreSQL d'intégration dédiée ; ils ne constituent pas une validation live de ces scénarios.


## TROC — validation de la démonstration Android, 24 décembre 2026

- Référence source : `main` au commit `cdb3f0ab8335c5047c5426e842091fe0e9779a2e`.
- Vérification du dépôt : PR #39 fusionnée ; PR #26, #28 et #36 fermées comme branches redondantes/obsolètes. Aucune fusion de ces anciennes branches.
- Le test Flutter `mobile/test/app_smoke_test.dart` couvre l'entrée en démonstration hors ligne, l'affichage des quatre annonces de démonstration, les limites SWAP, les parcours direct à deux et circulaires à trois/quatre participants, ainsi que les avertissements de simulation.
- La présente mise à jour ajoute une étape distincte de confirmation finale au parcours SWAP et des assertions widget correspondantes. Le résultat CI de cette modification sera consigné après exécution du workflow sur la branche de travail.
- Les workflows Android et qualité conservent uniquement des artefacts debug/offline ; la conservation est portée à 30 jours. Un artefact GitHub reste temporaire et doit être sauvegardé séparément si nécessaire.
- Les tests sur appareil Android physique, le test de l'URL HTTPS de production, la signature release, les migrations Neon de production et le déploiement public ne sont pas réalisés.

