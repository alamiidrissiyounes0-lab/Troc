# État vérifié — 24 décembre 2026

**Base de référence :** dépôt privé `alamiidrissiyounes0-lab/Troc`, branche `main`, commit `cdb3f0ab8335c5047c5426e842091fe0e9779a2e`. Version du paquet : `3.172.0`.

- La PR #39 « direction artistique marocaine contemporaine » est fusionnée dans `main`. Le thème Material 3, l'identité graphique originale, les sons locaux synthétisés et la démonstration SWAP sont présents dans la branche principale.
- Les anciennes PR #26 (ancienne itération graphique), #28 (stockage photo Neon) et #36 (ancienne passerelle Cloudflare) ont été fermées comme redondantes/obsolètes après vérification : leurs fonctions utiles sont déjà reprises dans `main`, dans des versions plus récentes. Aucune de ces branches ne doit être fusionnée.
- Le parcours de démonstration SWAP présente les échanges directs à deux et les chaînes circulaires à trois ou quatre participants maximum. Il est hors ligne et ne crée aucune opération réelle.
- Les sons sont originaux, synthétisés localement et désactivables. Ils ne dépendent d'aucun service audio distant.
- L'APK généré par les workflows est un APK **debug de démonstration**, non signé pour publication, non connecté à une API de production et non destiné à être présenté comme une version finale.
- Les tests sur un appareil Android physique restent à effectuer. La checklist dédiée est `docs/ANDROID_DEVICE_TEST_CHECKLIST.md`.
- Aucun fichier `LICENSE` n'est présent dans le dépôt à cette date. Le dépôt est privé ; aucune licence open source permissive n'a été ajoutée. La titularité juridique et les formalités de propriété intellectuelle ne sont pas déclarées ici.
- Le backend Neon de test est documenté dans `docs/CLOUDFLARE_EDGE.md`. Le Worker Cloudflare n'est pas déclaré opérationnel tant que son déploiement et le test de bout en bout ne sont pas prouvés. Aucune URL temporaire ne doit être intégrée à l'application.
- Aucun déploiement public, migration Neon de production, abonnement, paiement, service payant ou signature de publication n'est autorisé par les travaux de cette branche.

**Règles produit à préserver :** échanges directs à deux ; échanges circulaires à trois ou quatre participants au maximum (initiateur inclus) ; aucun argent, crédit ou jeton dans le troc ; prêts gratuits et prêts contre service conservés ; modèle de frais de plateforme non activé et montants/règles d'annulation à finaliser.

---

> **État vérifié — 22 décembre 2026, après réussite du workflow Android #51058145076.**  
> Référence du build Android : commit `f5f4d96a216ab19372c66788afb2c2a7bacce503` ; la PR #10 a synchronisé la documentation et a été fusionnée dans `main` au commit `2dfa4803ff40bb8c8c2e5a20ef3776f04bdd1c83`. Le manifeste recense 266 fichiers. Les PR #8, #9 et #10 sont intégrées. La CI qualité #51058145216 a réussi ses trois jobs avant le commit automatique du manifeste ; le workflow Android #51058145076 a ensuite réussi Flutter analyse/tests, build APK debug, contrôles Node, tests Node, vérification du manifeste, build Docker, téléversement de l’artefact et commit du manifeste.
> Artefact vérifié : `troc-android-debug-apk` (77 803 209 octets), contenant `app-debug.apk` (156 733 298 octets). Conservation GitHub jusqu’au 29 décembre 2026 à 12:38 UTC. Il s’agit d’un APK **debug**, pas d’une version signée de publication.
> Neon test : migrations 001–035 présentes, empreintes 35/35 concordantes. Les tests PostgreSQL live restent non exécutés faute de `TROC_TEST_DATABASE_URL`/`TROC_RUNTIME_TEST_DATABASE_URL`. La base de production reste non migrée.
> L’identifiant Android `com.example.troc_mobile` et la signature debug sont provisoires ; l’URL HTTPS de l’API de production n’est pas configurée. Aucun déploiement public n’est prêt.
> Règles produit maintenues : échanges directs à 2, circulaires à 3 ou 4 participants maximum (initiateur inclus), sans argent dans le troc ni crédits/tokens internes ; prêts gratuits et prêts contre service conservés.

# TROC — état de référence du projet

Dernière base de travail : **3.172.0**. Ce document est le point de reprise à lire en premier dans toute nouvelle conversation ou reprise de travail.

## Mise à jour de référence — TROC 3.172.0

### Décisions économiques à finaliser
- Direction à étudier : téléchargement et découverte gratuits, puis paiement individuel par chaque participant pour une opération d’échange acceptée. Les conditions de remboursement, d’annulation et d’échange non réalisé restent à définir avant activation. Aucun paiement ne circule entre les participants dans le troc ; aucun crédit ou token interne n’est prévu.

## Décision produit — limite des échanges collectifs

- Décision retenue : quatre participants maximum par échange, initiateur inclus. Les échanges directs restent à deux et les échanges circulaires à trois ou quatre.
- Le moteur métier serveur est plafonné à quatre ; l'interface mobile ne propose que trois ou quatre personnes pour un échange circulaire.
- La contrainte PostgreSQL existante borne déjà l'ordre des participants à 1–4 ; aucune migration de schéma n'est nécessaire.
- Un test de non-régression refuse une proposition à cinq participants. Les tests et le manifeste doivent être vérifiés dans le CI avant de considérer l'alignement terminé.


- Archive importée dans le dépôt GitHub privé et vérifiée : 236 fichiers du manifeste, aucun écart.
- Validation de cette archive : 512 tests, 497 réussis, 0 échec, 15 ignorés ; contrôle syntaxique réussi. Les 15 tests ignorés ne prouvent pas une intégration PostgreSQL réelle.
- Le dépôt contient un workflow CI et un suivi de déploiement (`docs/DEPLOYMENT_STATUS_3_172.md`). Le run #28 a validé Flutter, Docker, la syntaxe et les tests Node, mais a échoué uniquement sur une empreinte de manifeste désormais corrigée ; le workflow doit être relancé pour confirmer le succès global.
- La base Neon de production reste vierge de tables TROC ; aucune migration de production ni mise en service n'est revendiquée.

## Mise à jour de référence — TROC 3.171.0


## Correctif 3.171.0 — intégrité transactionnelle des migrations PostgreSQL

- Correction du retrait des wrappers `BEGIN` / `COMMIT` dans `scripts/migrate.js` : les commentaires SQL initiaux sont désormais préservés et le `BEGIN` réellement placé après ces commentaires est retiré avant l'exécution dans la transaction gérée par le runner.
- Ajout d'un test de non-régression parcourant les 33 migrations pour vérifier le retrait des wrappers.
- Cette correction évite qu'un `COMMIT` présent dans un fichier de migration ferme prématurément la transaction avant l'enregistrement de son empreinte SHA-256.
- La base Neon de test n'a pas encore reçu les migrations ; aucune donnée de la branche principale n'a été modifiée.

- Correction d'un défaut bloquant découvert dans le préflight pilote : le script exigeait encore 28 migrations alors que le dépôt en contient 33 (001 à 033).
- Le nombre attendu est désormais centralisé dans `EXPECTED_MIGRATION_COUNT` et partagé par les contrôles PostgreSQL ; un test de non-régression vérifie l'alignement sur 33.
- La documentation du préflight et des critères Go/No-Go est alignée sur les 33 migrations.
- Suite complète : 497 tests, 485 réussis, 12 ignorés, aucun échec ; `npm run check` réussi. Les tests PostgreSQL live restent ignorés sans base dédiée.
- Cette correction ne constitue pas une validation PostgreSQL réelle : aucune base n'est configurée dans l'environnement de travail.
- Les deux modalités de prêt restent actives : `LOAN_FOR_SERVICE` (prêt contre service) et `LOAN_FREE` (prêt gratuit avec restitution).

## Mise à jour de référence — TROC 3.169.0

- SWAP : le classement des échanges directs et des chaînes privilégie désormais le score du maillon le plus faible avant le score moyen. Une moyenne élevée ne peut donc plus masquer une proposition trop faible pour l’un des participants.
- Le classement reste déterministe à égalité grâce à un départage stable par score puis identifiants ; la diversification ne supplante le maillon faible que lorsque les deux candidats disposent de cette mesure. Les objets historiques sans cette mesure conservent leur comportement de diversification antérieur.
- Ajout d’un test de non-régression couvrant le cas d’une chaîne à moyenne élevée mais à maillon faible, qui ne doit pas passer devant une chaîne mieux équilibrée.
- Validation locale : 496 tests, dont 484 réussis et 12 ignorés, aucun échec ; contrôle syntaxique réussi. Les 12 tests ignorés et les environnements externes (PostgreSQL réel, build Android, navigateur réel, IA d’embeddings externe) ne sont pas validés par ces résultats.
- Les deux modalités de prêt restent actives : `LOAN_FOR_SERVICE` (prêt contre service) et `LOAN_FREE` (prêt gratuit avec restitution).

## Mise à jour de référence — TROC 3.168.0

- SWAP : le reclassement par embeddings recalcule maintenant chaque maillon avec un score hybride (45 % score initial, 55 % similarité sémantique), puis réapplique la priorité au maillon le plus faible.
- Les résultats réordonnés exposent les scores directionnels recalculés, le maillon le plus faible et la moyenne ; les chaînes circulaires restent classées d’abord par leur maillon le plus faible.
- Ajout d’un test de non-régression prouvant qu’une chaîne équilibrée passe devant une chaîne dont un participant reçoit une proposition faible, même après reclassement IA.
- Validation ciblée : 32 tests du fournisseur et moteur sémantique réussis. La suite complète, la syntaxe et le manifeste restent à relancer avant clôture de cette archive.
- Les deux modalités de prêt restent actives : `LOAN_FOR_SERVICE` (prêt contre service) et `LOAN_FREE` (prêt gratuit avec restitution).
- Aucune IA externe n’est présumée active : le fournisseur d’embeddings reste optionnel et doit être configuré séparément.

## Mise à jour de référence — TROC 3.167.0

- SWAP sémantique : le classement des chaînes circulaires priorise désormais le score du maillon le plus faible, puis le score global et un ordre stable par identifiants.
- Les résultats de découverte sémantique exposent aussi les limites de recherche lorsque le compte ne possède aucune annonce éligible : expansions, troncature, limite d’expansion, limite de voisins et taille maximale de chaîne.
- Validation ciblée : 31 tests du fournisseur/moteur sémantique réussis. La suite complète doit être relancée avant clôture de livraison.
- Les deux modalités de prêt restent simultanément actives : `LOAN_FOR_SERVICE` (prêt contre service) et `LOAN_FREE` (prêt gratuit avec restitution). Aucune suppression ni substitution n’est prévue.
- La version du package Node et celle du client Flutter sont alignées sur 3.167.0. Build Android natif, PostgreSQL réel et navigateur réel restent à valider dans leurs environnements dédiés.

## Mise à jour de référence — TROC 3.165.0

- Les trois familles de proposition sont : échange, don et prêt. Le prêt possède deux modalités simultanées : `LOAN_FOR_SERVICE` (prêt contre service) et `LOAN_FREE` (prêt gratuit avec restitution). Les deux doivent rester disponibles.
- Le code serveur, les interfaces Web et Flutter de la base 3.164.0 présentent déjà ces deux modalités. La version 3.165.0 harmonise les documents produit et corrige l'attente du test PostgreSQL live de 32 à 33 migrations.
- Les 33 migrations SQL sont présentes dans `database/migrations` ; leur exécution sur un vrai PostgreSQL n'a pas été réalisée dans cet environnement. Docker, `psql` et Flutter ne sont pas installés ici.
- Les tests automatisés et le contrôle syntaxique doivent être relancés sur cette version ; aucun déploiement, test navigateur réel ou build Android n'est revendiqué.

## Produit et décisions stables
- Application de troc de biens et services, particuliers et professionnels.
- Marché initial : Maroc, pilote à Casablanca ; extension progressive aux autres villes.
- Échanges directs à 2 et circulaires de 3 à 4 participants ; moteur serveur, SWAP, interface mobile et schéma PostgreSQL alignés sur quatre participants maximum.
- Pas de commission sur les échanges, pas de monnaie virtuelle ni de points obligatoires.
- Valeurs estimatives facultatives et indicatives ; négociation et consentement explicites.
- Langue initiale française ; architecture prévue pour l'arabe et éventuellement l'anglais.
- Applications cibles : Android, iOS et web.
- Confidentialité des coordonnées et adresses privées ; messagerie réservée aux participants.
- Conformité marocaine, notamment loi 09-08 et obligations CNDP, à vérifier avant lancement.

## Authentification — jalon 3.39.0
- Les membres authentifiés peuvent consulter leurs sessions actives via `GET /api/v1/auth/sessions` et révoquer une session précise via `DELETE /api/v1/auth/sessions/:id`.
- La liste ne révèle que UUID, date de création et expiration ; aucun jeton, IP ou user-agent. La révocation PostgreSQL est limitée par `user_id` et `id`.
- `POST /api/v1/auth/logout-all` reste disponible pour révoquer toutes les sessions.

## Architecture décidée
- Mobile : Flutter.
- Web : Next.js / React.
- API : Node.js, JavaScript ESM aujourd'hui, migration TypeScript possible.
- Données : PostgreSQL ; WebSocket pour messagerie ; stockage objet privé pour photos.
- Notifications envisagées : FCM, APNs et Web Push, non raccordées à ce stade.
- Une API et une base communes pour mobile, web et administration.

## Règles métier non négociables
- États : `PROPOSED`, `NEGOTIATING`, `ACCEPTED`, `IN_PROGRESS`, `COMPLETED`, `CANCELLED`, `REJECTED`, `DISPUTED`.
- Chaque participant donne son propre consentement ; aucun consentement par procuration.
- Réservation atomique de toutes les annonces ou d'aucune ; une annonce ne peut pas être engagée dans deux échanges actifs.
- Toute modification substantielle invalide les consentements antérieurs ; historique des termes versionné.
- Les propositions expirent après 72 heures ; les litiges bloquent démarrage et clôture.
- Annulation/expiration libère les annonces selon les règles de disponibilité ; clôture confirmée individuellement.
- Les participants d'une négociation ne sont pas remplaçables en cours de route.

## Socle technique historique au jalon 3.21
- Le dépôt contient un noyau API, authentification par sessions, profils, annonces, workflow d'échanges, négociation versionnée, expiration, outbox et adaptateurs mémoire/PostgreSQL.
- Les migrations SQL 001 à 016 existent. Elles n'ont pas été appliquées sur un vrai serveur PostgreSQL dans l'environnement de création.
- La version 3.5 a passé 81 tests automatisés et le manifeste SHA-256 (63 fichiers) a été vérifié avant le présent audit.
- La version 3.6 corrige la discordance de nom de dossier d’archive héritée (contenu nommé `TROC_3.3` dans l’archive 3.5), aligne le endpoint `/health` sur la version publiée et ajoute un test HTTP de concordance. Voir `VALIDATION_LEDGER.md`.
- Les contrôles sur adaptateurs mémoire, mocks et contrats SQL ne prouvent pas l'intégration PostgreSQL réelle.
- Pas encore de publication mobile/web complète, de fournisseur de notification connecté, de paiement, d'audit de sécurité indépendant ni de mise en production.

## Propriété et confidentialité du projet
Le projet, ses choix, son code, sa marque et ses actifs doivent rester sous le contrôle de son propriétaire, sous réserve du droit applicable. Ne pas intégrer de nom personnel, de société exploitante, d'identifiants, de secrets ou de données privées dans les versions de développement. L'identité et la société ne seront sollicitées qu'à la phase finale de formalisation, après avertissement explicite.

## État du jalon 3.27.0
Le client web propose maintenant une lecture de l’historique des versions de conditions, une indication des consentements individuels par participant et une action de révision des conditions. La révision passe par la route serveur existante ; elle crée une nouvelle version et réinitialise les consentements selon les règles du workflow. Ces écrans restent à tester dans un vrai navigateur.

## Prochaine étape technique
Préparer une validation d'intégration réelle PostgreSQL : exécuter les migrations 001–010 sur une base jetable, vérifier les contraintes et transactions, puis tester la concurrence sur deux connexions distinctes. Ne pas annoncer cette validation tant qu'elle n'a pas été exécutée.


## Mise à jour 3.8
- Archive 3.7 examinée : son dossier racine était `TROC_3.6/`, alors que `package.json` et `/health` annonçaient 3.7.0.
- Avant modification, la suite complète de cette base a été exécutée : 86/86 tests réussis.
- La version 3.8.0 corrige l'alignement du dossier racine, du paquet et de `/health`.
- Les modules manquants identifiés dans `INTEGRATION_AUDIT_3_7.md` restent non intégrés.
- Prochaine priorité : validation PostgreSQL réel et tests de concurrence multi-connexion ; ne pas les déclarer réalisés avant exécution.

## Mise à jour 3.9
- Renforcement du traitement HTTP : en-têtes de sécurité, `no-store` uniforme et limite stricte de 1 Mo sur les corps JSON avec statut 413 dédié.
- 88 tests automatisés réussis ; contrôle syntaxique réussi.
- Les limites structurelles restent : PostgreSQL réel non validé, frontends Flutter/Next.js absents, modules complémentaires non assemblés, fournisseurs de notification et paiement non raccordés.


## Mise à jour 3.10
- Ajout des routes de profil authentifiées : consultation personnelle, création/modification, consultation publique par identifiant.
- Les profils privés ne sont visibles que par leur propriétaire.
- Adaptateur mémoire aligné sur le contrat PostgreSQL ; validation des longueurs et de la visibilité.
- 90 tests automatisés réussis dans l'environnement de développement.
- La base PostgreSQL réelle, les frontends Flutter/Next.js et le déploiement ne sont toujours pas validés.


## TROC 3.11 — profils reliés aux annonces
- Route `GET /api/v1/profiles/:userId/listings` ajoutée.
- Le contrôle de visibilité du profil est exécuté avant la lecture des annonces.
- Seules les annonces `PUBLISHED` du propriétaire sont retournées ; pagination bornée à 50.
- Tests mémoire HTTP et contrat SQL ajoutés.
- Limites inchangées : aucun test sur un serveur PostgreSQL réel, aucune interface mobile/web, aucun stockage photo raccordé.

## Mise à jour 3.12
- Ajout de la consultation publique du détail d'une annonce publiée.
- Les annonces non publiées ne sont pas révélées par la route de détail.
- Le profil du propriétaire est renvoyé uniquement s'il est visible pour le visiteur ; un profil privé est omis (`null`).
- Adaptateurs mémoire et PostgreSQL alignés.
- Cette livraison reste un noyau API : pas d'interface web/mobile ni validation PostgreSQL réelle.


## Mise à jour 3.13
- Fondation de métadonnées et modération des photos d'annonces : migration 011, validation métier et règle d'affichage.
- Les fichiers doivent rester dans un stockage objet privé. Aucun upload réel ni lien image public n'est encore fourni ; intégration du fournisseur et validation du contenu binaire restent à faire.
- PostgreSQL réel et interface web/mobile non validés/construits.


## TROC 3.14.0 — stockage privé local des photos (socle)
- Ajout d'un service de stockage privé local avec clé aléatoire opaque, écriture exclusive et permissions restrictives (répertoire 0700, fichier 0600).
- Vérification de la signature binaire JPEG/PNG/WebP au-delà du seul type MIME déclaré ; limites de taille configurables.
- Lecture et suppression acceptent uniquement les clés générées au format attendu ; les chemins fournis par l'utilisateur sont rejetés.
- Tests unitaires sur écriture/lecture, signature incohérente, taille et traversal.
- Limites : service non raccordé aux routes HTTP ni à la table `listing_photos` ; stockage local mono-instance, pas de stockage objet S3, pas de scan antivirus, pas de redimensionnement/EXIF, pas de liens signés. Ne pas utiliser en production avant raccordement et durcissement.

## Mise à jour TROC 3.15
- Les routes d'upload et de suppression de photos sont raccordées au service de stockage privé local.
- Les métadonnées sont enregistrées par les adaptateurs mémoire et PostgreSQL ; l'identité propriétaire est contrôlée côté serveur.
- La consultation publique d'une photo exige à la fois une annonce publiée et une photo approuvée. Les nouvelles photos restent `PENDING` ; aucun endpoint de modération n'est encore livré.
- Migration 012 : positions uniques et limite de huit photos protégée par verrouillage de la ligne annonce et trigger SQL.
- Stockage local mono-instance : pas encore de stockage objet S3, d'antivirus, de traitement EXIF ni de déploiement.
- Les tests PostgreSQL sont des contrats SQL simulés ; aucune base PostgreSQL réelle n'a été utilisée.


## Mise à jour TROC 3.16
- Ajout d'un rôle utilisateur `MEMBER` / `ADMIN`, avec migration 013 ; tous les comptes existants et nouveaux restent `MEMBER` par défaut.
- Ajout d'une file d'attente de modération des photos accessible uniquement à un acteur authentifié dont le rôle en base est `ADMIN`.
- Ajout des décisions `APPROVED` / `REJECTED` ; un rejet exige un motif de 5 à 500 caractères. Une photo ne peut être modérée qu'une fois depuis l'état `PENDING`.
- Ajout d'un journal SQL d'audit avec identifiant du modérateur, décision et motif. Les métadonnées de la file n'exposent pas la clé de stockage.
- Pour promouvoir un administrateur, opération manuelle contrôlée par un opérateur de base de données après vérification d'identité ; aucune route publique ne permet de s'attribuer ce rôle.
- PostgreSQL réel non exécuté ; tests PostgreSQL restent des tests de contrat/mocks. Aucun tableau de bord visuel d'administration n'est livré.


## TROC 3.17.0 — sécurité communautaire
- Migration 014 : blocages entre membres, signalements d'annonces ou de membres, statuts de traitement et journal d'audit des décisions administratives.
- `POST /api/v1/reports` : signalement authentifié, catégories contrôlées, description de 10 à 2 000 caractères, cible existante ; empêche l'auto-signalement et les doublons encore en attente (index uniques partiels en PostgreSQL).
- `GET /api/v1/admin/reports` et `PATCH /api/v1/admin/reports/:id` : consultation et traitement réservés au rôle ADMIN ; décisions `REVIEWED`, `DISMISSED`, `ACTION_TAKEN` avec motif de 5 à 1 000 caractères et audit transactionnel PostgreSQL.
- `POST/DELETE /api/v1/blocks/:userId` et `GET /api/v1/blocks` : création idempotente, retrait et consultation privée des blocages ; interdiction de se bloquer soi-même.
- Limite importante : le blocage est enregistré et interrogeable via `isBlockedEitherDirection`, mais n'est pas encore branché aux propositions d'échange ni à une messagerie (qui n'est pas encore livrée). Ne pas prétendre qu'il bloque déjà les communications.
- Les signalements sont invisibles aux membres via l'API ; seul le rôle ADMIN accède à la file. Aucun tableau de bord visuel n'est livré.
- Tests mémoire et contrats SQL simulés uniquement ; migration 014 non appliquée sur PostgreSQL réel.


## TROC 3.18.0 — blocage appliqué aux échanges
- Vérification bidirectionnelle des blocages entre chaque paire de participants lors de la création d'une proposition directe ou circulaire.
- Vérification également lors de la révision, du consentement et du démarrage ; si un blocage intervient pendant la négociation ou après acceptation, l'échange ne peut plus avancer tant qu'il subsiste.
- Les contrôles PostgreSQL sont exécutés dans la transaction de workflow ; adaptateur mémoire aligné.
- Le déblocage réautorise une nouvelle proposition.
- Limites : aucune intégration à la messagerie (non développée) ; aucune validation sur PostgreSQL réel ; pas de frontend.


## TROC 3.19.0 — cohérence concurrente des blocages
- Verrous consultatifs PostgreSQL transactionnels communs au blocage, déblocage et workflow d'échange, indexés par paire de membres triée.
- Création/révision/consentement/démarrage prennent ces verrous avant la lecture des blocages ; les opérations de blocage et déblocage prennent le même verrou avant mutation.
- Cette sérialisation empêche une course où un blocage pourrait être inséré ou retiré entre le contrôle métier et le commit de l'échange.
- Validation PostgreSQL réelle non exécutée dans l'environnement de développement ; les tests de contrat ne prouvent pas l'exécution du moteur SQL.

## TROC 3.20.0 — diagnostic PostgreSQL en lecture seule
- Ajout de `npm run db:status`, un diagnostic qui se connecte à la base configurée par `DATABASE_URL` et ouvre explicitement une transaction `READ ONLY`.
- Compare les migrations locales avec le registre `troc_schema_migrations` : migrations en attente, sommes de contrôle modifiées et migrations inconnues présentes dans la base.
- Le diagnostic ne lance aucune migration et ne modifie aucune table ; il permet de vérifier l'état avant toute opération de mise à niveau.
- Ajout de tests unitaires des trois catégories d'écart et alignement de `/health` sur 3.20.0.
- Aucune connexion à un serveur PostgreSQL réel n'a été disponible pendant cette livraison ; la commande n'a donc pas été exécutée contre une base réelle.


## TROC 3.21.0 — harnais d'intégration PostgreSQL
- `npm run test:postgres` lance le runner de migrations puis les tests live contre `TROC_TEST_DATABASE_URL`.
- Barrière de sécurité : le nom de la base doit contenir explicitement `test`, sinon arrêt avant migration. Utiliser exclusivement une base de test jetable/dédiée, jamais la base de production ou une base contenant des données utiles.
- Tests live : registre des 16 migrations, revendication concurrente d'une annonce par deux échanges, rollback d'une réservation multi-annonces invalide. Nettoyage des fixtures après exécution.
- Environnement courant : aucun serveur PostgreSQL/Docker/psql disponible ; les trois tests live sont donc présents mais ignorés. Les tests unitaires/mocks ne constituent pas une validation réelle PostgreSQL.

## TROC 3.22.0 — premier client web
- Première interface web responsive ajoutée sous `web/` : accueil, recherche/filtrage des annonces, inscription, connexion et publication.
- Appels vers les endpoints existants `/api/v1/auth/register`, `/api/v1/auth/login` et `/api/v1/listings`.
- Session par cookie HTTP-only, `credentials: same-origin`; rendu des données API via `textContent`, sans `innerHTML`.
- Tests de contrat statiques du client web ajoutés.
- Limites : aucun hébergement statique/reverse proxy n'est configuré ; le serveur Node ne sert pas `web/`. Pas encore de parcours d'échange, messagerie, interface de modération, photos côté navigateur ni applications mobiles. Le parcours doit être validé sur HTTPS en raison du cookie `Secure`.


## Mise à jour 3.23.0
Interface web enrichie d'un espace personnel (lecture/édition du profil, visibilité publique/privée et déconnexion). Tests du client web renforcés. Les tests réels PostgreSQL et le déploiement restent à effectuer.

## Mise à jour TROC 3.24.0
- Le client web permet d'ouvrir le détail d'une annonce publiée.
- Le détail peut présenter le profil public du propriétaire, uniquement si la visibilité serveur l'autorise.
- Le profil public expose les annonces publiées du membre ; les profils privés restent non accessibles aux visiteurs.
- Interface construite avec DOM sécurisé (`textContent`), sans injection HTML depuis l'API.
- Validation de livraison : 132 tests réussis, 0 échec, 3 tests PostgreSQL live ignorés ; pas de navigateur réel ni de PostgreSQL réel.
- Le client web n'est pas encore déployé et le serveur ne sert pas encore automatiquement le dossier `web/`.

## Mise à jour TROC 3.25.0
- Ajout de `GET /api/v1/my/listings`, protégé par session, pour retourner uniquement les annonces publiées du membre connecté.
- Depuis le détail d'une annonce appartenant à un autre membre, le client web permet de sélectionner l'une de ses propres annonces et d'envoyer une proposition d'échange direct.
- La création utilise `POST /api/v1/exchanges` et délègue les contrôles d'appartenance, de disponibilité, de blocage et de revendication atomique au workflow serveur.
- Le texte de conditions est facultatif et plafonné à 3 000 caractères par le workflow métier.
- Aucun consentement n'est présumé pour l'autre participant : la proposition reste en attente de son accord individuel.
- La page affiche les erreurs métier usuelles sans exposer de données privées.
- Validation finale : 134 tests réussis, 0 échec, 3 tests PostgreSQL live ignorés ; contrôle syntaxique réussi ; manifeste 88 fichiers vérifié sans différence.


## Version 3.26.0

Member exchange inbox and lifecycle actions integrated in the web client. Authenticated member-scoped list endpoint. Consent remains explicit; cancel/start/individual completion confirmation use existing workflow endpoints. Real PostgreSQL and browser E2E not yet validated.


## État du jalon 3.28.0
L’éditeur de révision web permet désormais à un participant de remplacer son annonce proposée tout en conservant celles des autres participants. Les annonces sont chargées depuis la route authentifiée `/api/v1/my/listings`; la composition révisée est envoyée au workflow serveur, qui reste responsable de vérifier propriété, publication, réservation et conflits de réservation. Une révision crée une nouvelle version et invalide les consentements antérieurs. Le parcours est couvert par un test de contrat client ; aucun test navigateur ni PostgreSQL réel n’a été exécuté.

## État du jalon 3.29.0 — messagerie privée d'échange
Avancement global estimé : **36 %** (contre 35 % au jalon 3.28). Cette hausse d'un point reflète l'ajout du stockage, des routes, des contrôles d'accès et du premier écran de messagerie ; elle ne signifie pas que le produit est prêt pour la production.
La version 3.29 ajoute une messagerie REST privée rattachée à chaque échange. Seuls les membres inscrits dans `exchange_participants` peuvent consulter l'historique ou envoyer un message. Les messages sont limités à 4 000 caractères, paginés par identifiant, stockés dans une table dédiée et liés par clé étrangère composite au couple échange/participant. Les messages ne peuvent pas être modifiés ou supprimés via l'API. L'envoi est fermé après les états terminaux (`COMPLETED`, `CANCELLED`, `REJECTED`) ; l'historique reste consultable en lecture seule. Les blocages entre participants interdisent l'envoi et utilisent les mêmes verrous consultatifs transactionnels que le mécanisme de blocage PostgreSQL.

L'interface web propose un panneau de conversation dans chaque échange. Le contenu des messages est rendu comme texte, jamais comme HTML. Cette version utilise des requêtes HTTP explicites ; le temps réel WebSocket, les accusés de lecture, les notifications push/e-mail et la modération de contenu ne sont pas encore intégrés. Migration 015 ajoutée mais non appliquée à une vraie base PostgreSQL dans cet environnement. Aucun test navigateur réel ni test PostgreSQL live exécuté.


## TROC 3.30.0 — notifications privées de nouveaux messages
- Chaque message envoyé déclenche une entrée `EXCHANGE_MESSAGE` dans l'outbox pour chacun des autres participants de l'échange ; l'expéditeur ne reçoit pas sa propre notification.
- Le payload ne contient ni le texte du message ni son contenu privé : uniquement `exchangeId`, `messageId` et `senderUserId`.
- PostgreSQL : insertion du message et fan-out de l'outbox dans la même transaction ; si l'outbox échoue, l'envoi du message est annulé aussi.
- Adaptateur mémoire aligné pour le développement et les tests.
- Cette version prépare la livraison par un fournisseur, mais n'en connecte aucun : pas de push FCM/APNs/Web Push, pas de temps réel ni d'accusés de lecture.


## État du jalon 3.30.0 — notifications de messages
La messagerie privée de la version 3.29 alimente désormais l'outbox de notifications : une notification `EXCHANGE_MESSAGE` est créée pour chaque autre participant, dans la même transaction que le message. Le contenu du message n'est jamais copié dans le payload de notification. En cas d'échec d'insertion dans l'outbox, toute la transaction est annulée. Adaptateur mémoire aligné. Validation : 146 tests réussis, 0 échec, 4 tests PostgreSQL live ignorés ; contrôle syntaxique réussi. Aucun fournisseur de push ni service temps réel n'est connecté.


## TROC 3.31.0 — worker de livraison des notifications
- Ajout d'un worker d'outbox qui réclame les notifications avec lease, appelle un fournisseur injecté, marque les succès SENT et planifie les échecs en RETRY/DEAD via le repository PostgreSQL existant.
- Ajout d'un adaptateur HTTP générique configurable uniquement par `NOTIFICATION_DELIVERY_URL` (HTTPS obligatoire), avec clé d'idempotence basée sur l'identifiant outbox, timeout et payload sans contenu du message privé.
- Activation facultative au démarrage : nécessite PostgreSQL et URL de passerelle explicitement configurée ; sans configuration, aucun envoi n'est revendiqué. Arrêt des workers sur SIGTERM/SIGINT.
- Limite : ce n'est pas encore un connecteur FCM/APNs/Web Push natif. La passerelle doit être fournie et testée séparément. Sémantique at-least-once : un doublon reste possible après acceptation distante suivie d'un crash avant marquage SENT ; la passerelle doit respecter `Idempotency-Key`.

## Limites opérationnelles actuelles après 3.31.0
- Le worker de livraison peut fonctionner avec une passerelle HTTPS conforme au contrat, mais aucun compte ni endpoint FCM/APNs/Web Push n'est configuré.
- La livraison est au moins une fois ; l'idempotence distante dépend du respect de l'en-tête `Idempotency-Key` par la passerelle.
- Le mode mémoire ne distribue pas de notifications ; le worker de livraison n'est activable qu'avec PostgreSQL.
- Les quatre tests PostgreSQL live restent ignorés faute de `TROC_TEST_DATABASE_URL`.

## TROC 3.33.0 — accusés de lecture de la messagerie

- Migration `016_exchange_message_reads.sql` : accusés de lecture par participant, uniques par message et utilisateur, avec clés étrangères composites garantissant que le message et le lecteur appartiennent au même échange.
- Adaptateurs mémoire et PostgreSQL : `markExchangeMessagesRead` (lot limité à 100 identifiants, uniquement les messages entrants) et `listExchangeMessageReads`.
- Routes authentifiées : `POST /api/v1/exchanges/:id/messages/read` avec `{ "messageIds": ["..."] }` et `GET /api/v1/exchanges/:id/messages/:messageId/reads`.
- Seul l'expéditeur peut consulter les accusés de lecture de son message ; seuls les participants peuvent marquer comme lus les messages entrants. L'opération est idempotente.
- Interface web : marque comme lus les messages entrants chargés dans la conversation.
- Tests : 154 réussis, 0 échec, 4 tests PostgreSQL live ignorés faute de base dédiée ; contrôle syntaxique réussi.
- Non vérifié : migration appliquée sur PostgreSQL réel, navigateur réel, déploiement, et comportement multi-appareils en production.

## État du jalon 3.33.0
La messagerie web dispose d'un flux Server-Sent Events privé par échange. L'API authentifie l'utilisateur et le dépôt vérifie son appartenance à l'échange avant d'ouvrir le flux. En PostgreSQL, une connexion dédiée écoute `troc_exchange_messages` ; l'envoi d'un message publie une notification `pg_notify` dans la même transaction que l'enregistrement et l'outbox, ce qui garantit que l'événement n'est visible qu'après commit. Le flux ne transporte que l'identifiant d'échange, l'identifiant du message et l'expéditeur, jamais le texte privé. L'adaptateur mémoire fournit le même contrat pour le développement et les tests. Le navigateur actualise la conversation à réception d'un événement.

Limites : cette version utilise SSE et non WebSocket ; la connexion d'écoute PostgreSQL est dédiée par client connecté et doit être dimensionnée/monitorée avant une forte montée en charge. Les événements ne constituent pas une file durable : le client doit recharger l'historique paginé après reconnexion. Les tests sont automatisés avec adaptateur mémoire et mocks SQL ; aucune instance PostgreSQL réelle ni navigateur réel n'a été utilisée pour valider LISTEN/NOTIFY et EventSource en production.


## TROC 3.33.1 — correction du contrôle PostgreSQL

- Correction d'une incohérence réelle dans le test d'intégration PostgreSQL : le test annonçait vérifier 16 migrations mais attendait 15. Il attend désormais 16, correspondant aux fichiers `001` à `016` présents dans l'archive.
- Version du package et du endpoint `/health` portée à `3.33.1`.
- Cette correction ne constitue pas une validation PostgreSQL réelle : aucun serveur PostgreSQL ni client `psql`/Docker n'est disponible dans cet environnement. Le test live reste conditionné à `TROC_TEST_DATABASE_URL`.

## Mise à jour documentaire — procédure PostgreSQL
- Ajout de `docs/POSTGRESQL_VALIDATION_RUNBOOK.md` : procédure reproductible pour démarrer une instance PostgreSQL 16 isolée, exécuter les tests live existants, conserver les preuves et détruire le volume jetable.
- La procédure rappelle que `npm run test:postgres` applique les migrations et modifie la base ciblée ; elle impose une base nommée avec `test` et interdit toute base de production.
- Les tests live existants couvrent migrations, concurrence des claims, rollback de réservation et accès/persistance de messagerie. SSE réel, accusés de lecture réels et livraison fournisseur restent explicitement non validés.
- Aucun changement de code applicatif ni aucune validation PostgreSQL réelle n'est revendiqué par cette mise à jour documentaire.

## TROC 3.34.0 — renforcement des tests PostgreSQL live
- Nouveau scénario d'intégration live pour `LISTEN/NOTIFY`, outbox de messagerie sans corps privé et accusés de lecture persistants/idempotents avec contrôle des autorisations.
- Le test exige une vraie `TROC_TEST_DATABASE_URL` dont le nom contient `test` ; sans elle, le test est ignoré et ne constitue pas une preuve PostgreSQL.
- Reprise automatique SSE après coupure, navigateur réel, fournisseur push et validation production restent non réalisés.


### Validation locale TROC 3.34.0
- `npm test` : 161 tests, 156 réussis, 0 échec, 5 ignorés (tous les tests PostgreSQL live, faute de `TROC_TEST_DATABASE_URL`).
- `npm run check` : réussi.
- Manifeste : 96 fichiers, `MANIFEST_OK checked=96 missing=0 added=0 changed=0`.
- PostgreSQL réel : non exécuté ; aucun binaire Docker/Podman/PostgreSQL/psql/initdb n'est disponible dans l'environnement.


## TROC 3.35.0 — resynchronisation de la messagerie SSE
- Le client web conserve le flux `EventSource` au lieu de le fermer à chaque message.
- Resynchronisation du fil depuis l'API durable à l'ouverture/reconnexion SSE et à chaque événement ; les événements servent de signal, le contenu reste relu depuis l'API authentifiée.
- Actualisations concurrentes regroupées pour éviter les rafales de requêtes ; fermeture du fil nettoie le flux et invalide les actualisations en cours.
- Le navigateur `EventSource` assure ses tentatives de reconnexion automatiques ; l'actualisation à chaque `open` récupère les messages manqués pendant la coupure.
- Pas de garantie de livraison exactement une fois : la liste REST reste la source de vérité et le client remplace la liste affichée pour éviter les doublons visuels.
- Validation attendue : tests de contrat client, suite complète, contrôle syntaxique, manifeste et archive. Aucun navigateur réel ni serveur PostgreSQL réel n'est présumé testé.

### Validation locale TROC 3.35.0
- `npm test` : 162 tests, 157 réussis, 0 échec, 5 ignorés (intégrations PostgreSQL live sans `TROC_TEST_DATABASE_URL`).
- `npm run check` : réussi ; contrôles syntaxiques web/API réussis.
- Manifeste : 96 fichiers, aucun fichier manquant/ajouté/modifié après génération.
- Non validés : navigateur réel, réseau interrompu/reconnecté en conditions réelles, PostgreSQL réel, fournisseur push, déploiement.


## TROC 3.36.0 — limitation des tentatives de connexion
- Ajout d'un limiteur de tentatives de connexion en mémoire, par e-mail normalisé et adresse réseau, seuil par défaut 8 échecs / 15 minutes.
- L'API renvoie HTTP 429 et `Retry-After` lorsque le seuil est atteint ; les compteurs sont réinitialisés après une connexion réussie.
- Les erreurs d'identifiants restent génériques pour les comptes inconnus et les mots de passe incorrects.
- Limite explicite : stockage en mémoire par processus, donc pas partagé entre plusieurs instances et réinitialisé au redémarrage. Avant déploiement multi-instance, remplacer par un limiteur distribué atomique.
- Sessions : expiration de 7 jours, jeton opaque, seul son digest est stocké, révocation côté serveur. Récupération de compte, vérification de contact, CSRF et audits externes restent à faire.


## TROC 3.37.0 — révocation des sessions multi-appareils
- L'adaptateur PostgreSQL refuse maintenant explicitement toute session liée à un compte dont le statut n'est pas `ACTIVE`, en plus des contrôles de révocation et d'expiration.
- L'adaptateur mémoire applique la même règle de statut de compte. La migration 010 déclenchait déjà la révocation des sessions lors d'une suspension/fermeture ; le contrôle à la lecture ajoute une seconde barrière.
- Ajout de `POST /api/v1/auth/logout-all` : exige une session valide, révoque toutes les sessions actives du compte et efface le cookie courant.
- Adaptateurs mémoire et PostgreSQL alignés ; tests d'intégration HTTP couvrant deux sessions distinctes et la révocation des deux jetons. Contrats statiques PostgreSQL vérifiant les prédicats d'état, d'expiration et de révocation.
- Limites : aucune interface utilisateur « déconnecter tous les appareils » n'est encore ajoutée ; pas de journal des appareils ni d'écran de gestion des sessions. Le cookie reste `HttpOnly; Secure; SameSite=Lax`; la stratégie CSRF complète doit être finalisée avant production.


## TROC 3.38.0 — protection CSRF par contrôle d'origine
- Pour les requêtes mutantes (`POST`, `PUT`, `PATCH`, `DELETE`) authentifiées par le cookie `troc_session`, l'API exige un en-tête `Origin` HTTP(S) dont l'hôte correspond à l'hôte de la requête. Si `Sec-Fetch-Site` est présent, sa valeur doit être `same-origin`.
- Les requêtes cookie sans Origin, avec origine différente, ou avec métadonnée Fetch intersite / same-site sont refusées en 403 (`CSRF_ORIGIN_REJECTED`).
- Les appels authentifiés par `Authorization: Bearer` ne dépendent pas des en-têtes Origin du navigateur, ce qui préserve le modèle d'authentification mobile/API.
- Les tests HTTP couvrent origine intersite, origine absente, métadonnée `same-site` et appel Bearer.
- Limite : le contrôle s'appuie sur l'hôte HTTP reçu ; le déploiement derrière proxy doit préserver un routage/Host fiable. Une politique d'origine publique explicitement configurée, test navigateur réel et audit de déploiement restent recommandés. Ce contrôle ne remplace pas `SameSite`, les contrôles d'accès, ni une défense CSRF par jeton si l'architecture évolue.


## Authentification — jalon 3.40.0
- Ajout de `POST /api/v1/auth/change-password`, avec vérification du mot de passe actuel et application de la politique de robustesse existante.
- Le changement de mot de passe et la révocation de toutes les sessions sont atomiques dans l'adaptateur PostgreSQL (transaction) ; l'adaptateur mémoire applique le même effet fonctionnel.
- La réponse ne divulgue pas le hash et efface le cookie web ; toutes les sessions antérieures sont invalidées, l'utilisateur doit se reconnecter.
- La récupération par e-mail n'est pas encore implémentée : aucun fournisseur d'e-mail, jeton de récupération ou vérification de boîte n'est configuré. Ne pas exposer de flux de récupération non sécurisé.


## TROC 3.41.0 — changement de mot de passe concurrent sûr
- Le changement de mot de passe utilise désormais une comparaison atomique avec le hash précédemment vérifié (`compare-and-swap`). Si deux demandes concurrentes partent du même ancien mot de passe, une seule peut réussir ; l'autre reçoit `PASSWORD_CHANGE_CONFLICT`.
- La révocation des sessions reste dans la même transaction PostgreSQL que la mise à jour du mot de passe.
- Cette correction ne constitue pas une récupération de compte par e-mail : aucun fournisseur d'e-mail ni vérification d'adresse n'est encore raccordé.


## TROC 3.42.0 — limitation des tentatives de changement de mot de passe
- Ajout d'un limiteur distinct pour les vérifications du mot de passe actuel lors de `POST /api/v1/auth/change-password` : 5 échecs par compte et source réseau sur 15 minutes par défaut.
- La sixième demande dans la fenêtre reçoit HTTP 429 avec `Retry-After` et `TOO_MANY_PASSWORD_CHANGE_ATTEMPTS` ; le contrôle ne consomme pas le hash ni ne modifie les sessions en cas de refus.
- Un succès réinitialise le compteur correspondant. Les échecs de vérification et les conflits concurrents alimentent le compteur.
- Défense locale en mémoire par processus uniquement ; elle doit être remplacée par un limiteur partagé atomique avant un déploiement multi-instance. Le nombre d'essais et la fenêtre sont des paramètres techniques initiaux à revoir selon le risque et l'expérience utilisateur.
- La récupération par e-mail demeure non implémentée tant que la vérification d'adresse et le fournisseur d'envoi ne sont pas disponibles.

## TROC 3.43.0 — limitation globale du changement de mot de passe
- Le changement de mot de passe applique désormais deux limites complémentaires : 5 échecs par compte + source réseau sur 15 minutes, et 10 échecs par compte toutes sources confondues sur 15 minutes.
- La limite globale réduit le contournement simple par rotation d'adresses IP. Les compteurs sont incrémentés sur mot de passe actuel incorrect et conflit concurrent, puis réinitialisés après succès.
- Les deux limiteurs restent en mémoire par processus ; ils ne sont ni distribués ni persistants. La confiance accordée à l'adresse réseau derrière un proxy doit être configurée avant production.
- La récupération par e-mail reste volontairement non implémentée tant qu'une vérification d'adresse et un fournisseur d'envoi réel ne sont pas disponibles.
### Validation locale TROC 3.43.0
- `npm test` : 183 tests, 178 réussis, 0 échec, 5 ignorés (tests PostgreSQL live sans `TROC_TEST_DATABASE_URL`).
- `npm run check` : réussi ; `node --check web/app.js` : réussi.
- Manifeste : 98 fichiers, `MANIFEST_OK checked=98 missing=0 added=0 changed=0`.
- Archive ZIP : intégrité vérifiée.
- Non validés : PostgreSQL réel, navigateur réel, déploiement, test multi-instance, audit indépendant.


## TROC 3.44.0 — couverture PostgreSQL du changement de mot de passe
- Ajout d'un scénario d'intégration live du dépôt PostgreSQL d'authentification : comparaison atomique du hash attendu, absence d'effet sur les sessions en cas de conflit, changement du hash et révocation de session dans une même transaction.
- Le scénario utilise une vraie base uniquement si `TROC_TEST_DATABASE_URL` est fournie ; sinon il est ignoré.
- Aucun fournisseur e-mail, récupération de compte, client mobile Flutter complet, déploiement ou audit indépendant n'est déclaré terminé.


## TROC 3.45.0 — intégration PostgreSQL du cycle compte/session
- Ajout d’un scénario live sur le dépôt PostgreSQL d’authentification : création de compte, détection d’e-mail en doublon, recherche du compte, création de session, lecture d’une session active, révocation et vérification de son inactivité.
- Le test crée un utilisateur isolé avec une adresse `example.invalid` et nettoie le compte via la suppression de sa fixture.
- Le scénario reste conditionnel à `TROC_TEST_DATABASE_URL` ; il n’est pas réputé exécuté tant que cette variable ne cible pas une base jetable dédiée.
- Résultats TROC 3.45.0 : `npm test` = **185 tests, 178 réussis, 0 échec, 7 ignorés** (les sept scénarios PostgreSQL live, sans `TROC_TEST_DATABASE_URL`). `npm run check` réussi.
- Manifeste : **98 fichiers**, `MANIFEST_OK checked=98 missing=0 added=0 changed=0`.
- Aucun moteur PostgreSQL réel n’a été exécuté ici ; le nouveau scénario reste à lancer via `npm run test:postgres` sur une base jetable `*_test`.


## TROC 3.46.0 — intégration PostgreSQL des annonces
- Ajout d’un scénario PostgreSQL live utilisant `createPostgresListingRepository` : création d’annonce, lecture publique, liste des annonces publiées par propriétaire, refus d’une modification par un autre compte, modification par le propriétaire, archivage et invisibilité publique après archivage.
- Le scénario utilise deux comptes fixtures et une annonce temporaire ; les fixtures sont nettoyées par le teardown du test.
- Le test est conditionnel à `TROC_TEST_DATABASE_URL` et reste ignoré sans base jetable dont le nom contient `test`.
- Résultats TROC 3.46.0 : `npm test` = **186 tests, 178 réussis, 0 échec, 8 ignorés** (les huit tests PostgreSQL live, faute de `TROC_TEST_DATABASE_URL`). `npm run check` réussi.
- Le nombre de migrations reste 16 ; aucune migration de schéma n'a été ajoutée. Manifeste à 98 fichiers.
- PostgreSQL réel, navigateur réel, déploiement, tests multi-instance et audit indépendant non validés.


## Mise à jour 3.47.0 — réservation circulaire PostgreSQL à trois participants
- Ajout d’un scénario d’intégration PostgreSQL live couvrant une proposition circulaire à trois participants, trois annonces appartenant chacune à un participant, puis réservation atomique via `reserve_exchange_listings`.
- Le scénario vérifie que les trois lignes de réservation existent, que les trois annonces passent à `RESERVED` et qu’un seul événement d’audit indique `count=3`.
- Le test est conditionné à `TROC_TEST_DATABASE_URL` et reste ignoré sans base jetable dont le nom contient `test`. Il n’a donc pas été exécuté sur un moteur PostgreSQL réel dans cet environnement.
- Aucun schéma ni numéro de migration modifié : les migrations restent 001–016.


## Mise à jour 3.48.0 — échanges circulaires à quatre et concurrence des annonces
- Ajout d'un scénario PostgreSQL live utilisant le véritable dépôt `createPostgresExchangeWorkflow` : création d'un échange circulaire à quatre participants, consentements individuels des trois autres membres, puis vérification de la réservation des quatre annonces après consentement unanime.
- Ajout d'un scénario de concurrence : deux créations d'échange simultanées tentent de revendiquer la même annonce. Le test exige exactement un succès, un refus, une seule revendication active et aucune réservation parasite des annonces non partagées.
- Ces deux scénarios sont conditionnés à `TROC_TEST_DATABASE_URL`. Sans base jetable, ils sont ignorés et ne constituent pas une preuve de fonctionnement PostgreSQL réel.
- Aucune migration ajoutée : schéma toujours sur 16 migrations.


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
- Une confirmation de réalisation déjà enregistrée ne peut plus produire un nouvel événement `COMPLETION_CONFIRMED` dans le dépôt mémoire ou PostgreSQL.
- Le dépôt PostgreSQL vérifie d’abord l’appartenance du participant, puis n’écrit l’horodatage que si aucune confirmation n’existe. La ligne de l’échange reste verrouillée pendant la transaction, ce qui sérialise les confirmations concurrentes.
- Le dépôt mémoire applique la même règle et retourne `alreadyConfirmed: true` lors d’une répétition.
- Deux tests mémoire supplémentaires couvrent la répétition sans duplication d’événement et le refus d’un non-participant.
- Validation locale : `npm test` **195 tests, 183 réussis, 0 échec, 12 ignorés** ; `npm run check` réussi ; `node --check web/app.js` réussi. Manifeste : 99 fichiers, `MANIFEST_OK checked=99 missing=0 added=0 changed=0`.
- Les 12 tests PostgreSQL live restent ignorés sans `TROC_TEST_DATABASE_URL`. Le comportement du dépôt PostgreSQL n’a donc pas encore été exécuté sur un serveur réel. Aucun changement de migration (16 migrations).


## TROC 3.52.0 — ouverture sécurisée d’un litige
- Ajout de `POST /api/v1/exchanges/:id/dispute`. Seul un participant peut ouvrir un litige, uniquement depuis `ACCEPTED` ou `IN_PROGRESS`.
- Un motif est obligatoire, nettoyé des espaces périphériques et limité à 20–2 000 caractères. Le dépôt mémoire et PostgreSQL appliquent la même règle.
- PostgreSQL verrouille la ligne de l’échange (`FOR UPDATE`), passe l’état à `DISPUTED` et écrit l’événement avec le motif dans `exchange_events` au sein d’une transaction. Les annonces restent revendiquées/réservées : aucun transfert ou clôture ne doit avoir lieu pendant le litige.
- Tests mémoire : ouverture par un participant, refus d’un intrus, motif trop court, refus d’un second litige. Les tests ciblés du workflow ont réussi.
- Limite explicite : cette livraison permet de signaler et figer un litige, mais ne fournit PAS encore d’interface de médiation, de décision administrative, de collecte sécurisée de pièces jointes, de délais de réponse ou de notifications. La seule issue automatisée existante demeure l’annulation par un participant ; une politique de résolution impartiale doit être conçue avant lancement.
- Aucun changement de schéma SQL : réutilisation du journal `exchange_events`. PostgreSQL réel et navigateur réel non validés.


## TROC 3.53.0 — file administrative des litiges
- Nouvelle route `GET /api/v1/admin/exchange-disputes`, réservée aux comptes `ADMIN`.
- Retourne les litiges encore à l'état `DISPUTED`, avec identifiant d'échange, participants, auteur, motif et date d'ouverture ; aucune donnée de profil ou de contact n'est incluse.
- Pagination bornée à 100 éléments par page.
- Adaptateur mémoire et adaptateur PostgreSQL alignés ; le dépôt PostgreSQL lit le dernier événement `EXCHANGE_DISPUTED` de chaque échange encore litigieux.
- Cette version fournit une file de consultation, pas encore la décision administrative, la collecte de preuves ni la médiation.

## Release 3.54.0 — administrative dispute resolution
- Added ADMIN-only `POST /api/v1/admin/exchange-disputes/:id/resolution`.
- Decisions: `RESUME` restores the state captured when the dispute opened (`ACCEPTED` or `IN_PROGRESS`); `CANCEL` releases reserved listings and reservations.
- A reason (10–1000 characters) is required; every decision is appended as `EXCHANGE_DISPUTE_RESOLVED`.
- PostgreSQL operation uses one transaction and locks the exchange row. The original dispute event now records `previousState` for safe resumption.
- Memory-adapter and HTTP tests cover authorization, resume, cancellation, listing release, required reason, and duplicate resolution (3 focused tests). Full suite: 203 total, 191 passed, 12 skipped, 0 failed. Syntax check passed; manifest verifies 102 files. The 12 skipped tests require a live PostgreSQL test database.


## TROC 3.55.0 — verrouillage des litiges et rôle ADMIN fiable
- Un échange à l'état `DISPUTED` ne peut plus être annulé par un participant via la route ordinaire d'annulation. La seule issue reste la décision administrative `RESUME` ou `CANCEL`, qui est journalisée.
- Alignement du domaine, du dépôt mémoire et du dépôt PostgreSQL : `DISPUTED` n'a plus de transition participant.
- Correction d'un défaut d'authentification PostgreSQL : les lectures de compte et de session récupèrent désormais la colonne `role`. Sans cela, un administrateur persisté pouvait être interprété comme `MEMBER` lors de l'authentification.
- La création publique de compte continue d'ignorer tout rôle fourni par le client ; les nouveaux comptes mémoire sont explicitement `MEMBER`. Aucun endpoint public de promotion ADMIN n'est ajouté.
- Suite complète : 206 tests, 194 réussis, 0 échec, 12 ignorés (tests PostgreSQL live sans base de test). `npm run check` réussi. Aucun test PostgreSQL réel exécuté.

## État du jalon 3.56.0 — initialisation administrative sécurisée
- Ajout de `database/migrations/017_admin_role_audit.sql` : journal durable des opérations de rôle administratif, avec cible, acteur éventuel, action, source et date.
- Ajout de `scripts/bootstrap-first-admin.js` et `src/security/admin-bootstrap.js`. La procédure exige une confirmation explicite, un compte existant et actif, un verrou consultatif transactionnel et l'absence de tout ADMIN existant. Le changement de rôle et l'écriture d'audit sont atomiques.
- Aucune route HTTP publique ne crée ni ne modifie les rôles. L'inscription publique continue de créer uniquement des membres. La procédure est volontairement limitée au tout premier ADMIN ; les promotions/révocations ultérieures restent une opération DBA contrôlée, sans endpoint d'auto-promotion.
- Commande d'exploitation, après migrations et création du compte membre : `TROC_BOOTSTRAP_ADMIN_EMAIL=... TROC_BOOTSTRAP_CONFIRM=I_UNDERSTAND_THIS_CREATES_THE_FIRST_TROC_ADMIN npm run bootstrap:first-admin` avec `DATABASE_URL` et éventuellement `PGSSL=true` définis dans l'environnement. Ne jamais inscrire les secrets dans le dépôt.
- Tests : couverture de la transaction, de la confirmation, du verrouillage logique, du refus d'un second ADMIN, du compte absent et du compte inactif.
- Limites : l'exécution du script sur une vraie base PostgreSQL n'a pas été réalisée ici. Le journal couvre l'initialisation initiale ; il faudra définir une procédure contrôlée de rotation/révocation des administrateurs avant exploitation réelle.

## TROC 3.57.0 — suspension et réactivation administratives des membres
- Ajout de `PATCH /api/v1/admin/users/:id/status`, réservé aux comptes ADMIN, avec actions `SUSPEND` et `REACTIVATE` et motif obligatoire de 10 à 1 000 caractères.
- Un administrateur ne peut ni modifier son propre statut ni suspendre/réactiver un autre compte ADMIN par cette route. La gestion des privilèges reste hors de cette API.
- Le dépôt PostgreSQL effectue le changement sous transaction et verrou consultatif, verrouille le compte cible, vérifie l'état attendu et écrit un événement dans `admin_account_events`. La migration 018 crée le journal durable.
- Le déclencheur existant de la migration 010 révoque les sessions lorsqu'un compte quitte ACTIVE. L'adaptateur mémoire reproduit cette invalidation.
- Tests ciblés : autorisation ADMIN, suspension/réactivation, invalidation de session, refus d'auto-action et de cible ADMIN, motif obligatoire. Contrat statique du schéma et du dépôt PostgreSQL ajouté.
- Validation complète : 214 tests, 202 réussis, 0 échec, 12 ignorés (tests nécessitant PostgreSQL réel). `npm run check` réussi. Manifeste : 108 fichiers, `MANIFEST_OK checked=108 missing=0 added=0 changed=0`.
- Limite : le code PostgreSQL et la migration 018 ne sont pas encore exécutés sur un vrai serveur. La suspension n'efface aucune donnée et la réactivation ne restaure pas les sessions révoquées ; l'utilisateur doit se reconnecter.


## TROC 3.58.0 — annonces invisibles et échanges bloqués pour les comptes suspendus
- Les annonces publiées par un compte suspendu ne sont plus retournées dans la recherche publique, le détail public, la liste publique des annonces d'un membre ou la livraison des photos publiques.
- Les nouveaux dépôts d'annonces sont refusés pour un compte suspendu. Les modifications et changements d'état d'annonces sont également bloqués côté adaptateur mémoire et PostgreSQL.
- La création d'un nouvel échange vérifie que tous les participants sont actifs. Le dépôt PostgreSQL verrouille en partage les lignes des comptes offrants (`FOR SHARE`) avant le verrouillage stable des annonces, afin de sérialiser cette vérification avec une suspension concurrente.
- Les annonces ne sont pas supprimées ni archivées automatiquement : leur état et leur historique sont conservés. La visibilité publique dépend de l'état du compte propriétaire.
- Tests ciblés ajoutés pour la disparition des annonces d'un compte suspendu et le refus d'un nouvel échange impliquant ce compte.
- Limite : un échange déjà engagé avant la suspension n'est pas automatiquement annulé ; il conserve son workflow existant et doit être traité selon les règles de modération/litige.
- La validation PostgreSQL réelle reste à effectuer sur une base dédiée.


## TROC 3.59.0 — gel des échanges existants en cas de suspension
- Une suspension ne détruit pas et n'annule pas automatiquement les échanges déjà engagés. En revanche, tant qu'un seul participant est suspendu, les opérations des participants sur l'échange sont gelées : consentement, révision, démarrage, confirmation de réalisation et annulation.
- Les annonces déjà réservées restent réservées pendant ce gel : aucune libération automatique qui pourrait permettre à un tiers de prendre les biens engagés. Après réactivation du compte, le workflow peut reprendre normalement.
- Le dépôt mémoire vérifie l'état actif de tous les participants avant les opérations concernées. Le dépôt PostgreSQL effectue la même vérification avec `FOR SHARE OF u` sur les lignes des comptes, dans la transaction de l'échange, afin de sérialiser les actions avec la suspension administrative.
- L'ouverture d'un litige reste possible pour un participant actif afin de signaler un problème lié à l'échange ; le compte suspendu ne peut plus s'authentifier car ses sessions sont révoquées. La décision administrative de résolution demeure distincte.
- Tests ajoutés : gel d'une proposition, gel d'un échange `IN_PROGRESS` sans libération des annonces, reprise après réactivation et contrat du dépôt PostgreSQL.
- Suite complète : **222 tests, 210 réussis, 0 échec, 12 ignorés**. `npm run check` à confirmer après finalisation du paquet. Aucun test PostgreSQL live exécuté.
- Aucun changement de schéma : pas de migration supplémentaire.

## TROC 3.60.0 — suspension et messagerie privée
- Un membre suspendu ne peut plus envoyer de message dans un échange ; le dépôt mémoire vérifie le statut du compte et le dépôt PostgreSQL verrouille la ligne `users` avec `FOR SHARE` avant l'insertion.
- Une nouvelle souscription au flux de messages est refusée pour un compte suspendu. Le flux SSE déjà ouvert contrôle périodiquement le statut du compte et se ferme avec un événement `access-revoked` après suspension.
- Les participants actifs conservent l'accès à l'historique des messages et peuvent continuer à envoyer des messages ; aucune donnée historique n'est supprimée.
- Tests ajoutés pour la suspension mémoire, la conservation de l'historique, l'envoi par un autre participant et le refus PostgreSQL avant insertion.
- Validation locale : 224 tests, 212 réussis, 0 échec, 12 ignorés. Les 12 tests PostgreSQL live restent conditionnés à `TROC_TEST_DATABASE_URL`.
- `npm run check` réussi. PostgreSQL réel, navigateur réel et déploiement non validés.

## TROC 3.61.0 — notifications différées pour comptes suspendus
- La revendication des notifications outbox PostgreSQL joint désormais `users` et ne sélectionne que les destinataires `ACTIVE`. Les notifications des comptes suspendus restent dans l'outbox et ne sont ni supprimées ni livrées.
- Le worker vérifie à nouveau l'état du destinataire juste avant l'appel au fournisseur. Si le compte est suspendu après la revendication, la notification est différée de 15 minutes, le bail est libéré et le compteur de tentatives est compensé afin de ne pas épuiser les retries pendant une suspension.
- Ajout des méthodes PostgreSQL `isNotificationRecipientActive` et `deferNotificationOutbox`. Le traitement conserve l'idempotence fournisseur existante et n'ajoute aucun contenu privé au payload.
- Tests : destinataire suspendu non livré et différé ; contrat SQL vérifie la jointure `account_status='ACTIVE'`, la vérification d'état et la remise en attente.
- Suite complète : **227 tests, 215 réussis, 0 échec, 12 ignorés**. `npm run check` réussi. Les 12 tests PostgreSQL live restent ignorés sans `TROC_TEST_DATABASE_URL`.
- Limite : une suspension peut survenir dans le très court intervalle entre le contrôle final du worker et l'envoi au fournisseur externe. L'outbox évite les livraisons lorsque la suspension est déjà visible au moment de la revendication ou du contrôle final, mais ne peut pas annuler un push déjà transmis au fournisseur.


## TROC 3.62.0 — préférences de notifications
- API authentifiée `GET/PUT /api/v1/notifications/preferences`. Chaque membre contrôle les notifications de messages, mises à jour d'échanges, communauté et marketing ; le canal sécurité reste obligatoire et n'est pas modifiable.
- Valeurs par défaut : messages et mises à jour d'échanges activés ; communauté et marketing désactivés.
- Migration 019 : table `notification_preferences` et état terminal `SUPPRESSED` dans l'outbox. Les notifications désactivées sont marquées comme supprimées de la livraison, sans consommer de tentatives et sans être réémises après une réactivation ultérieure de la préférence.
- Le worker PostgreSQL évalue les préférences au dernier moment avant livraison. Les événements `SECURITY_*` restent autorisés. Les événements inconnus restent autorisés par défaut afin d'éviter de supprimer silencieusement une catégorie future.
- Limite : les catégories communauté/marketing sont préparées mais leurs producteurs métier ne sont pas encore développés ; l'API et le worker sont prêts à les traiter.
- PostgreSQL live non exécuté ; migration 019 et SQL à valider sur serveur dédié.


## TROC 3.63.0 — centre de notifications personnel
- Migration 020 : table `notification_inbox`, liée un-à-un à `notification_outbox`, copie automatique à l'insertion dans l'outbox et index par destinataire/date + non-lus.
- API authentifiée : `GET /api/v1/notifications` (pagination limitée, filtre non-lus, compteur), `PATCH /api/v1/notifications/:id/read`, `POST /api/v1/notifications/read-all`.
- Les opérations de lecture/marquage sont systématiquement limitées à `actor.id`; un membre ne peut pas lire ou marquer la notification d'un autre.
- Adaptateur mémoire et adaptateur PostgreSQL ajoutés. L'historique in-app est conservé indépendamment du statut de livraison push.
- Migration 020 et SQL PostgreSQL vérifiés par contrats seulement ; PostgreSQL live non exécuté. L'interface web du centre n'est pas encore développée.


## TROC 3.64.0 — interface web du centre de notifications

- Ajout d’un accès Notifications visible après authentification, avec compteur des notifications non lues.
- Ajout d’une fenêtre dédiée : liste chronologique, filtre non lues, lecture individuelle, lecture globale et pagination par lots de 20.
- Les textes sont rendus avec `textContent` et limités à 240 caractères ; aucune donnée de notification n’est injectée comme HTML.
- L’interface utilise les routes existantes `/api/v1/notifications`, `/read`, `/read-all`.
- Déconnexion : fermeture du centre et remise à zéro du compteur côté interface.
- Cette livraison concerne le client web ; elle ne constitue pas encore l’interface Flutter mobile.
- Validation navigateur réel non effectuée ; tests automatisés et contrôles statiques uniquement.

Release 3.64.0 validation: 242 tests total; 230 passed, 0 failed, 12 skipped (live PostgreSQL). Static checks and 115-entry release manifest passed. Web notification center implemented; browser E2E not performed.


## TROC 3.65.0 — ouverture contextuelle depuis une notification
- Les cartes d'échange du client web portent désormais un identifiant de ciblage local (`data-exchange-id`).
- Pour une notification dont le payload contient `exchangeId`, l'action « Ouvrir cet échange » marque la notification comme lue si nécessaire, ferme le centre de notifications, ouvre « Mes échanges », cible l'échange correspondant et tente d'ouvrir sa messagerie privée.
- Les notifications sans `exchangeId` conservent leur action de lecture habituelle. L'identifiant est comparé comme donnée et n'est jamais injecté dans du HTML.
- Un message visible est présenté si l'échange n'est plus dans la liste du membre.
- Validation : `npm run check` réussi ; `npm test` : 243 tests, 231 réussis, 0 échec, 12 ignorés (tests PostgreSQL live sans base configurée).
- Aucun test navigateur réel, PostgreSQL réel, build Flutter, ni déploiement n'a été effectué.

Prochaine étape : démarrer le socle Flutter Android/iOS en réutilisant les contrats API existants, puis établir une stratégie de tests sur PostgreSQL réel et navigateur.

## TROC 3.66.0 — fondation Flutter et authentification native
- Nouveau projet Flutter dans `mobile/` : écran de connexion, client API, stockage sécurisé du jeton et premier écran « Mes échanges ».
- Ajout de `POST /api/v1/auth/token` pour les clients natifs. Le endpoint retourne un Bearer token uniquement sur cette route dédiée ; le login web conserve son cookie HttpOnly.
- Test HTTP ajouté : le jeton natif authentifie ensuite une route protégée.
- Limites : Flutter/Dart absents de l'environnement, aucun `pub get`, analyse Dart, test Flutter ou build Android/iOS exécuté. L'interface mobile reste une fondation, non une app complète.
- Voir `MOBILE_FOUNDATION_3_66.md`.


## TROC 3.67.0 — consultation des annonces sur mobile
- Le client Flutter ajoute un onglet « Annonces » avec filtres ville et catégorie, recherche via `GET /api/v1/listings`, rafraîchissement par geste et cartes descriptives. L'onglet « Mes échanges » reste disponible.
- Le client API encode les paramètres de recherche avec `Uri(queryParameters: ...)`. Les résultats affichés sont ceux fournis par l'API ; aucune image de photo n'est encore intégrée à cette vue.
- Ajout d'un test Flutter de fumée pour l'écran de connexion. Il n'a pas pu être exécuté ici, faute de SDK Flutter/Dart.
- Aucun build Android/iOS ni test sur appareil réel n'est revendiqué. Le backend PostgreSQL réel et les tests navigateur restent non validés.


## TROC 3.68.0 — publication et gestion initiale des annonces sur mobile
- Le client Flutter ouvre le détail d'une annonce depuis la recherche et depuis « Mes annonces ».
- Ajout de l'onglet « Mes annonces » alimenté par `GET /api/v1/my/listings`.
- Formulaire de publication mobile connecté à `POST /api/v1/listings`, avec validation des champs selon les règles serveur (bien/service, titre, description, catégorie, ville, valeur indicative facultative).
- Après publication, les listes personnelles et publiques sont rechargées. Aucun flux photo mobile n'est encore intégré.
- Flutter/Dart n'étant pas disponibles dans l'environnement, analyse Dart, tests Flutter et builds natifs non exécutés.


## TROC 3.69.0 — gestion des annonces depuis le mobile
- Ajout de `PUT /api/v1/listings/:id` dans le client Flutter pour modifier les champs d'une annonce appartenant au membre connecté.
- Ajout de `PATCH /api/v1/listings/:id/status` dans le client Flutter ; l'interface permet d'archiver une annonce après confirmation explicite.
- Dans « Mes annonces », chaque carte présente désormais son statut et un menu d'actions Modifier / Archiver. Les erreurs métier du serveur (annonce verrouillée, propriété, compte) sont affichées sans contourner les contrôles backend.
- Les listes personnelle et publique sont rechargées après modification/archivage.
- Les photos mobiles ne sont pas encore intégrées : le backend dispose d'un stockage privé et de routes de photos, mais la sélection, le transfert binaire, l'affichage et la suppression depuis Flutter restent à faire.
- Flutter/Dart indisponibles : aucune analyse Dart, test Flutter ou compilation Android/iOS exécuté.


## TROC 3.70.0 — gestion des photos depuis le mobile

- Ajout de `image_picker` au client Flutter. Depuis le menu de chaque annonce personnelle, le membre peut choisir une photo de la galerie, la transférer à l’API en binaire (`image/jpeg`, `image/png`, `image/webp`) et supprimer une photo qu’il vient d’ajouter pendant la session de gestion.
- Le client limite localement le fichier à 8 Mo et rappelle que les photos restent en attente de modération. Le serveur conserve les contrôles d’authentification, de propriété, de signature réelle du fichier, de quota et de stockage privé existants.
- L’interface ne prétend pas afficher la bibliothèque complète des photos existantes : aucun endpoint de lecture des photos privées du propriétaire n’existe encore. La liste affichée dans ce dialogue concerne uniquement les photos envoyées pendant la session courante.
- Dépendance `image_picker` déclarée ; les dossiers de plateformes Flutter Android/iOS ne sont pas encore générés dans ce dépôt. Les permissions natives et les builds restent à configurer/valider avec Flutter.
- Tests Node.js de contrat vérifient la présence du client API, des contrôles et de l’interface ; ils ne remplacent pas les tests Flutter sur appareils.

## TROC 3.71.0 — galerie persistante des photos d'annonces
- Le propriétaire peut désormais récupérer la liste complète des métadonnées de ses photos via `GET /api/v1/listings/:id/photos`. La réponse inclut position, type, taille, date et statut de modération, ainsi que le motif de rejet éventuel ; elle ne révèle jamais la clé de stockage privée.
- Le propriétaire peut réordonner toute sa galerie via `PUT /api/v1/listings/:id/photos/order`. Le serveur vérifie que la liste contient exactement les photos de cette annonce, sans doublon ni omission. PostgreSQL verrouille l'annonce et les lignes photo dans une transaction ; les positions sont temporairement décalées pour respecter l'index unique.
- L'interface Flutter « Galerie de mon annonce » charge les photos déjà présentes, indique le statut (en attente/approuvée/refusée), le motif éventuel, permet de monter/descendre chaque photo, d'en ajouter et de supprimer individuellement.
- Le endpoint de lecture est limité au propriétaire authentifié. Les métadonnées ne comprennent pas les clés de stockage. La livraison de fichiers image privés en aperçu n'est pas encore ajoutée ; cette galerie présente donc les métadonnées et l'ordre, pas les miniatures.
- Validation Node : voir le registre 3.71.0. Flutter/Dart, PostgreSQL live, navigateur réel et builds natifs restent à valider dans leurs environnements respectifs.


## TROC 3.72.0 — aperçus privés de la galerie mobile
- Ajout de `GET /api/v1/listings/:listingId/photos/:photoId/content`, protégé par authentification Bearer/cookie et vérification stricte de propriété dans le dépôt. Les images sont servies avec `private, no-store` et `nosniff`; aucun lien public ni clé de stockage n'est exposé.
- Le dépôt mémoire et PostgreSQL fournissent uniquement les métadonnées internes nécessaires après vérification du propriétaire.
- Le client Flutter télécharge les octets avec son jeton conservé dans le stockage sécurisé et affiche les aperçus via `Image.memory` dans la galerie, y compris les photos en attente ou refusées, accessibles seulement à leur propriétaire.
- Les tests Node ajoutent la vérification du contrôle de propriété et un contrat client/route/aperçu. Ils ne remplacent pas les tests Flutter, PostgreSQL live ou appareils réels.

## TROC 3.73.0 — première proposition d'échange direct depuis mobile
- Le détail d'une annonce publique propose maintenant « Proposer un échange » lorsque l'annonce appartient à un autre membre et est publiée.
- Le membre choisit une de ses propres annonces publiées. Le client construit une proposition DIRECT avec les deux identifiants de participants et une affectation de chaque annonce à son propriétaire, puis utilise `POST /api/v1/exchanges` existant. Les contrôles de disponibilité, propriété, blocage, comptes actifs, réservation atomique et consentement restent côté serveur.
- Les conditions initiales rappellent que la rencontre et la remise physique sont organisées directement entre participants, sans livraison imposée par TROC. Le formulaire déconseille le partage d'adresse personnelle et recommande un lieu public et sûr. Le texte peut être modifié par l'initiateur.
- Après envoi, la proposition apparaît dans « Mes échanges » ; l'autre participant doit encore donner son consentement. Cette version n'implémente pas encore l'écran mobile complet de négociation/consentement ni les propositions circulaires à trois ou quatre participants.
- Les tests Node ajoutent des contrats statiques du client et des règles de rencontre ; ils ne remplacent pas les tests Flutter. Flutter/Dart, PostgreSQL live et essais appareils restent non validés.


## TROC 3.75.0 — consentement d'une proposition sur mobile
- L'écran « Mes échanges » affiche maintenant chaque proposition avec son état, les annonces concernées (titre et ville) et les conditions proposées, afin que le destinataire puisse examiner les éléments avant de consentir.
- Ajout de l'action explicite « Donner mon accord », qui appelle `POST /api/v1/exchanges/:id/consent` avec authentification Bearer. L'interface affiche si le consentement du membre est déjà enregistré et recharge l'état après l'action.
- Les dépôts mémoire et PostgreSQL enrichissent la liste personnelle des échanges avec le titre, la ville et le type d'annonce ; aucune coordonnée privée n'est ajoutée.
- Le serveur conserve l'autorité : il contrôle les participants, l'état, l'expiration, les comptes actifs, les blocages et la disponibilité des annonces. La réservation intervient uniquement lorsque tous les participants ont consenti.
- Limites : le refus explicite et la négociation mobile des conditions ne sont pas encore implémentés ; un membre peut ne pas consentir, mais le bouton de refus dédié reste à développer. Pas de test Flutter/appareil, de build Android/iOS ni de PostgreSQL live exécuté dans cet environnement.

## Version 3.75.0 — négociation mobile
- Ajout côté Flutter de la modification des conditions d'un échange via l'API authentifiée de révision.
- Ajout de la consultation de l'historique immuable des versions de conditions.
- L'interface rappelle que toute révision réinitialise les consentements précédents ; les participants doivent donc consentir à nouveau.
- Limite : cette livraison permet la négociation des conditions textuelles et l'historique ; le remplacement des annonces dans l'interface mobile reste à réaliser.
- Validation Node contractuelle uniquement ; aucun test Flutter, appareil, navigateur ou PostgreSQL live n'est revendiqué.


## TROC 3.76.0 — remplacement d’annonce pendant la négociation mobile
- Le formulaire Flutter de révision charge les annonces publiées appartenant au membre connecté et identifie son annonce déjà affectée à l’échange. Il peut conserver cette annonce ou la remplacer par une autre annonce publiée.
- Le payload de révision transmet la liste complète des affectations : les annonces des autres participants sont conservées à l’identique et seule l’affectation du membre courant est remplacée. Le backend continue de vérifier propriété, disponibilité, conflits de réservation, participants et état de l’échange.
- Toute révision déclenche le mécanisme serveur existant : nouvelle version d’historique, réinitialisation de tous les consentements et nouvelle période d’expiration. Aucun argent, crédit ou token n’est introduit.
- Le test de contrat Node vérifie le transport authentifié de `listings`, le sélecteur d’annonces personnelles et la conservation des affectations des autres participants. Il ne remplace pas une compilation ou un test Flutter réel.
- Limites inchangées : aucun test Flutter sur appareil, aucun build Android/iOS et aucun test PostgreSQL live exécuté dans cet environnement.


### Vérification de livraison 3.76.0
- `npm run check` : réussi.
- `npm test` : 257 tests, 245 réussis, 0 échec, 12 ignorés (tests PostgreSQL live sans base de test configurée).
- Manifeste : 127 fichiers ; `MANIFEST_OK checked=127 missing=0 added=0 changed=0`.
- Flutter/Dart SDK absents : aucun test de compilation Flutter ni build Android/iOS.


## TROC 3.77.0 — refus explicite d’une proposition mobile

- API authentifiée `POST /api/v1/exchanges/:id/reject`.
- Refus autorisé uniquement pour un participant sur un échange `PROPOSED` ou `NEGOTIATING`.
- Implémentation mémoire : état `REJECTED`, événement `EXCHANGE_REJECTED`, libération des claims et remise en disponibilité des annonces réservées.
- Implémentation PostgreSQL transactionnelle : verrouillage de l’échange, contrôle participant/état/comptes actifs, libération des annonces et des lignes `listing_reservations`, mise à jour d’état et événement d’audit.
- Flutter : action Refuser avec confirmation explicite et rafraîchissement de la liste.
- Les échanges acceptés/en cours ne sont pas concernés : ils suivent le mécanisme d’annulation existant.

## TROC 3.78.0 — création d’échanges circulaires à trois membres sur mobile
- Ajout d’un parcours Flutter « À trois » depuis la recherche d’annonces. Le membre choisit une annonce personnelle publiée et deux annonces publiques appartenant à deux autres membres distincts.
- Le client envoie trois participants et trois affectations, chacune attribuée à son propriétaire. Le workflow serveur existant valide les participants, la propriété, la disponibilité et la présence d’au moins une annonce par participant ; il détermine le type `CIRCULAR`.
- La proposition reste soumise au consentement individuel des trois membres et aux réservations atomiques existantes. Aucun argent, crédit ou token n’est géré par TROC.
- Test de contrat Node ajouté. Il ne constitue pas un test Flutter réel ; aucun build Android/iOS ni PostgreSQL live n’est revendiqué.


## TROC 3.79.0 — point de contrôle collectif avant remise physique
- Le bouton serveur/mobile de démarrage n'active plus immédiatement `IN_PROGRESS` au premier clic. Chaque participant doit enregistrer sa confirmation de présence et de disponibilité via l'action authentifiée `/api/v1/exchanges/:id/start`.
- La première confirmation laisse l'échange en `ACCEPTED`. Le passage à `IN_PROGRESS` n'a lieu qu'après la confirmation de tous les participants. Les événements `PARTICIPANT_READY` et `EXCHANGE_STARTED` sont historisés.
- Migration 021 ajoute `exchange_participants.ready_at`; la liste mobile des échanges expose un indicateur de préparation par participant. La répétition d'une confirmation est idempotente.
- Le client affiche explicitement qu'aucun bien ne doit être remis avant la confirmation collective. Les membres sont invités à effectuer les remises de manière coordonnée au même rendez-vous.
- Limite importante : ce point de contrôle est une déclaration des participants, pas une preuve de présence physique ni un mécanisme de garde/escrow. TROC ne peut pas garantir une remise simultanée et ne détient pas les biens. Le risque de départ après confirmation demeure ; en cas de remise partielle, il faut ouvrir un litige et conserver les preuves.


## TROC 3.80.0 — création circulaire mobile à quatre membres
- Ajout d’un parcours Flutter « À quatre » depuis la recherche d’annonces. Le membre choisit une annonce personnelle et trois annonces publiques appartenant à trois autres membres distincts.
- Le formulaire filtre les choix successifs pour éviter de sélectionner deux annonces d’un même propriétaire ; le contrôle serveur demeure l’autorité finale pour propriété, disponibilité, réservations et unicité des participants.
- La proposition utilise le workflow partagé existant : consentement individuel des quatre participants, puis point de contrôle collectif de préparation avant démarrage. Aucun paiement, crédit ou token.
- Le parcours de préparation collective de 3.79 s’applique aux quatre participants, mais reste déclaratif : il ne prouve pas la présence physique et ne garantit pas la simultanéité matérielle des remises.
- Limites : test de contrat statique ajouté, mais Flutter/Dart SDK absent, pas de build Android/iOS, pas d’essai sur appareil et pas de PostgreSQL live dans cet environnement.


## TROC 3.82.0 — visualisation de la chaîne circulaire mobile
L’écran « Mes échanges » présente désormais, pour les échanges à trois ou quatre participants, une lecture en chaîne basée sur l’ordre des participants : annonce proposée par chaque membre, participant suivant destinataire dans la représentation circulaire, ainsi que le nombre d’accords enregistrés. Les identifiants sont abrégés et aucune coordonnée privée n’est affichée. Cette représentation reflète l’ordre circulaire du parcours mobile ; le modèle de données actuel conserve les propriétaires des annonces et l’ordre des participants, mais ne stocke pas encore une relation de destinataire explicite par affectation. Elle ne doit donc pas être interprétée comme une preuve ou un contrat de transfert individualisé.


## TROC 3.82.0 — destinataire explicite de chaque annonce

- Migration 022 : ajout de `exchange_listings.recipient_user_id`, rétro-remplissage des échanges existants selon l'ordre circulaire des participants, contrainte FK composite vers le participant du même échange et index de lecture.
- Domaine : fonction `assignExchangeRecipients` attribue à chaque annonce le participant suivant dans la chaîne, avec fermeture du cycle (dernier participant vers le premier) et rejet d'un destinataire falsifié.
- Dépôts mémoire et PostgreSQL : les propositions et révisions persistent `recipientUserId`; les listes d'échanges renvoient explicitement le destinataire. Les snapshots des versions de conditions conservent aussi cette relation.
- Tests ciblés : 3 tests de routage à trois/quatre participants et de rejet d'affectation invalide.
- Limites : migration 022 relue statiquement mais non appliquée sur PostgreSQL réel ; tests PostgreSQL live ignorés sans `TROC_TEST_DATABASE_URL`. Aucun test Flutter/appareil ou navigateur réel.

## TROC 3.83.0 — affichage du routage explicite des remises
- L'écran mobile de chaîne circulaire lit désormais `recipientUserId` sur l'affectation persistée, au lieu de recalculer le destinataire à partir de l'ordre de la liste des participants.
- Si le destinataire manque dans une réponse serveur, l'interface signale explicitement qu'une vérification est nécessaire et ne fabrique pas de destination.
- Les cartes d'échange web affichent pour chaque affectation le propriétaire, le titre de l'annonce et le destinataire enregistré. Les identifiants sont abrégés.
- Deux tests de contrat Node vérifient les lectures explicites dans les clients web et mobile. Ils ne remplacent ni compilation Flutter ni test navigateur réel.
- Migration 022 et persistance de `recipient_user_id` introduites en 3.82.0 : toujours non exécutées sur une base PostgreSQL réelle dans cet environnement.
- Validation finale 3.83.0 : 272 tests, 260 réussis, 0 échec, 12 ignorés ; vérification syntaxique réussie ; manifeste 136/136. Pas de PostgreSQL live, build Flutter ou test navigateur réel.


## Version 3.84.0 — confirmations de remise par annonce

- Chaque annonce affectée à un échange dispose désormais d'un suivi de transfert indépendant : `PENDING`, `HANDED_OVER`, `RECEIVED`, `DISPUTED`.
- Seul le propriétaire de l'annonce peut déclarer la remise (`POST /api/v1/exchanges/:exchangeId/transfers/:listingId/hand-over`).
- Seul le destinataire explicitement affecté peut confirmer la réception (`POST /api/v1/exchanges/:exchangeId/transfers/:listingId/receipt`, `received: true`).
- Une contestation de réception exige un motif substantiel, passe l'échange en `DISPUTED` et bloque les autres remises. Les annonces restent réservées pendant le litige.
- L'échange ne passe à `COMPLETED` qu'après réception confirmée de toutes les annonces. L'ancien endpoint de confirmation globale ne peut plus contourner cette condition.
- Migration 023 : création et rétro-remplissage de `exchange_listing_transfers`.
- Limite : déclaration et confirmation restent des attestations des membres, pas une preuve matérielle ou une garantie de remise physique.

- Résolution administrative `RESUME` : une remise contestée revient à `HANDED_OVER`, afin que le destinataire puisse confirmer ou contester à nouveau ; l’historique du litige demeure dans les événements.


## TROC 3.85.0 — interface des remises et réceptions
- Web : chaque affectation affiche le statut persistant de remise ; le propriétaire voit « Déclarer la remise » uniquement en `PENDING`, le destinataire voit « Confirmer la réception » ou « Contester » uniquement en `HANDED_OVER`.
- Flutter : ajout des appels API de déclaration de remise et de confirmation/contestation, avec commandes affichées selon le rôle et le statut. Le motif de contestation est demandé avant envoi.
- Les interfaces utilisent `transfers` renvoyé par l'API ; elles ne déduisent pas le statut à partir de l'ordre des participants.
- Les actions sont des déclarations utilisateur, pas des preuves matérielles.
- Validation 3.85.0 : `npm run check` réussi ; `npm test` = 278 tests, 266 réussis, 0 échec, 12 ignorés. Les tests ignorés sont conditionnels à PostgreSQL live. Pas de build Flutter ni de test navigateur réel.


## TROC 3.86.0 — cohérence du statut retourné après réception
- Correction du résultat API PostgreSQL : lorsque la dernière réception confirmée fait passer l'échange à `COMPLETED`, la réponse de l'action reflète désormais `COMPLETED` au lieu de renvoyer à tort `IN_PROGRESS`.
- Ajout de deux tests de contrat ciblant ce comportement et le verrou de clôture sur toutes les réceptions.
- Cette correction ne change pas les règles métier : seul le destinataire confirme la réception ; toute contestation gèle l'échange ; toutes les remises doivent être reçues avant clôture.


## TROC 3.87.0 — notifications des transferts
- Lorsqu'un propriétaire déclare une remise, les autres participants reçoivent une entrée `EXCHANGE_UPDATED` dans l'outbox.
- Lorsqu'un destinataire confirme ou conteste une réception, les autres participants reçoivent également une notification de mise à jour.
- Adaptateur mémoire et PostgreSQL alignés ; côté PostgreSQL, l'outbox est alimentée dans la même transaction que le changement de transfert.
- Les payloads ne contiennent ni motif de litige ni contenu privé : seulement l'identifiant de l'échange, de l'annonce, l'événement et l'acteur. Le système de préférences existant continue de filtrer `EXCHANGE_UPDATED`.
- Validation 3.87.0 : 283 tests, 271 réussis, 0 échec, 12 ignorés ; `npm run check` réussi ; manifeste 141/141. Aucun fournisseur push connecté par cette modification.


## TROC 3.88.0 — centre de notifications filtrable
- Le centre web permet de filtrer les notifications par catégories : toutes, remises/réceptions, contestations/litiges, messages et autres.
- Le filtre est transmis à l'API ; l'adaptateur mémoire et l'adaptateur PostgreSQL appliquent le filtre côté serveur, avec pagination et cloisonnement strict par destinataire conservés.
- Le compteur global des notifications non lues reste indépendant du filtre de catégorie. Les motifs de litige ne sont pas ajoutés aux notifications.
- Tests ajoutés pour les catégories mémoire, la requête PostgreSQL paramétrée et le contrat d'interface.
- Validation finale : `npm run check` réussi ; `npm test` = 286 tests, 274 réussis, 0 échec, 12 ignorés ; manifeste 142 fichiers conforme. Aucun PostgreSQL live, navigateur réel ou build Flutter revendiqué.

## TROC 3.89.0 — actualisation du centre de notifications
- Le centre web actualise périodiquement sa liste via l'API REST durable toutes les 15 secondes tant que le dialogue est ouvert et l'onglet visible.
- La consultation est relancée au retour de visibilité d'un onglet suspendu.
- Le minuteur est arrêté à la fermeture du dialogue et à la déconnexion ; aucune boucle n'est maintenue en arrière-plan lorsque le centre est fermé.
- Cette livraison utilise un polling borné, pas un flux SSE de notifications. La cohérence reste fondée sur la lecture REST ; aucun push mobile ou fournisseur externe n'est ajouté.


## TROC 3.90.0 — notification des décisions administratives
- La résolution d’un litige (`RESUME` ou `CANCEL`) crée désormais une notification `EXCHANGE_UPDATED` pour chaque participant concerné.
- L’écriture de l’événement d’audit, la modification de l’état et l’ajout des notifications sont dans la même transaction PostgreSQL.
- Le payload de notification contient l’identifiant de l’échange et la décision, mais jamais le motif confidentiel de l’administrateur.
- L’adaptateur mémoire applique le même comportement. Un test HTTP vérifie les destinataires et l’absence du motif privé.
- Validation : `npm run check` réussi ; `npm test` = 290 tests, 278 réussis, 0 échec, 12 ignorés. Les 12 tests ignorés nécessitent PostgreSQL live.
- Aucun test PostgreSQL réel, navigateur réel ou build Flutter n’est revendiqué.


## Version 3.91.0 — reprise sûre après litige

La reprise administrative d'un échange ne doit réinitialiser que les transferts dont le statut est explicitement `DISPUTED`. Les autres états (`RECEIVED`, `PENDING`, `HANDED_OVER`) sont préservés. Un test mémoire à trois participants couvre les trois états simultanément ; un test de contrat vérifie le filtre SQL PostgreSQL. Pas de migration supplémentaire. Validation PostgreSQL réelle et essais clients restent à effectuer.


## TROC 3.92.0 — préflight PostgreSQL non destructif
- Ajout de `npm run postgres:preflight`, qui contrôle en lecture seule la cible PostgreSQL de test : URL/protocole, nom de base contenant `test`, connexion, version, rôle primaire et privilèges requis (`CONNECT`, `TEMP`, `CREATE` sur `public`).
- Le script ne lance aucune migration et ne crée aucune fixture. Il n'affiche pas l'URL ni les identifiants.
- Le runner `npm run test:postgres` réutilise le même validateur strict et lance automatiquement le préflight en lecture seule avant les migrations.
- Tests : validation des URL et noms dangereux, base standby et privilèges insuffisants, cas prêt.
- `npm run check` réussi ; `npm test` : 296 tests, 284 réussis, 0 échec, 12 ignorés. Les 12 ignorés sont conditionnés à une base PostgreSQL live dédiée.
- Aucun serveur PostgreSQL réel, build Flutter, appareil ou navigateur réel n'a été validé ici.


## Version 3.93.0 — plan de migrations sans écriture
La commande `npm run db:plan` inspecte la table `troc_schema_migrations` en transaction PostgreSQL `READ ONLY`, compare les versions et SHA-256 avec les fichiers SQL présents, puis distingue migrations en attente, dérives de checksum et versions appliquées inconnues. Elle ne lance pas de migration. Aucun accès à un serveur PostgreSQL réel n'a été effectué dans cette validation locale.


## Version 3.94.0 — runner PostgreSQL résilient
Le lanceur d'intégration utilise `src/db/run-child-process.js` pour gérer proprement les événements `error` et `close` des processus enfants. Chaque étape s'arrête en cas d'échec ou d'interruption ; les migrations ne sont jamais lancées après un préflight non réussi. Les tests live restent limités au fichier d'intégration PostgreSQL dédié. Validation locale : 304 tests, 292 réussis, 0 échec, 12 ignorés. Aucun serveur PostgreSQL réel, build Flutter, appareil ou navigateur réel n'a été testé.


## TROC 3.95.0 — recherche partielle des annonces
- Les critères ville et catégorie acceptent désormais une correspondance partielle, sans distinction de casse : « Casa » retrouve « Casablanca », « sport » retrouve « Sport et loisirs ».
- Le comportement est aligné entre l'adaptateur mémoire et PostgreSQL, avec des paramètres SQL conservés (pas de concaténation de saisie utilisateur dans la requête).
- Les filtres de type d'annonce, le statut publié, l'activité du compte propriétaire et la pagination restent inchangés.
- Tests ajoutés sur l'API mémoire et le contrat SQL PostgreSQL.
- Cette version n'implique pas une validation PostgreSQL réelle ni un test navigateur réel.


## TROC 3.96.0 — gestion complète des annonces personnelles
- L'endpoint authentifié `GET /api/v1/my/listings` retourne maintenant toutes les annonces appartenant au membre connecté, quel que soit leur statut (brouillon, publiée, archivée ou engagée dans un historique), afin que l'espace « Mes annonces » puisse afficher les annonces archivées et les brouillons.
- Le périmètre reste strictement limité au propriétaire connecté ; les comptes inactifs ne récupèrent aucune annonce.
- L'adaptateur mémoire et le dépôt PostgreSQL utilisent le même contrat, avec pagination plafonnée à 50 et tri par dernière modification.
- La recherche publique reste séparée et ne retourne que les annonces publiées.
- Validation locale : `npm run check` réussi ; `npm test` : 308 tests, 296 réussis, 0 échec, 12 ignorés. Les tests PostgreSQL live nécessitent une base dédiée.
- Aucun serveur PostgreSQL réel, build Flutter, appareil ou navigateur réel n'a été validé dans cette livraison.


## Mise à jour 3.98.0 — modes de proposition

- Décision produit formalisée : `EXCHANGE`, `DONATION` (gratuité absolue, aucune contrepartie), `LOAN_FOR_SERVICE` (prêt temporaire d'un bien contre un service convenu).
- Migration 024 : contraintes SQL sur les modes et description obligatoire du service pour le prêt.
- Validation métier, adaptateurs mémoire/PostgreSQL, sérialisation des champs et filtre de recherche API ajoutés.
- Formulaire web de publication : choix du mode, champ de service conditionnel et verrouillage sur un bien pour le prêt.
- Les formulaires de publication et de modification Flutter exposent les trois modes ; le client Flutter peut filtrer les annonces par mode. Le workflow d'échange classique refuse désormais les annonces de type don ou prêt contre service. Le workflow propre au prêt (échéance, restitution, service rendu, contestation) reste à construire ; les demandes et confirmations de réception d’un don restent également à construire. Les modes ne doivent pas être considérés comme pleinement opérationnels tant que ces workflows ne sont pas livrés.
- Validation dans l’environnement de création : 318 tests attendus après ajout des contrats, 0 échec visé ; manifeste à régénérer. Flutter SDK indisponible ici, donc aucune compilation/analyse Flutter réelle ; PostgreSQL réel et navigateur réel non exécutés.


## Mise à jour 3.102.0 — prêts contre service avec PostgreSQL
- Ajout de la migration 025 pour les contrats de prêt et leur journal d’événements.
- Ajout de `createPostgresLoanWorkflow` et branchement dans le serveur lorsque `DATABASE_URL` est défini.
- Acceptation et réservation de l’annonce sont dans une transaction avec verrouillage de la demande et mise à jour conditionnelle de l’annonce.
- Annulation avant remise libère l’annonce dans la même transaction.
- Les tests de contrat valident le branchement et la séquence transactionnelle simulée ; ils ne remplacent pas des tests sur un vrai serveur PostgreSQL.
- Restent à faire : validation réelle de la migration et de la concurrence sur PostgreSQL, notifications dédiées, interfaces web/mobile du prêt, et workflow complet du don sans contrepartie.


## Mise à jour 3.103.0 — parcours web du prêt contre service
- Ajout de la demande de prêt depuis la fiche web d'une annonce, avec dates prévues de restitution et de réalisation du service. Le service envoyé est celui affiché dans l'annonce, et le propriétaire doit encore accepter.
- Ajout de « Mes prêts » sur le web avec consultation, actions adaptées à l'état et signalement d'un litige.
- Ajout des méthodes API Flutter pour créer une demande, consulter les prêts et exécuter une action ; pas encore d'écran mobile dédié.
- Tests de contrat web et client mobile. Tests navigateur réels et Flutter non exécutés.


## Mise à jour 3.105.0 — don gratuit (DONATION)

- Workflow métier : demande, acceptation/refus, remise, confirmation de réception, annulation avant acceptation et signalement de litige.
- Migration 026 : tables `donations` et `donation_events`.
- PostgreSQL : acceptation et réservation de l'annonce dans une transaction avec verrouillage de la demande et mise à jour conditionnelle de l'annonce.
- HTTP : `POST /api/v1/listings/:id/donation-requests`, `GET /api/v1/my/donations`, `POST /api/v1/donations/:id/actions`.
- Web : demande de don depuis l'annonce et espace « Mes dons » avec actions selon le rôle.
- Flutter : méthodes API de demande, consultation et actions ; écran dédié non encore réalisé.
- Limites : pas de notifications dédiées ni d'interface d'administration pour résoudre les litiges de don ; tests PostgreSQL live non exécutés dans l'environnement.


## TROC 3.106.0 — dons mobiles et notifications
- Flutter : demande de don depuis la fiche annonce et onglet « Mes dons » avec commandes contrôlées par rôle/état. Un don n’entraîne aucune contrepartie.
- PostgreSQL : demandes et actions de don/prêt contre service créent une notification durable pour l’autre participant dans la transaction métier. Migration 020 copie l’outbox vers l’inbox.
- Les notifications ne contiennent pas le motif du litige. Le push externe n’est pas configuré.
- Contrats automatisés Node couvrent les points ajoutés ; Flutter SDK et base PostgreSQL réelle non disponibles pour une validation native/live.

## TROC 3.107.0 — résolution administrative des litiges de dons
- Nouvelle migration 027 : conservation de l'état antérieur au litige, identité de l'administrateur, décision et motif de résolution.
- Routes ADMIN : `GET /api/v1/admin/donation-disputes` et `POST /api/v1/admin/donation-disputes/:id/resolution`.
- `RESUME` restaure l'état précédant le litige. `CANCEL` est autorisé uniquement avant la remise physique et libère alors l'annonce. Après remise déclarée, l'administration ne peut pas annuler le don comme si l'objet n'avait jamais été remis.
- Historique et notifications adressées aux deux membres ; le motif confidentiel de l'administrateur n'est pas exposé dans les notifications.
- Tests mémoire/HTTP et contrat SQL ajoutés. PostgreSQL live reste à valider avec la migration 027.

## TROC 3.108.0 — centre de notifications mobile

- Le client API Flutter consomme `GET /api/v1/notifications`, `PATCH /api/v1/notifications/:id/read` et `POST /api/v1/notifications/read-all`.
- L'application mobile affiche un onglet « Alertes », les notifications récentes, les états lu/non lu et le compteur non lu ; l'utilisateur peut marquer un élément ou tout le lot comme lu.
- Les libellés couvrent les principaux événements de dons et de prêts. Les données affichées sont celles de l'inbox authentifiée et restent cloisonnées par utilisateur côté API.
- Tests de contrat statiques ajoutés. Flutter/Dart n'étant pas disponible dans l'environnement, aucune compilation ni validation sur appareil n'est revendiquée. Les push FCM/APNs/Web Push restent hors périmètre.


## TROC 3.109.0 — administration web et préparation opérationnelle
- Ajout d'un panneau web « Administration · litiges » visible uniquement pour les comptes dont le rôle courant est `ADMIN`.
- Le panneau liste les litiges de dons et propose `RESUME` ou `CANCEL` avec motif obligatoire ; le serveur reste l'autorité finale et bloque l'annulation après remise physique.
- Ajout de contrats statiques web et de contrôles renforcés sur la transaction PostgreSQL de résolution (verrouillage, audit, outbox, commit/rollback).
- Ajout d'une procédure opérationnelle couvrant l'examen des litiges, la sauvegarde/restauration, le plan de migrations et les validations avant déploiement.
- Limites : panneau web validé par tests de contrat, pas par navigateur réel ; PostgreSQL live et compilation Flutter restent à exécuter dans un environnement adapté.

## TROC 3.110.0 — sécurité, robustesse des workflows et préparation pilote
- Résolution administrative des litiges de dons corrigée pour les contestations ouvertes avant acceptation : `RESUME` restaure `REQUESTED`, `CANCEL` clôture la demande sans libérer une annonce qui n'a jamais été réservée. Le cas reste bloqué après remise physique.
- Correction appliquée aux adaptateurs mémoire et PostgreSQL ; test HTTP/mémoire de non-régression ajouté.
- `/health` annonce désormais la version 3.110.0 ; `/health/ready` vérifie la disponibilité du dépôt, avec contrôle `SELECT 1` en mode PostgreSQL et état explicite `memory-ephemeral` en mode mémoire.
- Ajout de `docs/PILOT_LAUNCH_CHECKLIST.md` : déploiement, sécurité, parcours métier, sauvegarde/restauration, conformité, métriques et critères de feu vert pour un pilote limité à Casablanca.
- Sécurité existante vérifiée dans le code : mots de passe hachés, jetons de session opaques stockés sous forme de condensat, cookies HttpOnly/Secure/SameSite, protection CSRF par contrôle d'origine, limites de tentatives et révocation des sessions au changement de mot de passe. Limite restante : limiteur de connexion local au processus ; un limiteur partagé est nécessaire en multi-instance.
- Validation : `npm test` 369 tests, 357 réussis, 0 échec, 12 ignorés ; `npm run check` réussi ; manifeste 182 fichiers cohérent. PostgreSQL live, navigateur réel, compilation Flutter et déploiement non exécutés.


## Version 3.111.0

- Les parcours de don et de prêt empêchent l'écrasement d'un litige déjà ouvert.
- Le parcours de prêt conserve l'état antérieur au litige en mémoire et en PostgreSQL ; migration 028.
- Checklist de pilote et indicateurs de suivi ajoutés.

## TROC 3.112.0 — refus de prêt et supervision
- Le prêteur peut refuser une demande `REQUESTED` par `REJECT`. Le dossier passe à `CANCELLED` avec un événement distinct `LOAN_REJECTED`; le demandeur ne peut pas déclencher ce refus. Les interfaces web et Flutter exposent le bon libellé et n'affichent plus une annulation ambiguë au stade de la demande.
- `GET /health/live` indique uniquement que le processus répond ; `GET /health/ready` continue de vérifier le dépôt. Les deux sondes ont des rôles distincts pour l'orchestrateur.
- Checklist opérationnelle enrichie pour supervision, alertes, confidentialité des journaux et rate limiting distribué.
- Validation automatisée : 374 tests, 362 réussis, 0 échec, 12 ignorés ; manifeste 183 fichiers cohérent.
- Non exécuté : PostgreSQL live, navigateur réel, compilation Flutter, déploiement. Le limiteur d'authentification reste local au processus.


## TROC 3.113.0
- Validation métier des dates du prêt : une horloge invalide à la création ou lors d'une action produit une erreur de domaine stable (`INVALID_LOAN_DUE_DATES` / `INVALID_LOAN_ACTION_DATE`).
- Connexion native par jeton : ajout de `Retry-After` sur les réponses 429, aligné sur la connexion web.
- Checklist pilote enrichie avec des repères de revue hebdomadaire et des règles explicites de non-clôture automatique des prêts en retard.
- Les validations PostgreSQL live, Android/Flutter et navigateur réel restent requises avant le pilote.


## TROC 3.114.0 — cohérence des versions et préparation du pilote
- Correction du test d'intégration PostgreSQL qui attendait encore 22 migrations alors que le dépôt contient les migrations 001 à 028.
- Alignement de la version déclarée dans `mobile/pubspec.yaml` sur celle du paquet API (`3.114.0`).
- Ajout d'un test de contrat vérifiant l'alignement des versions API/Flutter et l'attente de 28 migrations dans le test PostgreSQL live.
- Ajout de critères Go/No-Go explicites pour le pilote : PostgreSQL réel, restauration, sécurité, clients, parcours métier, exploitation et conformité vie privée.
- Limites : ces contrôles ne prouvent pas qu'un PostgreSQL de préproduction, un appareil Android ou un navigateur réel ont été testés.

## TROC 3.116.0 — cohérence des versions de supervision
- Les endpoints `/health`, `/health/live` et `/health/ready` annoncent désormais `3.116.0`.
- Le client Flutter et le paquet API déclarent également `3.116.0`.
- Un test HTTP vérifie les trois endpoints ; la checklist pilote rappelle de contrôler la version après déploiement.
- Les tests de cette version restent des tests automatisés locaux ; aucune validation PostgreSQL live, compilation Flutter ou navigation navigateur réelle n'est revendiquée.


## TROC 3.116.0 — durcissement des en-têtes HTTP
- Ajout de `Cross-Origin-Opener-Policy: same-origin` pour isoler le contexte de navigation.
- Ajout de `X-Permitted-Cross-Domain-Policies: none`.
- Désactivation explicite des permissions caméra et microphone au niveau navigateur ; la géolocalisation reste disponible si elle est autorisée par l'utilisateur et le navigateur.
- Les tests HTTP vérifient ces en-têtes ainsi que `Cache-Control: no-store`.
- Il s'agit d'un renforcement complémentaire : il ne remplace ni une politique CSP adaptée à l'interface, ni les tests de déploiement HTTPS.

## TROC 3.117.0 — barrière de configuration pré-pilote
- Ajout de `npm run pilot:preflight` : refuse une configuration hors production, une base autre que PostgreSQL, l'absence de TLS DB ou une URL publique non HTTPS.
- Si la configuration est recevable, le script vérifie la connexion, l'instance primaire et la présence des 28 migrations ; les erreurs n'exposent pas les secrets.
- Tests unitaires du validateur d'environnement et documentation `docs/PILOT_PREFLIGHT.md`.
- Version Flutter alignée sur 3.117.0.
- Le préflight n'a pas pu être exécuté avec une vraie base dans cet environnement ; aucun résultat READY n'est revendiqué.


## TROC 3.118.0 — parcours HTTP direct et contrôle d’accès
- Ajout d’un test de parcours complet par l’API HTTP : création de deux comptes, publication de deux annonces, recherche publique, proposition, consentement, démarrage collectif, remise et réception des deux biens, puis état `COMPLETED`.
- Le test vérifie également qu’un troisième compte non participant ne peut pas donner son consentement.
- Les versions annoncées par `/health`, `/health/live` et `/health/ready` sont alignées sur `3.118.0`, comme le paquet API et le client Flutter.
- Validation locale avec l’adaptateur mémoire ; cela ne remplace pas un test PostgreSQL réel, un test navigateur ni une compilation Android.


## TROC 3.119.0 — parcours circulaires à trois et quatre membres
- Ajout de deux parcours HTTP complets avec comptes et annonces réels dans l’adaptateur mémoire : cycle à trois membres puis cycle à quatre membres.
- Vérification du routage de chaque bien vers le participant suivant, y compris la fermeture du cycle.
- Vérification des contrôles d’accès : un non-participant et le destinataire ne peuvent pas déclarer la remise ; le propriétaire ne peut pas confirmer sa propre réception.
- Vérification qu’un échange circulaire ne démarre pas avant le consentement de tous les participants.
- Version API, supervision et Flutter alignées sur `3.119.0`.
- Validation locale par tests automatisés ; PostgreSQL réel, compilation Flutter et navigateur réel restent à valider en préproduction.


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

## Mise à jour TROC 3.122.0 — chaînes circulaires étendues
- Le moteur métier et le dépôt PostgreSQL acceptent désormais des échanges circulaires de 3 à 8 participants (au lieu de 3 à 4), avec une limite explicite et centralisée.
- Le routage reste déterministe : chaque annonce est destinée au participant suivant dans l'ordre accepté, et la dernière au premier participant. Les contrôles d'appartenance, d'unicité des annonces et de propriétaire restent actifs.
- Le parcours HTTP complet est maintenant couvert pour 3, 4 et 5 participants ; un test métier couvre la limite de 8 et le rejet au-delà.
- Limite d'interface : l'écran Flutter de proposition circulaire reste actuellement limité à quatre participants. L'extension du moteur serveur ne signifie donc pas que l'interface mobile permet déjà d'en créer huit.
- Cette livraison n'ajoute aucun paiement, portefeuille, jeton ou crédit dans les échanges. Le paiement unique par opération reste une décision de modèle économique à implémenter séparément.
- Validation locale : voir le journal de tests de cette livraison. Aucune validation sur un serveur PostgreSQL réel n'est revendiquée.


## Mise à jour TROC 3.123.0 — création circulaire Android de 3 à 8 membres
- L'interface Flutter remplace les deux parcours figés « à trois » et « à quatre » par un sélecteur de taille de chaîne, de 3 à 8 participants.
- Pour chaque membre externe, l'utilisateur choisit une annonce ; l'interface exclut les propriétaires déjà sélectionnés et contrôle l'unicité des annonces avant l'envoi.
- L'écran de suivi des échanges circulaires accepte l'affichage de 3 à 8 participants.
- Le serveur et le routage 3–8 existaient déjà dans la base 3.122.0 ; cette version étend le parcours de création mobile, sans prétendre avoir compilé l'application Flutter (Flutter/Dart non installés dans l'environnement).
- Décision produit clarifiée en 3.165.0 : les deux modalités de prêt coexistent. `LOAN_FOR_SERVICE` désigne le prêt contre service ; `LOAN_FREE` désigne le prêt gratuit avec restitution du même bien. Aucun des deux workflows ne doit être supprimé au profit de l’autre.
- Les protections d'annulation après remise physique des échanges restent en place : aucune annulation automatique ni republication d'un bien après le début d'une remise. Les situations litigieuses exigent une réconciliation administrative et humaine.
- Validation automatisée après modification : 385 réussis, 0 échec, 12 ignorés (397 au total) ; contrôle syntaxique Node réussi ; manifeste SHA-256 vérifié sur 196 fichiers. Aucun PostgreSQL live, build Android ou test sur appareil réel n'est revendiqué.


## Mise à jour TROC 3.124.0 — direction artistique sans motifs traditionnels

- Nouvelle contrainte ferme : aucun zellige, aucune mosaïque, aucun motif décoratif traditionnel, aucune imagerie folklorique.
- Direction : marocanité contemporaine exprimée par la chaleur, l'espace, la fluidité, les courbes organiques et une palette maîtrisée ; identité internationale et accessible.
- Premier thème Flutter appliqué : ivoire `#F7F2E9`, surface `#FFFBF4`, vert profond `#145A43`, terre cuite `#B84432`, ocre `#C18A45`, encre `#20342D`.
- Thème Material 3, champs arrondis, boutons principaux verts, accents terre cuite.
- Document de référence : `docs/MOROCCAN_DESIGN_DIRECTION.md`.
- Limite : seuls le thème global et la direction documentaire sont intégrés ; logo, composants spécifiques et refonte de chaque écran restent à faire. Aucun build Flutter n'a été exécuté.
- Tests Node : 385 réussis, 0 échec, 12 ignorés (intégrations PostgreSQL sans base dédiée). Manifeste : 197 fichiers vérifiés.

## 3.125.0 — prêt gratuit (première tranche)
Le mode `LOAN_FREE` et son workflow métier sont ajoutés côté domaine, adaptateur mémoire et API dédiée. La migration PostgreSQL 029 est écrite mais n'a pas été exécutée sur une base réelle. Le dépôt PostgreSQL et les interfaces web/Flutter ne sont pas encore raccordés à ce nouveau mode. Ne pas déclarer la fonctionnalité complète/production-ready.

## TROC 3.126.0 — persistance PostgreSQL du prêt gratuit
- Ajout du dépôt PostgreSQL dédié au mode `LOAN_FREE`, raccordé au démarrage lorsque `DATABASE_URL` est configuré.
- Demande et acceptation utilisent des transactions et un verrouillage de l'annonce ; une seule demande active est contrôlée avant création et la réservation est conditionnée à l'état `PUBLISHED`.
- Les événements et notifications sont enregistrés dans la même transaction que les changements d'état.
- À la confirmation du retour, l'annonce repasse à `PUBLISHED` : le bien prêté redevient disponible, il n'est pas marqué comme échangé/vendu.
- Adaptateur mémoire aligné sur la même règle de remise en disponibilité.
- Tests PostgreSQL live et exécution réelle de la migration 029 restent à faire ; le test ajouté vérifie le contrat du dépôt, pas une base réelle.

## TROC 3.126.0 — validation du raccordement PostgreSQL
- Le dépôt PostgreSQL du prêt gratuit est maintenant branché au démarrage serveur lorsque `DATABASE_URL` est présent.
- Après restitution confirmée, le bien redevient publiable (`PUBLISHED`) dans les adaptateurs mémoire et PostgreSQL.
- Le contrôle local passe à 390 tests réussis, 0 échec et 12 tests ignorés (402 au total) ; `npm run check` réussi ; manifeste vérifié sur 204 fichiers.
- Non validé : migration 029 sur PostgreSQL réel, concurrence réelle entre transactions, tests navigateur, compilation et essais Android.
- Non terminé : écrans web et Flutter du prêt gratuit, résolution administrative des litiges de prêt, notifications mobiles réellement distribuées.


## TROC 3.127.0 — parcours Web du prêt gratuit

- Le formulaire Web propose désormais `LOAN_FREE` comme mode autonome, réservé aux biens physiques ; le mode historique `LOAN_FOR_SERVICE` reste distinct.
- Les détails d'annonce expliquent explicitement qu'aucun paiement, service ou échange n'est demandé. Un autre membre connecté peut envoyer une demande avec date prévue de restitution.
- Un espace « Mes prêts gratuits » permet au prêteur et à l'emprunteur d'exécuter les étapes autorisées : acceptation/refus, remise, déclaration de restitution, confirmation de restitution et signalement de litige.
- Tests après changement : 393 réussis, 0 échec, 12 ignorés (405 au total). `npm run check` et manifeste à vérifier pour cette version.
- Limites : interface Flutter non encore raccordée au prêt gratuit ; PostgreSQL réel, build Android et tests sur appareil restent à effectuer.


## Version 3.128.0 — intégration Android du prêt gratuit

Le client Flutter ajoute les trois appels du workflow `LOAN_FREE` (création d'une demande avec date de restitution, liste personnelle, action avec motif facultatif). La recherche mobile peut filtrer les annonces `LOAN_FREE`; leur fiche explique l'absence totale de contrepartie et permet de demander le prêt. La publication Android autorise `LOAN_FREE` uniquement pour un bien. Un onglet distinct « Prêts gratuits » expose les actions selon le rôle et l'état : accepter/refuser, remise, déclaration de restitution, confirmation du retour, annulation avant remise et litige. Le parcours ne comporte aucune étape de service.

Validation 3.128.0 : `npm run check` réussi ; `npm test` : 394 réussis, 0 échec, 12 ignorés ; manifeste SHA-256 vérifié sur 206 fichiers. Les tests sont majoritairement des tests Node et contrats statiques : aucun build Flutter/Android, test d'émulateur ou test sur appareil n'a été réalisé. Les tests PostgreSQL live restent ignorés sans base dédiée.


## TROC 3.129.0 — notifications et litiges du prêt gratuit

- Les notifications de remise, restitution, confirmation et annulation du prêt gratuit sont classées dans « Remises et restitutions » ; les signalements `FREE_LOAN_DISPUTED` apparaissent dans « Contestations et litiges ». Les catégories mémoire et PostgreSQL appliquent la même règle.
- Ajout d'une file administrative dédiée `GET /api/v1/admin/free-loan-disputes`, réservée au rôle ADMIN, paginée (1 à 100 éléments) et limitée aux champs utiles au traitement du litige. La requête PostgreSQL relie le litige à son événement d'ouverture.
- Le motif de litige reste dans l'espace métier privé et n'est pas copié dans la notification destinée au tiers.
- Tests ciblés : filtres de notifications mémoire/PostgreSQL, autorisations de la file administrative, pagination bornée et contrat SQL.
- Validation locale 3.129.0 : `npm run check` réussi ; `npm test` : 400 réussis, 0 échec, 12 ignorés (412 au total). Les tests PostgreSQL live restent ignorés sans base dédiée.
- À valider ensuite : résolution administrative (reprise/annulation avec règles propres à la remise physique), tests PostgreSQL réels, build Flutter et essais Android.


## Prêt gratuit — administration des litiges (3.131.0)
- File administrative `GET /api/v1/admin/free-loan-disputes` et décision `PATCH /api/v1/admin/free-loan-disputes/:id/decision`.
- `RESUME_WORKFLOW` restaure l’état précédant le litige ; `CLOSE_NOT_HANDED_OVER` n’est permis que si le bien n’a pas été remis physiquement. En cas de clôture après acceptation mais avant remise, l’annonce réservée est libérée de façon contrôlée.
- Motif administratif obligatoire (5 à 500 caractères), événement horodaté et acteur conservés dans l’historique. Double résolution refusée.
- Tests unitaires/HTTP en mémoire ajoutés ; PostgreSQL réel et build Android restent non validés.


## Prêt gratuit — interface web des litiges (3.131.0)
Espace administrateur web dédié, distinct de celui des dons. La file expose l’historique des événements. Les décisions utilisent PATCH `/api/v1/admin/free-loan-disputes/:id/decision`; le serveur reste l’autorité sur les droits et l’interdiction de clôturer après remise.


## Journal des décisions administratives (3.132.0)
- Table PostgreSQL `admin_free_loan_decisions`, alimentée dans la même transaction que la résolution du litige.
- Route `GET /api/v1/admin/free-loan-decisions`, réservée au rôle ADMIN et paginée.
- L'écran d'administration affiche les décisions récentes et leurs motifs.
- Adaptateur mémoire : journal en mémoire pour les tests et le développement.
- À vérifier avant pilote : migration sur une base PostgreSQL réelle, test navigateur et contrôle de rétention/accès.


## TROC 3.133.0 — filtres du journal administratif
- Filtres du journal des décisions de prêt gratuit par administrateur, décision et dates, dans l'API et l'interface Web.
- Validation serveur des types de décision et des intervalles de dates ; requêtes SQL paramétrées et pagination bornée.
- Migration 031 : index composites pour les filtres usuels.
- Le journal demeure protégé par le rôle ADMIN ; les autres journaux d'administration (modération, comptes, échanges et dons) restent des registres distincts à unifier dans une étape ultérieure.


## TROC 3.134.0 — journal administratif unifié
La migration 032 crée la vue `admin_audit_journal` qui agrège les journaux existants de comptes, rôles, modération photo, signalements communautaires et décisions de prêts gratuits. La route `GET /api/v1/admin/audit-journal` est réservée ADMIN et filtre catégorie, administrateur, action et période. Les journaux spécialisés restent les sources de vérité. Les décisions de dons et d'échanges ne sont pas encore dans la vue. Le moteur Swap et la mise en relation IA des chaînes restent des axes produit prioritaires distincts de ce chantier administratif.


## TROC 3.136.0 — premier socle de matching Swap
- Nouveau module déterministe `src/domain/swap-matching.js` : repérage de compatibilités directes et exploration de cycles circulaires de 3 à 8 participants à partir des annonces publiées en mode échange.
- Le classement expose un score indicatif et des raisons lisibles (ville, catégorie, mots-clés, nature de proposition). Il n'utilise pas les valeurs estimatives comme monnaie ou crédit.
- Route authentifiée ajoutée : `GET /api/v1/swaps/matches` ; elle renvoie les suggestions directes et circulaires sans réserver d’annonce ni créer de transaction.
- Les annonces en don, prêt ou archivées sont exclues ; un propriétaire ne peut pas apparaître deux fois dans une chaîne. Toute suggestion conserve l'obligation de consentement individuel.
- Limite importante : ce premier socle est heuristique et déterministe, pas encore une IA sémantique. Il est exposé par une route API authentifiée, mais pas encore intégré aux écrans mobile/web ; les descriptions d'annonces servent de signal de recherche et devront être structurées/améliorées. La recherche est limitée aux 50 annonces publiées renvoyées par la recherche courante.
- Les tests unitaires du module couvrent les correspondances directes, un cycle à trois personnes, les exclusions de modes/statuts et l'absence de doublons de propriétaire.

## TROC 3.136.0 — reclassement sémantique configurable
- Adaptateur d'embeddings HTTP compatible avec les API de type OpenAI ; configuration explicite par variables d'environnement.
- Le moteur déterministe conserve les filtres d'éligibilité et la génération des candidats ; les embeddings servent uniquement à reclasser les candidats selon la proximité entre besoin et offre.
- Le fournisseur est désactivé par défaut. En absence de configuration, l'API annonce `NOT_CONFIGURED` ; en cas d'erreur, elle revient au score déterministe et annonce `TEMPORARILY_UNAVAILABLE`.
- Tests dédiés du fournisseur, de la validation des vecteurs, du reclassement et du refus des endpoints HTTP distants non chiffrés.
- Limites : aucune clé fournisseur n'est configurée dans cet environnement ; l'IA n'a donc pas encore été exécutée en conditions réelles. Les interfaces mobile/web ne sont pas encore reliées aux suggestions.


## TROC 3.139.0 — suggestions Swap dans le Web
- Ajout de l’espace authentifié « Suggestions de troc » dans l’interface Web.
- Affichage des pistes directes et circulaires, scores et explications ; aucune réservation ou opération n’est créée par la consultation.
- Le endpoint explore jusqu’à 500 annonces par lots de 50 et signale explicitement si le plafond est atteint.
- Le reclassement sémantique conserve l’obligation de consentement.
- Limite connue : l’IA reclasse encore les candidats préalablement trouvés par les règles ; l’élargissement de la découverte sémantique reste à développer.

## TROC 3.139.0 — intégration des suggestions dans Android

Le client Flutter dispose d'un appel authentifié à `/api/v1/swaps/matches` et d'un onglet « Suggestions » affichant les correspondances directes et les chaînes circulaires. Les scores, les raisons et le statut du reclassement sémantique sont présentés. L'écran rappelle que les suggestions ne valent pas accord.

Limite de validation : les tests Node vérifient le contrat du code Flutter, mais aucun SDK Flutter/Dart n'est disponible dans l'environnement de travail pour exécuter `flutter analyze`, les tests Flutter ou produire un APK.

## TROC 3.139.0 — rendre SWAP actionnable

- La route authentifiée `/api/v1/swaps/matches` enrichit les correspondances directes et circulaires avec des résumés d'annonces limités à `id`, `title`, `category`, `city`, `listingType`, `ownerUserId`.
- Aucun champ de contact ni description n'est ajouté aux résumés.
- Android ouvre le détail d'une suggestion. Un SWAP direct peut déclencher la proposition existante ; une chaîne circulaire ouvre la configuration manuelle du bon nombre de participants. Cette dernière étape ne préremplit pas encore les annonces exactes détectées.
- Aucun échange n'est créé automatiquement par le moteur de matching.
- Validation : 426 tests réussis, 0 échec, 12 ignorés ; manifeste de 219 fichiers vérifié. SDK Flutter absent : analyse et compilation Android natives non exécutées.


## TROC 3.140.0 — préremplissage des chaînes SWAP
- Depuis le détail d'une chaîne SWAP, les IDs de l'annonce du membre connecté et des annonces externes sont transmis au parcours de proposition circulaire.
- Le mobile recharge les annonces EXCHANGE publiées jusqu'à 500 entrées par pages de 50, puis préselectionne les annonces détectées. L'utilisateur peut encore vérifier et modifier chaque annonce avant d'envoyer la proposition.
- Si une annonce n'est plus disponible, elle n'est pas prétendue préselectionnée. La validation native Flutter reste à exécuter dans un environnement avec SDK.


## TROC 3.142.0 — correction de la fermeture des cycles SWAP
- Correction du moteur : une chaîne circulaire se ferme désormais en vérifiant la compatibilité avec l’annonce de départ exacte.
- La chaîne retournée contient exactement une annonce par participant, dans le même ordre que `participantIds`. Une deuxième annonce du même propriétaire ne peut plus servir artificiellement à fermer le cycle.
- Deux tests ciblés couvrent la fermeture exacte et le rejet d’une fermeture via une autre annonce du premier participant.
- La détection reste heuristique : le score est indicatif et ne remplace pas l’accord des membres.

## TROC 3.142.0 — pertinence du moteur SWAP
- Refonte du score directionnel : les termes recherchés par le receveur sont comparés au titre/catégorie du bien proposé.
- Les champs explicites `wantedTitle`, `desiredTitle`, `lookingFor`, `wantedDescription` et `desiredDescription` sont prioritaires ; `description` reste le repli historique.
- La proximité géographique et la catégorie ne peuvent plus suffire seules à produire un match.
- Tests ajoutés pour les faux positifs et la pondération de la demande réelle.
- Validation Android native toujours non exécutée : SDK Flutter absent de l'environnement.


## TROC 3.143.0 — comparaison indicative des valeurs dans SWAP

Le moteur joint aux correspondances directes un objet `declaredValueComparison`, et aux chaînes circulaires une liste `declaredValueComparisons` par maillon. Ces informations proviennent exclusivement des estimations déclarées sur les annonces. Elles n'interviennent pas dans le score, la détection, la sélection ou l'acceptation. Aucun ajustement monétaire ou crédit interne n'est proposé.


## TROC 3.145.0 — fraîcheur SWAP

Les suggestions exposent `checkedAt`, `lastUpdatedAt`, `ageDays` et `freshness`. Au-delà de 30 jours, le statut `CHECK_WITH_OWNER` invite à reconfirmer l'annonce sans l'exclure arbitrairement. La validation finale de disponibilité se fait lors de la création de proposition dans le dépôt d'échange, et non au seul moment du matching.


## TROC 3.145.0 — précision et sobriété du reclassement sémantique SWAP
- Les champs de besoin explicites sont désormais prioritaires dans le texte envoyé à l'encodeur sémantique ; la description reste un repli de compatibilité.
- Aucun appel au fournisseur d'embeddings n'est effectué lorsqu'aucun candidat déterministe n'a été trouvé. Seules les annonces présentes dans les suggestions sont encodées.
- Contrôles renforcés des indices, valeurs et dimensions des vecteurs.
- Le fournisseur reste désactivé sans configuration explicite. Le reclassement ne crée pas de nouvelles correspondances : il classe uniquement les candidats du moteur déterministe.


## TROC 3.146.0 — découverte conceptuelle SWAP
- Ajout d'une découverte sémantique de candidats qui peut fonctionner même lorsque le filtre lexical ne trouve aucun candidat.
- Le moteur compare le besoin de chaque participant à l'offre d'un autre et détecte les échanges directs ainsi que les cycles de 3 à 8 participants.
- Garde-fous : annonces publiées, mode EXCHANGE uniquement, propriétaires distincts, seuil sémantique minimal de 0,72 (borné côté serveur), consentement obligatoire et plafond de 120 annonces par recherche IA.
- Le résultat déterministe est conservé en complément des candidats sémantiques. Le fournisseur reste optionnel ; sans configuration, aucune découverte IA n'est exécutée.
- Une similarité d'embeddings reste une suggestion, pas une preuve de valeur, de disponibilité réelle ou d'accord entre membres.


## TROC 3.147.0 — robustesse des chaînes SWAP
- Exploration sémantique bornée : 5 000 extensions de chemins par défaut et 12 voisins par annonce, avec plafonds configurables.
- Score de chaîne pondéré à 70 % par le maillon le plus faible et 30 % par la moyenne des liens.
- Les ordres de circulation distincts ne sont plus dédupliqués à tort.
- La réponse HTTP indique `pathExpansions` et `searchTruncated`.
- Validation : voir le journal de validation de la version 3.149.0.

## TROC 3.148.0 — équilibre du pool de découverte SWAP
- Le texte de l'offre sémantique inclut désormais `offerDescription`, séparément du texte de besoin.
- Le pool IA est plafonné à 120 annonces par défaut et réserve au maximum un tiers aux annonces du compte connecté ; les autres places restent disponibles aux annonces des autres membres.
- La réponse expose `candidatePoolLimit`, `candidatePoolTruncated`, `selectedOwnListings` et `selectedOtherListings` pour rendre visible l'échantillonnage.
- Les recherches directes et circulaires utilisent exclusivement les annonces effectivement encodées dans le pool borné.


## TROC 3.149.0 — réduction des faux positifs de découverte SWAP
- La découverte sémantique n'utilise plus la description générale comme besoin implicite.
- Une annonce doit comporter au moins un champ de recherche explicite pour participer à la découverte IA.
- Les annonces sans besoin explicite restent accessibles au moteur déterministe ; elles sont simplement exclues de la découverte conceptuelle.
- La réponse expose `excludedWithoutExplicitNeed` pour rendre ce filtrage visible.
- Compatibilité ascendante : les anciennes descriptions sont acceptées lorsqu’elles commencent par une formule explicite (« Je cherche », « Je recherche », « Je souhaite », « J’aimerais », « Besoin de », « Looking for »).
- Les suggestions restent non engageantes et soumises au consentement de chaque participant.


## TROC 3.150.0 — transparence directionnelle SWAP
- Les suggestions sémantiques directes exposent les deux scores directionnels et le score du lien le plus faible.
- Les chaînes circulaires exposent chaque transition (annonce source, annonce cible, score) dans leur ordre de parcours.
- Ces données sont explicatives et ne remplacent jamais l'accord individuel des participants.
- Les préférences persistantes et les refus explicites des membres ne sont pas encore modélisés dans une entité dédiée ; ils ne doivent pas être simulés par des filtres temporaires côté serveur.


## TROC 3.152.0 — retours membres SWAP

- Retours privés par utilisateur/annonce : `INTERESTED`, `NOT_INTERESTED`, `HIDE_LISTING`.
- Route POST authentifiée pour enregistrer, DELETE pour retirer.
- Les annonces masquées disparaissent des suggestions du membre ; intérêt +8, non-intérêt -20 sur le score, borné de 0 à 100.
- Persistance PostgreSQL via migration `033_swap_member_feedback.sql`; mémoire pour tests/développement.
- À valider : exécution réelle de la migration sur PostgreSQL et raccordement de contrôles interactifs dans les clients web/mobile.

## 3.152.0 — interface des préférences SWAP
Les suggestions Web et Flutter proposent désormais les trois réactions individuelles par annonce. Les réactions sont persistées via l'API existante. La suppression est disponible dans le client API mobile mais pas encore exposée par un bouton. Compilation Flutter native non exécutée dans cet environnement.


## TROC 3.154.0 — affichage et retrait des préférences SWAP
- La réponse `/api/v1/swaps/matches` ajoute `memberFeedback` à chaque détail d'annonce, à partir du feedback privé du membre authentifié.
- Web et Flutter affichent la préférence déjà enregistrée et permettent de l'annuler via DELETE.
- Les annonces masquées restent exclues tant que le membre n'a pas annulé son choix ; un espace dédié les liste et permet de les réafficher ; l'actualisation/reconnexion relit l'état persistant.
- Les choix restent individuels ; aucun consentement d'échange n'est donné par une réaction.
- Flutter SDK et PostgreSQL réel restent à valider dans un environnement adapté.


## TROC 3.154.0 — personnalisation SWAP dans le temps

Les retours INTERESTED et NOT_INTERESTED sont pondérés avec une demi-vie de 30 jours. HIDE_LISTING reste une exclusion explicite persistante. Le classement expose feedbackAdjustment et feedbackHalfLifeDays. Tests dédiés dans tests/swap-feedback-ranking.test.mjs.


## TROC 3.155.0 — diversité de présentation SWAP
- Réordonnancement doux des suggestions directes et des chaînes pour réduire la répétition des mêmes participants dans une réponse.
- Aucun candidat n'est supprimé et aucun score de compatibilité n'est altéré ; les métadonnées `diversityRank`, `diversityPenalty` et `diversityPolicy` rendent le traitement visible.
- Le calcul des préférences est stabilisé sur l'horodatage `checkedAt` commun à la réponse et utilise un index des retours pour éviter une recherche répétée.
- Tests dédiés : `tests/swap-diversity.test.mjs`. Validation native Flutter et PostgreSQL réel toujours à effectuer dans leurs environnements.


## TROC 3.157.0 — bassin sémantique élargi
- Découverte sémantique plafonnée à 240 annonces au lieu de 120.
- Sélection des annonces des autres membres par tours successifs et par propriétaire, afin d'éviter qu'un membre ayant de nombreuses annonces monopolise le bassin.
- Collecte déterministe générale maintenue à 500 annonces ; plafonds d'expansion DFS et de voisins inchangés.
- Fournisseur IA toujours facultatif ; sans configuration, moteur déterministe conservé.


## TROC 3.157.0 — alternatives de chaînes et diagnostic du maillon faible
- Sélection des voisins sémantiques : un meilleur voisin par membre avant de remplir le plafond, afin de préserver les chemins alternatifs entre personnes distinctes.
- Métadonnée `weakestLink` ajoutée aux chaînes circulaires et aux échanges directs, avec `fromListingId`, `toListingId` et `score`.
- Le moteur reste une découverte de candidats : aucun échange n’est créé ni accepté automatiquement. Les chaînes restent soumises au consentement de chaque participant.


## TROC 3.160.0 — qualité et robustesse des chaînes SWAP
- Scores directionnels par transition sur échanges directs et chaînes circulaires ; diagnostic `weakestLinkScore` et `weakestLink`.
- Classement circulaire pondéré : 70 % maillon faible, 30 % moyenne des transitions.
- Préservation des cycles orientés alternatifs ; une permutation inverse n'est plus fusionnée avec une autre boucle.
- Exploration déterministe plafonnée par défaut à 5 000 extensions et 12 voisins par annonce ; métadonnées `pathExpansions`, `searchTruncated`, `expansionLimit`, `neighborLimit`.
- En mode hybride, les compteurs de troncature déterministes restent visibles sous `deterministicPathExpansions` et `deterministicSearchTruncated`.

### Compléments TROC 3.160.0 — détails SWAP homogènes et mesure exacte du pool
- Les détails de chaque annonce dans une chaîne circulaire comprennent maintenant `memberFeedback`, `lastUpdatedAt`, `ageDays` et `freshness`, comme les suggestions directes.
- La route SWAP sonde une annonce supplémentaire lorsque le pool atteint 500 entrées. `listingPoolTruncated` est vrai uniquement si une annonce supplémentaire existe.
- Cette sonde n'ajoute pas la 501e annonce au calcul ; le plafond de matching reste 500.
- Les suggestions ne constituent toujours pas une réservation : la disponibilité doit être revalidée au moment de la proposition.

## TROC 3.160.0 — réciprocité et intégrité du graphe SWAP

Cette version renforce les trois chantiers SWAP :
- Correspondance directe : les deux directions doivent atteindre le seuil minimal ; une offre qui répond au besoin d'un membre sans satisfaire le besoin de l'autre n'est plus affichée comme échange direct.
- Graphe : les annonces sans identifiant texte non vide et les identifiants dupliqués sont écartés avant la construction des nœuds, aussi bien dans le moteur déterministe que dans la découverte sémantique.
- Chaînes et IA : les règles de fermeture exacte, d'unicité des participants, de bornage de recherche et de consentement restent en place ; le fournisseur d'embeddings reste optionnel.

Validation de cette version : 485 tests au total, 472 réussis, 12 ignorés et 1 échec sur le contrat d'alignement de version avant mise à jour du client Flutter et des contrôles de version. Les tests ciblés SWAP passent ensuite à 42/42. La validation complète doit être relancée après la mise à jour de version et du manifeste.

Validation finale confirmée pour 3.160.0 : `npm test` = 485 tests, 473 réussis, 0 échec, 12 ignorés ; `npm run check` réussi ; manifeste de livraison = 226 fichiers, aucun fichier manquant/ajouté/modifié après génération. Les tests PostgreSQL en environnement réel et la compilation Flutter/Android ne sont pas certifiés par cette exécution.


## TROC 3.161.0 — confidentialité des entrées IA et réduction des appels

- Nettoyage des textes d'offre et de besoin avant envoi au fournisseur d'embeddings : URL, e-mails et numéros de téléphone détectables supprimés.
- Limitation des textes pour contrôler la taille des requêtes et le coût du fournisseur.
- Déduplication des textes identiques dans une recherche, avec restitution des vecteurs dans l'ordre attendu par le graphe.
- Tests ciblés : confidentialité des textes transmis et déduplication.
- Le fournisseur reste désactivé sans configuration explicite ; aucune IA externe n'est déclarée active par défaut.


## TROC 3.163.0 — intention réciproque et faux positifs SWAP

- Test de non-régression ajouté pour le cas où une offre correspond au besoin d'un membre, mais où le besoin inverse n'est pas satisfait : aucun échange direct ni chaîne n'est alors proposé pour deux participants.
- La règle de découverte est explicitement documentée : annonces publiées en mode EXCHANGE, offre exploitable, besoin explicite, compatibilité dans chaque direction et consentement ultérieur de chaque membre.
- Aucun mécanisme de paiement, jeton ou crédit n'est introduit ; l'IA ne fait que suggérer des pistes.
- Validation ciblée du fournisseur sémantique : 29/29 tests réussis. Validation complète de cette version à effectuer avant archivage final.


## TROC 3.164.0 — intégration SWAP sémantique vérifiée

- Un test HTTP de bout en bout couvre désormais une découverte IA conceptuelle sans chevauchement lexical entre les mots de l'offre et du besoin.
- Il confirme la compatibilité réciproque, l'exposition de la suggestion sémantique, le consentement requis et l'absence de création automatique d'un échange.
- Le test injecte un fournisseur d'embeddings simulé. Le fournisseur externe reste désactivé tant que `TROC_EMBEDDINGS_URL` et `TROC_EMBEDDINGS_API_KEY` ne sont pas configurés.
- La validation de ce jalon ne constitue pas une validation de la qualité d'un modèle distant, de PostgreSQL réel, du build Flutter ni d'un déploiement.


## Mise à jour de référence — TROC 3.166.0

- Le moteur SWAP déterministe a maintenant un test explicite d’une chaîne circulaire de huit participants distincts, avec fermeture sur l’annonce de départ.
- Le résultat de `findSwapMatches` expose `maxChainSize` en métadonnées, en plus de `pathExpansions`, `searchTruncated`, `expansionLimit` et `neighborLimit`.
- Le test SWAP ciblé passe ; cela ne valide ni PostgreSQL réel, ni application mobile compilée, ni fournisseur IA externe en production.

## Mise à jour 3.172.0 — entrée mobile et création de compte
- Suppression de l'URL fictive `https://api.example.com` préremplie dans l'application Android.
- L'adresse du serveur peut être injectée à la compilation avec `TROC_API_URL` ou renseignée après le déploiement réel du serveur.
- Ajout d'un parcours de création de compte dans l'écran d'entrée mobile : confirmation du mot de passe, contrôle minimum de longueur côté client, appel de l'API d'inscription existante puis connexion.
- Ajout de messages utilisateur en français pour les principales erreurs d'inscription.
- Limite importante inchangée : aucun serveur public TROC n'est encore déployé ; l'écran mobile ne peut donc pas encore connecter de vrais utilisateurs tant que l'API n'a pas d'adresse HTTPS opérationnelle.
