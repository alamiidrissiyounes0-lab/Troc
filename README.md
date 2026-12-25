> **État vérifié — 25 décembre 2026.**  
> La PR #44 `design/mobile-brand-consistency` est ouverte et non fusionnée. Elle porte la reprise de l'identité visuelle TROC à partir des fichiers de marque de référence et l'intégration des sons originaux dans le parcours mobile. Aucun changement n'a été poussé dans `main` par ce chantier.  
> Neon PostgreSQL — branche de test `troc-schema-test` : 39 migrations appliquées (001–039), 37 tables et 106 index visibles. La fonction `api` possède un déploiement actif sur cette branche. Aucun domaine personnalisé n'est encore associé à cette fonction.  
> Neon production — branche `production`, base `neondb` : aucune table TROC ; aucune migration de production n'a été lancée.  
> Les tests d'intégration PostgreSQL en direct sont explicitement ignorés dans la CI tant que les secrets `TROC_TEST_DATABASE_URL` et `TROC_RUNTIME_TEST_DATABASE_URL` ne sont pas tous deux configurés. Les tests Node, la syntaxe, le manifeste de livraison et le build du conteneur ne remplacent pas ces tests de base de données.  
> La passerelle HTTPS Cloudflare n'est pas déclarée opérationnelle : le dépôt contient le Worker et son workflow de déploiement de test, mais aucun domaine personnalisé Neon n'est enregistré et aucune URL HTTPS permanente de production n'est validée.  
> L'identifiant Android `com.example.troc_mobile` et la signature debug restent provisoires. Aucun APK de publication signé ni déploiement public n'est déclaré prêt.  
> Règles produit maintenues : échanges directs à 2, circulaires à 3 ou 4 participants maximum (initiateur inclus), sans argent dans le troc ni crédits/tokens internes ; prêt gratuit et prêt contre service conservés.

# TROC — noyau technique (version 3.172.0)

Plateforme de mise en relation pour échanger des biens et services, donner gratuitement sans contrepartie et prêter temporairement des biens selon deux modalités distinctes : `LOAN_FOR_SERVICE` (prêt contre un service convenu) et `LOAN_FREE` (prêt sans contrepartie, avec restitution du même bien). Ces deux modalités coexistent et doivent rester disponibles. Aucun paiement, crédit ou token interne ne transite dans les échanges.

## État de référence — 3.172.0 (21 décembre 2026)

- Base de code de référence : TROC 3.172.0 ; dépôt privé GitHub, branche `main`.
- Validation de l'archive 3.172.0 : 512 tests, 497 réussis, 0 échec et 15 ignorés ; contrôle syntaxique et manifeste de 236 fichiers validés lors de l'import.
- Validation CI du commit `d9bf0aa` : 523 tests Node exécutés (508 réussis, 0 échec, 15 ignorés), analyse Flutter et test mobile réussis, manifeste SHA-256 vérifié et image Docker construite.
- Neon PostgreSQL 18.7 : les 35 migrations (001 à 035) sont présentes dans la base isolée `troc_test` de la branche `troc-schema-test` ; 34 tables et 99 index sont visibles. Cette vérification de schéma ne remplace pas les tests d'intégration métier PostgreSQL.
- La base de production `neondb` reste sans table TROC : aucune migration de production n'a été lancée.
- Le workflow CI exécute les tests Node, le contrôle syntaxique, le manifeste, le build Docker, l'analyse Flutter et les tests Flutter. Vérifier le résultat du dernier run dans GitHub Actions avant de considérer ces contrôles comme réussis.
- L'application n'est pas encore prête à publier : hébergement HTTPS, configuration des secrets et du stockage persistant, tests réels de bout en bout et validation Android restent nécessaires.

## Démarrage local
- Node.js 20 ou supérieur
- `npm install`
- `npm test`
- `npm start`

Sans `DATABASE_URL`, le serveur utilise un dépôt mémoire de développement. Avec `DATABASE_URL`, il utilise PostgreSQL. Les migrations SQL sont manuelles et ne sont pas lancées automatiquement.

## Nouveautés 3.169.0
- SWAP classe les propositions en privilégiant le score du maillon le plus faible avant le score moyen, pour éviter qu’une chaîne déséquilibrée soit favorisée par sa moyenne.
- Le classement de diversité conserve le comportement antérieur des résultats historiques qui ne disposent pas du score du maillon faible.

## Nouveautés conservées
- Expiration déclenchée pendant un consentement : libération des annonces réservées et suppression des lignes de réservation dans la même transaction.
- Vérification de l’appartenance à l’échange avant qu’un participant puisse déclencher ou être enregistré comme acteur de l’expiration.
- Parcours d’échange direct à 2 et circulaire à 3 ou 4 participants au maximum, initiateur inclus ; limite appliquée côté serveur, web et mobile.
- Consentements individuels, réservations en bloc et confirmations individuelles.
- Négociation versionnée et historique immuable des conditions.
- Expiration après 72 heures, worker périodique et outbox SQL durable.
- Authentification par sessions, annonces et migrations SQL 001 à 007.

## Nouveautés 3.0
- Le dépôt mémoire partage désormais le même magasin d’échanges entre les méthodes historiques et le workflow.
- Les échanges gérés par le workflow ne peuvent plus être modifiés par la route générique `/transition` : les routes métier dédiées sont obligatoires.
- Un endpoint de transition générique reste disponible uniquement pour les anciens enregistrements qui ne sont pas gérés par le workflow.
- Tests ciblés d’intégration de cette unification.

Voir `docs/EXCHANGE_NEGOTIATION.md`, `docs/EXPIRY_AND_NOTIFICATIONS.md` et `docs/VALIDATION_LEDGER.md`.

## État
Il s’agit d’un noyau technique en cours de construction, pas d’une application prête à publier. Les échanges directs sont limités à 2 participants et les chaînes circulaires à 3 ou 4 participants au maximum, initiateur inclus ; cette limite est appliquée côté serveur, web et mobile. Les deux modalités de prêt — contre service et gratuit avec restitution — disposent de workflows distincts côté serveur et de parcours Web/Flutter ; la version 3.128.0 ajoute le parcours mobile Android (publication, demande, suivi et restitution). Le build Android réel reste à valider avec Flutter. La direction artistique marocaine contemporaine sans zellige ni motifs traditionnels est documentée et un premier thème Flutter sobre a été appliqué en 3.124.0. La suite automatisée comporte des tests unitaires et de contrats ; 12 tests d’intégration PostgreSQL sont ignorés lorsqu’aucune base dédiée n’est configurée. Une validation PostgreSQL réelle, les tests de navigateur et sur appareils, les tests PostgreSQL réels, l’écran mobile DONATION, les notifications propres aux prêts et aux dons, les notifications push, les builds natifs, l’audit de sécurité et la conformité avant lancement restent à réaliser.

## Version 3.1 — fiabilité de l'outbox

La migration `008_notification_outbox_leases.sql` ajoute des baux de traitement aux notifications. Un worker interrompu ne laisse plus définitivement une notification bloquée : un autre worker peut reprendre l'élément après expiration du bail. Les opérations de clôture et de retry peuvent vérifier l'identifiant du worker propriétaire.

Appliquer manuellement les migrations 001 à 008 dans l'ordre. La migration 008 n'a pas été exécutée sur une base PostgreSQL réelle dans cette livraison. Aucun fournisseur de notifications mobiles/web n'est encore connecté.

## TROC 3.2 — protection contre les doubles propositions
La migration `database/migrations/009_active_listing_claims.sql` empêche qu'une même annonce soit engagée dans plusieurs échanges non terminés, dès la création de l'affectation et avant les consentements complets. Lire `docs/ACTIVE_LISTING_CLAIMS.md` avant application.

## TROC 3.3 — opérations de base de données
- `docker-compose.yml` fournit un PostgreSQL 16 local, lié à localhost.
- `npm run migrate` applique les migrations dans l'ordre, avec verrou consultatif et empreintes SHA-256.
- Les migrations déjà appliquées ne peuvent pas être modifiées silencieusement.
- `scripts/backup.sh` crée et vérifie un dump PostgreSQL ; `scripts/restore.sh` exige une confirmation explicite avant remplacement.
- Voir `docs/DATABASE_OPERATIONS.md` pour les procédures et précautions.

La validation 3.3 porte sur les scripts et contrats. Docker et PostgreSQL n'étant pas disponibles dans l'environnement de création, l'installation réelle, les migrations sur serveur, les sauvegardes et les restaurations restent à effectuer dans un environnement PostgreSQL.

## TROC 3.4 — cohérence des comptes et sessions
La migration `010_account_ownership_and_session_revocation.sql` lie chaque annonce professionnelle au compte professionnel et au même utilisateur propriétaire. Elle refuse de migrer si des associations incohérentes existent déjà. Elle révoque également les sessions actives lorsqu'un compte passe à `SUSPENDED`, `CLOSED` ou `PENDING`. Lire le registre de validation et sauvegarder la base avant toute application.

La suite automatisée 3.4 passe 76 tests. Les tests de migration sont des contrôles statiques : la migration 010 n'a pas été appliquée à PostgreSQL réel dans cet environnement.

## TROC 3.5 — continuité et intégrité des livraisons
- `docs/PROJECT_STATE.md` est le point de reprise canonique : décisions métier, architecture, état réel et prochaine étape.
- `docs/PROJECT_CONTINUITY.md` décrit la sauvegarde indépendante et la reprise dans une nouvelle conversation.
- `npm run release:manifest` génère un manifeste SHA-256 des fichiers du paquet ; `npm run release:verify` détecte les ajouts, suppressions ou modifications.
- Ce mécanisme protège l'intégrité des fichiers, mais ne remplace ni une seconde sauvegarde ni un dépôt privé contrôlé par le propriétaire.

## TROC 3.7 — cohérence de livraison
- Nom du dossier racine de l’archive aligné sur `TROC_3.6/`.
- Version du paquet `3.7.0` et endpoint `/health` alignés.
- Test HTTP dédié pour empêcher une nouvelle divergence de version.
- Audit de reprise : l’archive 3.5 avait conservé le nom de dossier `TROC_3.3/` malgré son contenu 3.5.0 ; cette anomalie de packaging est corrigée ici.


## TROC 3.7
La version 3.7 aligne l’adaptateur mémoire sur l’exclusivité des annonces de la migration PostgreSQL 009 : une annonce ne peut être revendiquée que par un seul échange actif, dès la proposition. Voir `docs/INTEGRATION_AUDIT_3_7.md` pour les fonctions présentes et les modules qui restent à intégrer.


## TROC 3.8 — cohérence documentaire et de livraison
- Reprise depuis l'archive 3.7 et exécution préalable de sa suite complète : 86/86 tests réussis.
- Correction de la discordance constatée dans l'archive précédente : le dossier racine portait encore `TROC_3.6/` malgré le paquet 3.7.0.
- Le paquet 3.8.0, le dossier racine `TROC_3.8/` et le endpoint `/health` sont désormais alignés.
- Mise à jour du document d'état de référence et du protocole de continuité.
- Cette livraison ne prétend pas intégrer les modules listés comme manquants dans `docs/INTEGRATION_AUDIT_3_7.md` ; elle les garde explicitement dans le plan.

## Sécurité HTTP (3.9)
Les réponses HTTP ajoutent des en-têtes de défense en profondeur (`nosniff`, anti-framing, politique de référent) et désactivent la mise en cache des réponses applicatives. Les corps JSON entrants sont limités à 1 Mo ; un dépassement renvoie HTTP 413. Ces mesures ne remplacent pas TLS, une protection CSRF adaptée à l'authentification par cookie, la limitation de débit ni un audit avant mise en production.


## TROC 3.10 — profils utilisateurs

- API authentifiée `GET /api/v1/profile` pour consulter son profil.
- API authentifiée `PUT /api/v1/profile` pour créer ou modifier son profil.
- API `GET /api/v1/profiles/:userId` pour consulter un profil public ; les profils privés ne sont accessibles qu'à leur propriétaire.
- Adaptateur mémoire et adaptateur PostgreSQL prennent en charge les mêmes règles de visibilité.
- Validation des champs `displayName`, `bio`, `city` et `visibility`.
- Les tests couvrent l'accès privé et les entrées invalides.

Les routes de profil PostgreSQL utilisent la table `profiles` déjà créée par la migration 001 ; aucune nouvelle migration n'est nécessaire. Les tests automatisés utilisent l'adaptateur mémoire et des pools simulés : ils ne constituent pas une validation PostgreSQL réelle.


## Profils et annonces publiques (3.11)
- `GET /api/v1/profiles/:userId/listings` retourne les annonces `PUBLISHED` du membre, avec pagination `limit`/`offset` (maximum 50).
- L'accès aux annonces du profil passe d'abord par la règle de visibilité du profil : un profil `PRIVATE` renvoie 404 aux visiteurs non propriétaires.
- Les annonces `DRAFT`, `ARCHIVED`, `RESERVED`, `EXCHANGED` et `REMOVED` ne sont jamais exposées par cette route.

## Consultation publique d'une annonce (3.12)
- `GET /api/v1/listings/:listingId` retourne uniquement une annonce publiée.
- La réponse inclut le profil public du propriétaire si celui-ci est visible ; un profil privé reste masqué.
- Les annonces en brouillon, archivées ou inconnues répondent `404 LISTING_NOT_FOUND`.


## Photos d'annonces — fondation de sécurité (3.13)
- Métadonnées SQL : type MIME autorisé (JPEG, PNG, WebP), taille maximale de 8 Mio et état de modération.
- Politique métier : huit emplacements maximum par annonce ; affichage permis uniquement pour une annonce publiée et une photo approuvée.
- Les objets restent destinés à un stockage privé. Aucun endpoint d'envoi, URL publique ou URL signée n'est déclaré opérationnel dans cette version : le fournisseur de stockage et le contrôle réel du contenu binaire restent à intégrer.

## Photos d'annonces (TROC 3.15)
Le serveur accepte les photos en flux binaire (`Content-Type: image/jpeg`, `image/png` ou `image/webp`) sur `POST /api/v1/listings/:listingId/photos`. La session doit appartenir au propriétaire de l'annonce. Limite : 8 Mio par fichier et 8 photos par annonce. Les nouvelles photos sont en attente de modération (`PENDING`).

Suppression : `DELETE /api/v1/listings/:listingId/photos/:photoId`, propriétaire uniquement. Lecture publique : `GET /api/v1/listing-photos/:photoId`, seulement si la photo est `APPROVED` et l'annonce `PUBLISHED`.

Le stockage est local et privé. Configurer `PHOTO_STORAGE_ROOT` vers un volume persistant, non servi directement par le serveur web. Cette version n'inclut ni console de modération, ni antivirus, ni nettoyage EXIF, ni stockage objet distribué ; elle ne constitue pas une configuration de production complète.


## Version historique 3.19.0
- Sécurité communautaire : signalements privés d'annonces et de membres, revue ADMIN avec journal d'audit, blocage/déblocage des membres.
- Voir `docs/PROJECT_STATE.md`, `docs/PROJECT_CONTINUITY.md` et `docs/VALIDATION_LEDGER.md` pour les limites, la reprise et les validations.


## TROC 3.19.0 — application des blocages au workflow d'échange
- Les créations de propositions directes et circulaires vérifient qu'aucune paire de participants n'est bloquée.
- Une négociation existante ne peut plus être révisée, recevoir un nouveau consentement ni démarrer tant qu'un blocage existe entre deux participants.
- Adaptateurs mémoire et PostgreSQL alignés ; contrôle PostgreSQL effectué dans la transaction de création/révision/consentement.
- Le déblocage permet de proposer à nouveau un échange.
- La messagerie n'est pas encore intégrée ; ce jalon protège les opérations du workflow d'échange uniquement.


## TROC 3.19.0 — sérialisation des blocages et échanges
- Les opérations de blocage, déblocage et workflow d'échange prennent un verrou consultatif transactionnel PostgreSQL commun par paire de membres.
- La création, révision, consentement et démarrage d'un échange sérialisent les paires de participants avant de vérifier les blocages.
- Les opérations de blocage/déblocage utilisent le même verrou, ce qui ferme la fenêtre de concurrence entre contrôle et insertion/suppression du blocage.
- Les verrous sont pris dans un ordre déterministe pour les échanges à 3 ou 4 participants.
- Les tests unitaires et contrats SQL ne remplacent pas une exécution sur serveur PostgreSQL réel.


## TROC 3.20.0 — diagnostic PostgreSQL
La commande `npm run db:status` compare le registre des migrations de la base configurée (`DATABASE_URL`) aux fichiers SQL de cette version. Elle signale les migrations en attente, les sommes de contrôle divergentes et les versions inconnues. Elle fonctionne en transaction `READ ONLY` : elle ne lance aucune migration et ne modifie pas la base.

Avant de l'utiliser, vérifier soigneusement `DATABASE_URL` et `PGSSL`. Une base sans registre de migrations est signalée comme telle ; aucune correction automatique n'est effectuée.


## TROC 3.21.0 — tests d'intégration PostgreSQL réels
- Ajout de `npm run test:postgres`, qui exige `TROC_TEST_DATABASE_URL` pointant vers une base dédiée dont le nom contient explicitement `test`.
- Le lanceur refuse les bases dont le nom ne satisfait pas cette règle de sécurité ; il applique ensuite les migrations via le runner existant puis lance des tests sur le moteur PostgreSQL réel.
- Scénarios : présence des 16 migrations, concurrence de deux échanges réclamant la même annonce (un seul doit réussir), et rollback d'une réservation multi-annonces lorsqu'une annonce n'est plus disponible.
- Ces tests sont distincts de `npm test` et sont ignorés en l'absence d'une base dédiée. Ne pas les présenter comme exécutés tant que `npm run test:postgres` n'a pas été lancé avec une base PostgreSQL réelle.

## TROC 3.22.0 — premier client web
- Première interface responsive dans `web/` : accueil, recherche d'annonces, inscription/connexion et publication.
- Le client consomme les routes API existantes sur la même origine et utilise le cookie HTTP-only de session.
- Les données distantes sont insérées dans le DOM par `textContent`, sans `innerHTML`.
- Voir `docs/WEB_CLIENT_3_22.md` pour les conditions de déploiement et les limites.
- Le serveur ne sert pas encore automatiquement les fichiers statiques : prévoir un hébergement statique HTTPS ou un reverse proxy.


## Mise à jour 3.23.0
Interface web enrichie d'un espace personnel (lecture/édition du profil, visibilité publique/privée et déconnexion). Tests du client web renforcés. Les tests réels PostgreSQL et le déploiement restent à effectuer.


## Version 3.26.0

- Added authenticated `GET /api/v1/my/exchanges`, returning only exchanges in which the current member participates.
- Added the web “Mes échanges” inbox with individual consent, cancellation, start and completion-confirmation actions.
- PostgreSQL and memory repositories provide the same member-scoped listing contract.
- Automated tests: 135 passed, 0 failed, 3 PostgreSQL live tests skipped (no test database configured).
- No real PostgreSQL or browser end-to-end test has been performed.

## Version 3.27.0
L’interface « Mes échanges » expose les consentements individuels, l’historique des versions de conditions et la révision des conditions textuelles. Une révision utilise le workflow serveur existant et réinitialise les accords précédents. Voir `docs/PROJECT_CONTINUITY.md` et `docs/VALIDATION_LEDGER.md` pour les limites et validations.

## TROC 3.29 — messagerie privée
- Conversation privée rattachée à chaque échange, accessible uniquement à ses participants.
- Envoi de messages limité à 4 000 caractères ; historique paginé et conservé en lecture seule après clôture.
- Les blocages entre participants empêchent l'envoi ; la base impose que l'expéditeur soit participant de l'échange.
- Migrations `015_exchange_messaging.sql` et `016_exchange_message_reads.sql` à appliquer après les migrations 001–014.
- API REST et panneau web intégrés. Le temps réel WebSocket et les notifications de nouveaux messages ne sont pas encore connectés.


### Notification preferences (3.62.0)
Authenticated members can read and update `/api/v1/notifications/preferences`. Messages and exchange updates default to enabled; community and marketing notifications default to disabled. Security notifications are mandatory and cannot be disabled. Disabled queued notifications are marked `SUPPRESSED` by the delivery worker. Apply migration `019_notification_preferences.sql` before enabling the feature in PostgreSQL.

## TROC 3.63.0 — notification inbox
L'API comprend désormais un centre de notifications in-app : `GET /api/v1/notifications?limit=20&offset=0&unreadOnly=false`, `PATCH /api/v1/notifications/:id/read` et `POST /api/v1/notifications/read-all`. Le compteur `unreadCount` est retourné avec la liste. Migration 020 requise. L'interface utilisateur du centre reste à réaliser.


## TROC 3.64.0 — interface web du centre de notifications

- Ajout d’un accès Notifications visible après authentification, avec compteur des notifications non lues.
- Ajout d’une fenêtre dédiée : liste chronologique, filtre non lues, lecture individuelle, lecture globale et pagination par lots de 20.
- Les textes sont rendus avec `textContent` et limités à 240 caractères ; aucune donnée de notification n’est injectée comme HTML.
- L’interface utilise les routes existantes `/api/v1/notifications`, `/read`, `/read-all`.
- Déconnexion : fermeture du centre et remise à zéro du compteur côté interface.
- Cette livraison concerne le client web ; elle ne constitue pas encore l’interface Flutter mobile.
- Validation navigateur réel non effectuée ; tests automatisés et contrôles statiques uniquement.


## TROC 3.65.0 — navigation depuis les notifications
Les notifications de messages contenant un `exchangeId` proposent désormais une ouverture directe de l'échange correspondant et de sa conversation privée dans le client web. Les autres notifications conservent leur parcours de lecture habituel. Voir les documents d'état et de continuité pour les limites de validation.


## TROC 3.70.0 — gestion des photos depuis le mobile

- Ajout de `image_picker` au client Flutter. Depuis le menu de chaque annonce personnelle, le membre peut choisir une photo de la galerie, la transférer à l’API en binaire (`image/jpeg`, `image/png`, `image/webp`) et supprimer une photo qu’il vient d’ajouter pendant la session de gestion.
- Le client limite localement le fichier à 8 Mo et rappelle que les photos restent en attente de modération. Le serveur conserve les contrôles d’authentification, de propriété, de signature réelle du fichier, de quota et de stockage privé existants.
- L’interface ne prétend pas afficher la bibliothèque complète des photos existantes : aucun endpoint de lecture des photos privées du propriétaire n’existe encore. La liste affichée dans ce dialogue concerne uniquement les photos envoyées pendant la session courante.
- Dépendance `image_picker` déclarée ; les dossiers de plateformes Flutter Android/iOS ne sont pas encore générés dans ce dépôt. Les permissions natives et les builds restent à configurer/valider avec Flutter.
- Tests Node.js de contrat vérifient la présence du client API, des contrôles et de l’interface ; ils ne remplacent pas les tests Flutter sur appareils.

### Galerie mobile des photos (3.71.0)
Le propriétaire peut charger les métadonnées de toutes les photos d'une annonce, consulter leur statut de modération, les réordonner et les supprimer individuellement depuis le mobile. La liste et le réordonnancement sont protégés par authentification et contrôle de propriété. Les aperçus privés des images ne sont pas encore intégrés à la galerie.


## TROC 3.72.0 — aperçus privés de la galerie mobile
- Ajout de `GET /api/v1/listings/:listingId/photos/:photoId/content`, protégé par authentification Bearer/cookie et vérification stricte de propriété dans le dépôt. Les images sont servies avec `private, no-store` et `nosniff`; aucun lien public ni clé de stockage n'est exposé.
- Le dépôt mémoire et PostgreSQL fournissent uniquement les métadonnées internes nécessaires après vérification du propriétaire.
- Le client Flutter télécharge les octets avec son jeton conservé dans le stockage sécurisé et affiche les aperçus via `Image.memory` dans la galerie, y compris les photos en attente ou refusées, accessibles seulement à leur propriétaire.
- Les tests Node ajoutent la vérification du contrôle de propriété et un contrat client/route/aperçu. Ils ne remplacent pas les tests Flutter, PostgreSQL live ou appareils réels.

### Version 3.73.0 — proposition directe mobile
Depuis le détail d'une annonce publique, un membre connecté peut sélectionner l'une de ses annonces publiées et envoyer une proposition directe au propriétaire. La proposition utilise le workflow serveur existant ; le destinataire doit encore consentir. Les conditions rappellent que les participants organisent eux-mêmes leur rencontre physique, sans livraison imposée par TROC, et qu'il est préférable de se retrouver dans un lieu public sans partager d'adresse privée.


## Point de contrôle collectif (3.79.0)
Pour commencer un échange, chaque participant confirme dans TROC que tous sont réunis et que les biens sont prêts. L'état `IN_PROGRESS` n'est activé qu'après toutes les confirmations. Cette confirmation reste déclarative : TROC ne détient pas les biens et ne peut garantir leur remise simultanée.


## Échanges circulaires à quatre (3.80.0)
Le client mobile permet de proposer un échange entre quatre membres : une annonce du proposant et trois annonces détenues par trois autres membres distincts. Les quatre membres suivent ensuite le workflow partagé de consentement et de préparation collective. Les confirmations sont déclaratives et ne garantissent pas à elles seules la remise simultanée des biens.


## État de référence 3.82.0
L’application mobile présente maintenant la chaîne des échanges circulaires à trois et quatre participants, avec les annonces proposées, le membre suivant dans l’ordre circulaire et le compteur de consentements. Voir `docs/PROJECT_STATE.md` et `docs/VALIDATION_LEDGER.md` pour les limites et validations.


## TROC 3.82.0 — destinataire explicite de chaque annonce

- Migration 022 : ajout de `exchange_listings.recipient_user_id`, rétro-remplissage des échanges existants selon l'ordre circulaire des participants, contrainte FK composite vers le participant du même échange et index de lecture.
- Domaine : fonction `assignExchangeRecipients` attribue à chaque annonce le participant suivant dans la chaîne, avec fermeture du cycle (dernier participant vers le premier) et rejet d'un destinataire falsifié.
- Dépôts mémoire et PostgreSQL : les propositions et révisions persistent `recipientUserId`; les listes d'échanges renvoient explicitement le destinataire. Les snapshots des versions de conditions conservent aussi cette relation.
- Tests ciblés : 3 tests de routage à trois/quatre participants et de rejet d'affectation invalide.
- Limites : migration 022 relue statiquement mais non appliquée sur PostgreSQL réel ; tests PostgreSQL live ignorés sans `TROC_TEST_DATABASE_URL`. Aucun test Flutter/appareil ou navigateur réel.

## Version 3.84.0

This release adds per-listing hand-over and recipient receipt confirmations, with dispute freeze on contested receipt. Apply database migration `023_exchange_transfer_confirmations.sql` before deploying the updated API. The API supports owner-only `hand-over` and recipient-only `receipt` actions. Completion is automatic only after every assigned listing is marked received. These are member attestations, not proof of physical delivery.


## TROC 3.91 — reprise ciblée après litige

- Ajout d'un scénario de régression à trois participants : après reprise d'un échange, un transfert déjà reçu reste `RECEIVED`, le transfert contesté revient à `HANDED_OVER` et le transfert non remis reste `PENDING`.
- Contrat PostgreSQL vérifiant que la requête de reprise ne modifie que les lignes de transfert dont le statut est `DISPUTED`.
- Aucun changement de schéma requis.
- Ces tests protègent la logique et le contrat SQL ; ils ne remplacent pas un essai sur une instance PostgreSQL réelle.


## TROC 3.92.0 — contrôle préalable PostgreSQL

- Nouvelle commande `npm run postgres:preflight` : vérifie la connexion à `TROC_TEST_DATABASE_URL`, le nom explicite de base de test, la version du serveur, le fait que la base n'est pas une réplique en lecture seule et les privilèges `CONNECT`, `TEMP` et `CREATE` sur `public`.
- La vérification est strictement en lecture seule : elle ne crée aucune table, n'applique aucune migration et ne charge aucune fixture.
- Le lanceur `npm run test:postgres` utilise le même validateur et exécute automatiquement le préflight en lecture seule avant toute migration ; les URL mal formées, protocoles non PostgreSQL, noms de base non sûrs ou privilèges insuffisants bloquent le processus. Les secrets de connexion ne sont jamais affichés.
- Tests ajoutés pour les URL manquantes/invalides, les noms de base dangereux, les privilèges et le statut de réplique.
- Validation locale : `npm run check` réussi ; `npm test` = 296 tests, 284 réussis, 0 échec, 12 ignorés. Les 12 tests ignorés nécessitent une vraie base PostgreSQL dédiée.
- Le préflight n'a pas été exécuté contre un serveur réel dans cet environnement ; aucun test PostgreSQL live, build Flutter, appareil réel ou navigateur réel n'est revendiqué.


## TROC 3.93.0 — plan de migrations en lecture seule

- Nouvelle commande `npm run db:plan` : compare les migrations SQL du dépôt avec la table `troc_schema_migrations` de la base indiquée par `DATABASE_URL`.
- La commande liste les migrations qui seraient appliquées, détecte les checksums modifiés et les versions enregistrées qui ne figurent plus dans le dépôt.
- Elle utilise une transaction `READ ONLY`, n'exécute aucune migration et ne modifie aucune donnée.
- `PLAN SAFE_TO_REVIEW` signifie seulement qu'aucune incohérence de version/checksum n'a été détectée ; ce n'est pas une autorisation automatique de déploiement.


## TROC 3.94.0 — robustesse du runner PostgreSQL

- Le runner `npm run test:postgres` utilise maintenant un exécuteur de sous-processus commun qui traite explicitement les erreurs de lancement (`error`) et attend la fermeture complète (`close`) avant de poursuivre.
- Une interruption par signal ou un code de sortie non nul bloque immédiatement l'étape suivante : aucune migration ne démarre si le préflight échoue, et les tests live ne démarrent pas si la migration échoue.
- Les arguments du test live restent explicitement limités à `tests/postgres-live.integration.test.mjs`.
- Tests unitaires ajoutés pour le lancement, l'échec de spawn, la terminaison par signal et les arguments invalides.
- Validation locale : `npm run check` réussi ; `npm test` = 304 tests, 292 réussis, 0 échec, 12 ignorés. PostgreSQL live, navigateur réel et build Flutter non exécutés.

## Version 3.97.0 — gestion web des annonces personnelles

L'interface web propose désormais un espace privé « Mes annonces » connecté à `GET /api/v1/my/listings`. Le membre peut consulter ses annonces et publier un brouillon, archiver une annonce publiée ou republier une annonce archivée. Les changements passent par l'API propriétaire existante ; les annonces réservées, échangées ou retirées restent protégées par les règles métier du serveur. Les listes personnelles ne sont accessibles qu'après authentification.

Validation locale de cette version : `npm run check` et `npm test`. Les tests PostgreSQL réels restent conditionnés à la disponibilité d'une base dédiée.


## TROC 3.98.0 — modes d'annonce

Les annonces distinguent désormais trois intentions : `EXCHANGE` (échange), `DONATION` (don sans aucune contrepartie) et `LOAN_FOR_SERVICE` (prêt temporaire d'un bien contre un service décrit et accepté). La migration 024 ajoute les contraintes SQL et l'API expose ces champs. Les formulaires web et Flutter permettent de choisir le mode ; le workflow transactionnel de don est ajouté en 3.105.0. Les échanges classiques refusent désormais les annonces de don et de prêt. Voir `docs/PRODUCT_MODES.md`.

## TROC 3.101.0 — clarification des modes

- Ajout de tests de sémantique pour les trois modes : échange, don gratuit sans contrepartie et prêt d’un bien contre un service décrit.
- Ajout de `docs/MODE_WORKFLOWS_NEXT.md`, qui spécifie les parcours transactionnels encore à construire pour le don et le prêt contre service.
- Cette version ne prétend pas fournir ces deux workflows de bout en bout : les demandes, acceptations, remises, restitutions et confirmations bilatérales restent à implémenter et tester.


## TROC 3.102.0 — persistance PostgreSQL des prêts contre service
- Migration `025_loan_for_service.sql` : contrats de prêt, échéances, états et journal d’événements liés aux membres et aux annonces.
- Adaptateur PostgreSQL branché au serveur : création de demande, consultation, liste personnelle et transitions métier.
- Acceptation : verrouillage du prêt, réservation conditionnelle de l’annonce encore publiée et changement d’état dans une même transaction. Une seule demande peut donc obtenir la réservation.
- Annulation par le prêteur avant remise : libération conditionnelle de l’annonce dans la même transaction.
- Contrats automatisés vérifient l’intégration du dépôt au serveur et la présence des verrous/transactions.
- Limite de validation : aucune base PostgreSQL réelle n’est configurée ici ; la migration et les requêtes doivent encore être exécutées sur une base dédiée, avec tests multi-connexions. Les notifications spécifiques au prêt et les interfaces dédiées restent à intégrer.


## TROC 3.103.0 — interface web et client mobile du prêt contre service
- La fiche d'une annonce de prêt publiée permet à un membre connecté autre que le propriétaire de demander le prêt, avec dates de restitution et d'exécution du service. La demande rappelle que l'acceptation du propriétaire reste nécessaire.
- Ajout de l'espace « Mes prêts » sur le web : consultation des prêts, actions disponibles selon le rôle et l'état (acceptation, remise, restitution, confirmation du service) et signalement d'un litige.
- Le client API Flutter expose les méthodes authentifiées de demande, consultation et action sur un prêt ; l'écran mobile complet reste à intégrer.
- Tests de contrat ajoutés pour le parcours web et les méthodes API mobiles. Aucune compilation Flutter, aucun test navigateur réel et aucun test sur PostgreSQL réel n'ont été effectués.


## TROC 3.104.0 — espace mobile « Mes prêts »

L'application Flutter dispose maintenant d'un onglet dédié au suivi des prêts contre service. Le membre voit son rôle, l'état du prêt, le service attendu et les échéances. Les actions sont proposées selon le rôle et l'état : acceptation, remise, restitution, confirmation du service, annulation autorisée et signalement d'un litige. Le parcours s'appuie sur les méthodes API ajoutées précédemment.

Le client Flutter n'a pas été compilé ni exécuté sur appareil dans cet environnement ; un test de contrat statique vérifie la présence des écrans et actions. Les tests PostgreSQL réels restent non exécutés faute de `DATABASE_URL`.


## TROC 3.106.0 — workflow transactionnel DONATION

La migration 026 ajoute les tables `donations` et `donation_events`. Une demande est créée uniquement depuis une annonce publiée en mode `DONATION`. Le propriétaire accepte ou refuse ; après acceptation, l'annonce est réservée dans la même transaction PostgreSQL que la transition. Le propriétaire confirme la remise, puis le bénéficiaire confirme la réception ; l'annonce passe alors à `EXCHANGED`. Un litige peut être signalé par l'une ou l'autre partie. Aucune contrepartie, aucun service, paiement ou jeton n'est demandé. Les routes HTTP, le parcours web et les méthodes du client API mobile sont présents. L'écran mobile dédié et la résolution administrative des litiges de don restent à construire.


## TROC 3.106.0 — parcours mobile des dons et notifications durables

- L’application Flutter expose désormais la demande d’un don depuis une annonce, puis un espace « Mes dons » avec les actions autorisées selon le rôle et l’état : accepter/refuser, annuler sa demande, déclarer la remise, confirmer la réception et signaler un litige. Le don reste strictement sans contrepartie.
- Les workflows PostgreSQL de don et de prêt contre service alimentent maintenant `notification_outbox` dans la même transaction que la demande ou l’action. Le déclencheur de la migration 020 copie ces notifications vers l’inbox durable.
- Le contenu des notifications est limité à l’identifiant du dossier, l’événement et l’acteur ; aucun motif privé de litige n’est diffusé.
- Les notifications sont persistées dans l’inbox in-app ; aucun fournisseur push FCM/APNs/Web Push n’est configuré ou revendiqué.
- Tests de contrat ajoutés pour le parcours mobile et l’enqueue transactionnel. Flutter/Dart et PostgreSQL live doivent encore être exécutés dans un environnement disposant des outils et services correspondants.

### Litiges de dons (3.107.0)
Les administrateurs peuvent consulter `GET /api/v1/admin/donation-disputes` et résoudre un dossier via `POST /api/v1/admin/donation-disputes/:id/resolution` avec `decision` égal à `RESUME` ou `CANCEL` et un motif de 10 à 1000 caractères. `CANCEL` n'est autorisé que si le bien n'a pas encore été déclaré remis. La migration 027 doit être appliquée avant d'utiliser ces routes avec PostgreSQL.

### Notifications mobiles (3.108.0)
Le client Flutter expose maintenant la boîte de réception durable des notifications : liste paginée, compteur non lu, marquage individuel et marquage global comme lu. L'onglet « Alertes » présente les événements de dons et de prêts avec des libellés lisibles et un indicateur de notifications non lues. Cette livraison utilise les routes inbox déjà présentes ; elle ne configure pas les notifications push système.


### Administration des litiges (3.109.0)
Le web inclut un panneau réservé aux administrateurs pour consulter et résoudre les litiges de dons. Les décisions doivent être motivées ; une annulation ne peut pas effacer une remise physique déjà déclarée. Voir `docs/OPERATIONS_DISPUTES_AND_RELEASE.md` pour la procédure d'exploitation et la checklist de pré-déploiement.

## TROC 3.112.0 — refus explicite d'un prêt et supervision

- Le prêteur peut désormais refuser explicitement une demande de prêt contre service en attente (`REJECT`). Le refus est historisé comme `LOAN_REJECTED` et clôt la demande sans remise du bien ; il est distinct de l'annulation d'un prêt déjà accepté.
- Les interfaces web et Flutter proposent l'action « Refuser » au prêteur. Le bénéficiaire ne peut pas refuser à la place du propriétaire.
- Ajout de `GET /health/live`, indépendant de PostgreSQL, pour la sonde de vie. `GET /health/ready` reste la sonde de disponibilité du dépôt.
- Documentation d'exploitation enrichie : supervision, alertes, secrets à ne jamais journaliser et limite du rate limiter local en déploiement multi-instance.
- Validation : 374 tests, 362 réussis, 0 échec, 12 ignorés ; contrôle syntaxique réussi ; manifeste 183 fichiers vérifié.
- Limites : pas de PostgreSQL live, de compilation Flutter, de test navigateur réel ni de déploiement dans cet environnement.


## TROC 3.113.0 — contrôles de dates et cohérence de sécurité
- Le domaine des prêts rejette explicitement une horloge invalide lors de la création ou d'une action, au lieu de laisser remonter une exception `RangeError`.
- Le point d'accès natif de connexion par jeton renvoie désormais l'en-tête HTTP `Retry-After` en cas de limitation, comme la connexion web.
- La checklist pilote précise des repères de revue hebdomadaire et les règles de traitement des échéances : un retard ne clôture jamais automatiquement un prêt.
- Validation automatisée : à renseigner après exécution de la suite ; PostgreSQL live, compilation Flutter et navigateur réel restent à valider séparément.

## Version 3.114.0

- PostgreSQL live-test expectation aligned with the 33 migrations currently shipped (001–033).
- API package and Flutter client version metadata aligned at 3.114.0.
- Added release contract tests for version alignment and migration-count expectations.
- Added explicit Go/No-Go gates for the pilot, including live PostgreSQL, restore drills, Android device tests, browser tests, operations and privacy review.

## Version 3.116.0
- Alignement de la version exposée par les trois endpoints de santé avec la version du paquet et du client Flutter.
- Test HTTP couvrant `/health`, `/health/live` et `/health/ready` pour éviter une version de supervision obsolète.
- Checklist pilote complétée avec un contrôle explicite de cohérence des versions déployées.

## Version 3.116.0
- Renforcement des en-têtes HTTP : isolation du contexte de navigation, désactivation des politiques cross-domain historiques et restriction des permissions caméra/microphone.
- Vérification automatisée des en-têtes sur les réponses nominales, d'erreur et de disponibilité.
- Ce renforcement ne constitue pas une CSP complète ; la CSP devra être définie après audit des scripts/styles réellement utilisés par les interfaces web.


## Version 3.128.0 — prêt gratuit sur Android

- Le client Flutter expose les appels API du prêt gratuit : demande avec date de restitution, consultation des prêts et actions sur le workflow.
- Les annonces Android peuvent être filtrées par prêt gratuit, publiées en `LOAN_FREE` et demandées depuis leur fiche.
- Un espace mobile distinct « Prêts gratuits » permet l’acceptation, le refus, la remise, la déclaration de restitution, la confirmation du retour, l’annulation avant remise et le signalement d’un litige.
- Le prêt gratuit reste distinct du prêt contre service : aucune étape de service ni contrepartie n’est affichée dans ce parcours.
- Validation limitée aux tests Node et contrats statiques ; aucun build Flutter/Android ni test sur appareil n’a été exécuté dans cet environnement.


## Version 3.131.0 — décision administrative sur les litiges de prêt gratuit
- Ajout de `PATCH /api/v1/admin/free-loan-disputes/:id/decision`, réservé aux administrateurs.
- Décisions disponibles : `RESUME_WORKFLOW` (reprise à l’état antérieur) et `CLOSE_NOT_HANDED_OVER` (annulation uniquement si le bien n’a pas été remis).
- Toute décision exige un motif, est inscrite dans la chronologie et ne peut pas être appliquée deux fois. Une remise physique antérieure interdit la clôture administrative par annulation.
- Tests mémoire et HTTP ajoutés ; l’adaptateur PostgreSQL utilise une transaction et verrouille la ligne du prêt. La validation PostgreSQL réelle reste à exécuter.


## Version 3.131.0 — espace web des litiges de prêts gratuits
Ajout d’un espace administrateur web distinct pour les litiges de prêts gratuits : consultation des motifs et de l’historique, reprise du parcours ou clôture uniquement avant remise physique. Les droits sont contrôlés côté API ; l’interface ne remplace pas ces contrôles.


## Version 3.132.0 — journal des décisions administratives

Ajout d'un journal persistant des décisions prises sur les litiges de prêts gratuits, consultable par les administrateurs. Chaque entrée conserve l'identifiant du prêt, l'administrateur, la décision, le motif, l'état antérieur, l'état obtenu et la date. La lecture est protégée par le rôle ADMIN. Migration : `029_admin_free_loan_decisions.sql`.


## Version 3.133.0 — filtres du journal administratif

- Le journal des décisions de prêts gratuits accepte des filtres par identifiant d'administrateur, type de décision et période.
- L'interface d'administration expose ces filtres ; les valeurs sont transmises à l'API, qui valide les décisions et les intervalles de dates.
- Les requêtes PostgreSQL utilisent exclusivement des paramètres liés et une pagination bornée ; la mémoire applique les mêmes filtres.
- Migration 031 : index composites pour les consultations par administrateur ou type de décision et date.
- La route du journal reste strictement réservée au rôle ADMIN.


## Version 3.134.0 — journal administratif unifié

- Ajout d'une vue PostgreSQL `admin_audit_journal` qui rassemble les événements administratifs existants : comptes, rôles, modération photo, signalements communautaires et décisions de prêts gratuits.
- Nouvelle route `GET /api/v1/admin/audit-journal`, réservée aux administrateurs, avec filtres par catégorie, administrateur, action et période, ainsi qu'une pagination bornée.
- Adaptateur mémoire aligné pour la catégorie des décisions de prêts gratuits ; les autres catégories reflètent les tables persistantes et nécessitent PostgreSQL.
- La vue ne crée pas de nouvelle source de vérité et ne modifie pas les journaux spécialisés. Les décisions de dons et d'échanges ne sont pas encore intégrées à cette vue.
- Migration 032 et tests de contrôle d'accès, filtres et pagination.


## Version 3.135.0 — socle de matching Swap
Un premier moteur déterministe et explicable repère des compatibilités d'annonces pour les échanges directs et les cycles de 3 à 8 participants. Il filtre les annonces non publiées et les modes autres que l'échange, fournit des raisons de classement et ne crée jamais un échange automatiquement : le consentement de chaque membre reste obligatoire. Ce socle n'est pas présenté comme une IA. Il est accessible via `GET /api/v1/swaps/matches` (authentification requise), mais reste à intégrer aux interfaces mobile et web.


## TROC 3.136.0 — reclassement sémantique configurable
- Ajout d'un adaptateur d'embeddings compatible avec les API de type OpenAI, désactivé par défaut.
- Lorsque le fournisseur est configuré, les correspondances candidates sont reclassées selon la similarité sémantique entre le besoin exprimé et l'offre publiée. Le moteur déterministe conserve les filtres d'éligibilité et la génération des candidats.
- Configuration : `TROC_EMBEDDINGS_URL`, `TROC_EMBEDDINGS_API_KEY` et, facultativement, `TROC_EMBEDDINGS_MODEL`. Les endpoints distants doivent utiliser HTTPS.
- En cas d'indisponibilité du fournisseur, l'API revient au classement déterministe et signale `semanticStatus: TEMPORARILY_UNAVAILABLE`. Sans configuration, elle signale `NOT_CONFIGURED`.
- Cette couche est une intégration IA prête à être activée, mais elle ne fonctionne pas réellement tant qu'un fournisseur et une clé valides ne sont pas configurés. Aucun secret n'est stocké dans le code.


## Nouveautés 3.139.0 — suggestions intelligentes visibles
- Ajout d’un espace Web authentifié « Suggestions de troc » qui présente les échanges directs et les chaînes circulaires, les scores et les explications disponibles.
- Les suggestions n’engagent personne : aucun échange ni réservation n’est créé par leur affichage et le consentement individuel reste obligatoire.
- La recherche API parcourt jusqu’à 500 annonces publiées par pages de 50 au lieu de limiter le matching aux 50 annonces les plus récentes ; l’API indique si ce plafond a été atteint.
- Le reclassement sémantique conserve explicitement `consentRequired: true`.
- La couche sémantique reste optionnelle et nécessite un fournisseur d’embeddings configuré pour fonctionner réellement. Elle reclasse les candidats trouvés par le moteur de règles ; elle ne découvre pas encore à elle seule les correspondances manquées par ce premier filtre.

## Nouveautés 3.139.0 — suggestions intelligentes sur Android

- Le client Flutter appelle désormais la route authentifiée `/api/v1/swaps/matches`.
- Un onglet « Suggestions » présente les échanges directs et les chaînes circulaires, avec score et raisons disponibles.
- L’interface indique si le reclassement sémantique IA est actif ou si le moteur classique est utilisé.
- Les suggestions restent informatives : aucun échange n’est créé et le consentement de chaque participant demeure obligatoire.
- La vérification Node teste le contrat source du client mobile. La compilation Flutter native reste à exécuter dans un environnement équipé de Flutter.

## Nouveautés 3.139.0 — détails et actions SWAP

Les suggestions de correspondance retournent désormais, pour chaque annonce impliquée, un résumé strictement limité au titre, à la catégorie, à la ville, au type d'annonce et à l'identifiant interne du propriétaire. Les champs de contact et les données privées ne sont pas exposés dans ce résumé. Sur Android, une suggestion ouvre son détail ; un SWAP direct peut lancer le parcours de proposition existant. Une chaîne circulaire ouvre le parcours de configuration correspondant au nombre de participants, sans prétendre préremplir automatiquement la chaîne détectée. Aucun échange n'est créé sans action explicite et accord des participants.


## Nouveautés 3.142.0 — SWAP circulaire prérempli
- Depuis une suggestion circulaire, Android transmet maintenant au parcours de proposition les identifiants exacts des annonces détectées par SWAP, y compris l'annonce du membre connecté.
- Le parcours recharge les annonces d'échange publiées par pages pour retrouver ces identifiants, puis préselectionne les annonces correspondantes. Les utilisateurs peuvent vérifier ou modifier les sélections avant envoi.
- Si une annonce détectée n'est plus disponible, le parcours ne la présente pas comme sélectionnée ; les sélections restent vérifiables et chaque participant doit toujours accepter.
- Aucun échange n'est créé par le simple affichage d'une suggestion.


## Nouveautés 3.142.0 — intégrité du moteur SWAP circulaire
- Les cycles sont désormais fermés par la compatibilité avec l’annonce exacte du premier participant.
- Une chaîne contient une annonce par participant, dans un ordre cohérent avec les propriétaires.
- Une autre annonce appartenant au premier participant ne peut plus être utilisée pour valider artificiellement la boucle.
- Des tests dédiés couvrent les cycles exacts et les faux cycles.

## Nouveautés 3.142.0 — pertinence des correspondances SWAP
- Le score privilégie désormais la correspondance entre le bien proposé (titre/catégorie) et le besoin exprimé (champs de recherche explicites, avec description en compatibilité ascendante).
- La ville, la catégorie et la nature de l'annonce ne peuvent plus créer seules une correspondance : un recoupement textuel offre/besoin est obligatoire.
- Les poids favorisent le besoin réel (jusqu'à 80 points), puis catégorie (10), ville (5) et nature de proposition (5).
- Trois tests couvrent les faux positifs géographiques/catégoriels, les champs de besoin explicites et les descriptions sans besoin exploitable.


## Nouveautés 3.143.0 — transparence sur les estimations de valeur SWAP

SWAP expose désormais, pour chaque échange direct et chaque maillon d'une chaîne circulaire, une comparaison indicative des valeurs estimées renseignées par les membres. Cette information est strictement informative : elle ne modifie jamais le score de compatibilité, ne bloque aucun échange et ne crée ni argent, ni jeton, ni crédit compensatoire. En l'absence d'estimations comparables, l'application l'indique explicitement.


## Nouveautés 3.145.0 — fraîcheur des suggestions SWAP

Les résultats SWAP incluent l'instant du contrôle et la date de dernière mise à jour connue de chaque annonce. Une annonce de plus de 30 jours est signalée `CHECK_WITH_OWNER` : elle n'est pas supprimée automatiquement, car l'ancienneté ne prouve pas son indisponibilité. L'utilisateur est invité à confirmer avec son propriétaire. La création d'une proposition reste soumise aux contrôles serveur du dépôt (annonce publiée, disponible et appartenant au participant) au moment de la création. Cette réponse de suggestions n'est pas une réservation et ne garantit pas la disponibilité future.


## Nouveautés 3.145.0 — reclassement sémantique SWAP plus précis

Le reclassement optionnel construit désormais le texte du besoin à partir des champs explicites (`wantedTitle`, `desiredTitle`, `lookingFor`, `wantedDescription`, `desiredDescription`) avant le repli historique sur la description. Il ne sollicite le fournisseur que si le moteur déterministe a déjà trouvé des candidats, ce qui évite un appel inutile lorsqu'aucune correspondance n'existe. Les réponses du fournisseur sont contrôlées : indices uniques et dans l'ordre attendu, vecteurs numériques non vides et dimensions cohérentes. Cette évolution améliore le classement des candidats existants ; elle ne transforme pas encore le moteur déterministe en détecteur autonome de correspondances conceptuelles.


## Nouveautés 3.146.0 — découverte conceptuelle SWAP
- Le fournisseur d'embeddings peut désormais détecter des correspondances conceptuelles sans recoupement lexical préalable, y compris des besoins formulés différemment (ex. produits alimentaires différents).
- Découverte des échanges directs et des cycles de 3 à 8 participants ; seules les annonces publiées en mode échange sont éligibles.
- Calcul limité à 240 annonces par recherche sémantique pour maîtriser la charge et le coût ; les suggestions restent soumises au consentement individuel.
- Si le fournisseur IA est absent ou indisponible, le moteur déterministe reste le mécanisme de secours.


## Nouveautés 3.147.0 — robustesse des chaînes SWAP

- Exploration des chaînes sémantiques plafonnée à 5 000 extensions de chemins par défaut, avec au plus 12 voisins par annonce (valeurs configurables et bornées).
- Score circulaire pénalisant le maillon le plus faible ; les directions de chaînes distinctes ne sont plus fusionnées sur la seule base des mêmes annonces.
- Réponse API enrichie avec le nombre d’extensions et l’indication d’une recherche tronquée.
- Tests de plafonnement et de score du maillon faible.

## Nouveautés 3.148.0 — équilibre du pool sémantique SWAP

Le texte vectorisé d'une annonce inclut son titre, sa catégorie et sa description d'offre, tandis que le besoin reste traité séparément. Le pool de découverte est plafonné et réparti pour éviter qu'un membre ayant beaucoup d'annonces ne monopolise les places au détriment des autres participants. L'API expose la taille du pool, sa limite, sa composition et l'éventuelle troncature afin que cette limite soit visible et contrôlable.


## Nouveautés 3.150.0 — réduction des faux positifs sémantiques

La découverte conceptuelle par embeddings exige désormais un besoin explicite renseigné par le membre (`wantedTitle`, `desiredTitle`, `lookingFor`, `wantedDescription` ou `desiredDescription`). Une description générale de l'objet proposé n'est plus interprétée comme une demande. Les annonces sans besoin explicite restent utilisables par le moteur déterministe historique, mais sont écartées de la découverte IA ; l'API expose leur nombre dans `excludedWithoutExplicitNeed`.


## Nouveautés 3.150.0 — transparence des maillons SWAP
- Les correspondances sémantiques directes exposent les deux scores directionnels (besoin A vers offre B et besoin B vers offre A), ainsi que le score du maillon le plus faible.
- Les chaînes circulaires exposent le score de chaque transition dans l'ordre exact de la chaîne ; le score faible n'est donc plus une valeur opaque.
- Ces scores expliquent la pertinence calculée par le moteur, mais ne constituent ni une garantie d'échange ni un consentement. Les participants restent libres de refuser.


## Nouveautés 3.152.0 — retours membres SWAP

- Ajout de retours privés par membre et par annonce : `INTERESTED`, `NOT_INTERESTED`, `HIDE_LISTING`.
- API authentifiée `POST /api/v1/swaps/feedback` et `DELETE /api/v1/swaps/feedback/:listingId`.
- Les annonces masquées sont exclues des suggestions de ce membre ; les retours positifs et négatifs ajustent le classement.
- Stockage PostgreSQL via la migration 033 ; adaptation mémoire réservée au développement.
- Aucun retour n'est visible par les autres membres et aucun échange n'est accepté automatiquement.
- Cette livraison expose le mécanisme côté API ; les commandes visuelles web et Flutter seront raccordées dans un bloc ultérieur.

## Nouveautés 3.152.0 — réactions SWAP dans les interfaces
- Les interfaces Web et Flutter exposent les trois réactions privées par annonce proposée : intéressé, pas intéressé et masquer.
- Les réactions sont envoyées à l'API authentifiée existante ; elles restent personnelles et n'acceptent jamais un échange.
- La suppression d'une réaction reste disponible via l'API ; le contrôle d'annulation dans l'interface sera ajouté dans un bloc ultérieur.
- Vérifier la compilation Flutter native dans un environnement disposant du SDK Flutter.


## Nouveautés 3.154.0 — préférences SWAP persistantes dans les interfaces
- Chaque détail d'annonce dans les suggestions renvoie la préférence privée déjà enregistrée pour le membre connecté.
- Web et Flutter affichent le choix existant et proposent « Annuler mon choix » via la route DELETE.
- Une préférence masquée reste masquée après actualisation/reconnexion tant qu'elle n'est pas explicitement retirée.
- Les préférences restent privées et n'ont aucun effet sur les suggestions des autres membres.


## Nouveautés 3.154.0 — préférences SWAP avec décroissance temporelle

Les réactions « intéressé » et « pas intéressé » influencent désormais le classement avec une demi-vie de 30 jours : leur poids diminue progressivement, sans effacer la préférence enregistrée. Le masquage reste une exclusion explicite jusqu'à ce que le membre retire son choix. Les réponses de l'API exposent l'ajustement appliqué et la demi-vie utilisée.


## Nouveautés 3.155.0 — diversité de présentation SWAP

- Les suggestions directes et les chaînes circulaires sont réordonnées avec une pénalité douce lorsque les mêmes membres sont déjà apparus dans les suggestions précédentes de la même réponse.
- Les scores de compatibilité ne sont pas modifiés et aucun candidat n'est supprimé par cette règle. Les scores restent le critère de départ et départagent les candidats à exposition comparable.
- L'API expose `diversityRank`, `diversityPenalty` et `diversityPolicy` pour rendre ce réordonnancement explicite.
- La pondération des préférences membres utilise un instant de référence stable pour toute la réponse.


## Nouveautés 3.157.0 — bassin sémantique élargi et équitable

- Le bassin maximal de découverte sémantique passe de 120 à 240 annonces, sans modifier le plafond général de collecte déterministe (500 annonces).
- Les annonces des autres membres sont sélectionnées par tours successifs, une annonce par membre et par tour, afin qu'un compte avec de nombreuses annonces ne monopolise pas le bassin.
- Le plafond de calcul des chaînes et la limite de voisins par annonce restent inchangés pour maîtriser les coûts et les temps de réponse.
- Le fournisseur d'embeddings reste facultatif : sans configuration, SWAP continue de fonctionner en mode déterministe.


## Nouveautés 3.157.0 — chaînes SWAP plus diversifiées
- Le moteur sémantique privilégie désormais le meilleur voisin de chaque membre avant de retenir plusieurs annonces d’un même membre. Cela évite de gaspiller le plafond de voisins alors qu’une chaîne ne peut contenir qu’une seule annonce par participant.
- Chaque chaîne circulaire expose explicitement son maillon le plus faible (`weakestLink`) avec les annonces source et cible et son score. Les échanges directs exposent le même diagnostic directionnel.
- Le seuil de compatibilité, le plafond de voisins, le plafond d’expansion et le consentement individuel restent inchangés.


## Nouveautés 3.160.0 — robustesse et alternatives SWAP
- Les chaînes déterministes exposent le score de chaque transition et identifient explicitement le maillon le plus faible.
- Classement des chaînes circulaires privilégiant le maillon faible (70 %) puis la moyenne des transitions (30 %).
- Cycles orientés alternatifs conservés au lieu de fusionner toutes les permutations d'un même groupe de participants.
- Exploration déterministe bornée à 5 000 extensions et 12 voisins par annonce par défaut ; la réponse signale la troncature.
- Les échanges directs exposent aussi leurs scores directionnels et leur maillon le plus faible.

### Compléments 3.160.0 — cohérence des détails et limite du pool SWAP
- Les annonces détaillées des chaînes circulaires exposent désormais le retour privé du membre (`memberFeedback`), comme les suggestions directes ; la donnée reste strictement personnelle.
- Le calcul de fraîcheur (`lastUpdatedAt`, `ageDays`, `freshness`) est commun aux détails directs et circulaires.
- La limite de collecte de 500 annonces est désormais mesurée avec une lecture sentinelle : exactement 500 annonces ne sont plus signalées à tort comme tronquées ; une 501e annonce déclenche `listingPoolTruncated=true`.
- Ces améliorations ne réservent aucune annonce et ne remplacent pas la vérification de disponibilité lors de la proposition.

## Nouveautés 3.160.0 — fiabilité des correspondances SWAP

- Un échange direct n'est proposé que si les deux besoins sont compatibles au seuil demandé ; une compatibilité à sens unique ne suffit plus.
- Le graphe déterministe et la découverte sémantique écartent les annonces sans identifiant exploitable et les identifiants dupliqués, afin d'éviter qu'un même nœud soit remplacé dans les index du graphe.
- Les chaînes circulaires conservent leurs contrôles existants : une annonce par participant, fermeture sur l'annonce exacte de départ et consentement explicite de chaque membre.
- La découverte sémantique reste optionnelle et désactivée sans fournisseur configuré.


## Nouveautés 3.161.0 — protection des données et coût IA maîtrisé

- Les textes envoyés au fournisseur d'embeddings sont nettoyés des URL, adresses e-mail et numéros de téléphone détectables.
- Les champs d'offre et de besoin sont normalisés et limités en longueur avant l'appel externe.
- Les textes identiques ne sont vectorisés qu'une seule fois par recherche ; les vecteurs sont ensuite réassociés aux annonces d'origine.
- La découverte sémantique conserve ses contrôles de compatibilité directionnelle, de chaîne circulaire et de consentement humain.


## Nouveautés 3.162.0 — qualité des entrées sémantiques et transparence SWAP

- La découverte sémantique écarte les annonces dont l’offre devient vide après nettoyage des coordonnées personnelles, au lieu d’envoyer une entrée inutilisable au fournisseur d’embeddings.
- Les annonces écartées pour absence de besoin explicite et celles écartées pour absence d’offre exploitable sont comptabilisées séparément.
- L’API SWAP expose ces deux compteurs afin de rendre le comportement du moteur observable et diagnostiquable.
- Les parcours directs et circulaires conservent la règle de consentement explicite ; la découverte IA ne crée ni n’accepte une opération.


## Nouveautés 3.163.0 — refus des compatibilités à sens unique

- La découverte IA ne présente un échange direct que si chaque annonce répond au besoin explicite de l'autre membre au seuil de similarité configuré.
- Un cas où l'offre de A correspond au besoin de B, mais où l'offre de B ne correspond pas au besoin de A, est désormais couvert par un test de non-régression dédié.
- La proximité sémantique seule ne vaut ni intention réciproque, ni accord : les annonces doivent être publiées en mode échange, comporter une offre exploitable et un besoin explicite ; chaque participant doit ensuite consentir à l'opération.


## Nouveautés 3.164.0 — validation de la découverte sémantique de bout en bout

- Ajout d'un test d'intégration HTTP prouvant que la route authentifiée SWAP peut découvrir une compatibilité conceptuelle lorsque les termes de l'offre et du besoin ne se recoupent pas lexicalement.
- Le test vérifie la réciprocité des deux directions, le statut `HYBRID_SEMANTIC_DISCOVERY`, la provenance `SEMANTIC_CANDIDATE_DISCOVERY` et le maintien du consentement humain.
- Le test vérifie aussi qu'une suggestion IA ne crée aucune transaction automatiquement.
- Cette validation utilise un fournisseur d'embeddings simulé : elle vérifie le raccordement applicatif, pas la qualité d'un fournisseur IA distant réel.


## Nouveautés 3.165.0 — cohérence des prêts et validation PostgreSQL

- Clarification produit : TROC comporte trois familles (échange, don, prêt), le prêt ayant deux modalités qui coexistent : prêt contre service et prêt gratuit avec restitution.
- Harmonisation des documents produit et de la checklist pilote ; aucune des deux modalités de prêt n'est supprimée.
- Correction du contrôle d'intégration PostgreSQL : le dépôt contient 33 migrations numérotées 001 à 033, et le test live attend désormais 33 entrées.
- Le runbook PostgreSQL décrit les douze scénarios d'intégration présents. PostgreSQL réel, compilation Flutter et tests navigateur restent à exécuter dans un environnement disposant des outils requis.


## Nouveautés 3.166.0 — validation des chaînes SWAP à huit participants

- Ajout d’un test de bout en bout du moteur déterministe pour une chaîne circulaire de huit participants distincts, avec fermeture sur l’annonce initiale.
- Le résultat du moteur expose désormais explicitement `maxChainSize`, en complément des plafonds d’exploration et du signalement de troncature.
- Cette validation porte sur le moteur déterministe ; elle ne constitue pas une validation d’un fournisseur IA externe réel.
