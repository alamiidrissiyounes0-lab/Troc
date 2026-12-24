# Protocole de continuité et de sauvegarde TROC

Ce protocole évite de dépendre de la mémoire d'une conversation.

## Les quatre éléments à conserver
1. **Archive versionnée** : conserver chaque `TROC_X.Y.zip` sans écraser les versions précédentes.
2. **État de référence** : `docs/PROJECT_STATE.md` décrit les décisions produit, l'architecture, les limites et la prochaine étape.
3. **Registre de validation** : `docs/VALIDATION_LEDGER.md` garde les tests exécutés, résultats, limites et validations non réalisées.
4. **Manifeste d'intégrité** : `RELEASE_MANIFEST.json` contient la taille et l'empreinte SHA-256 de chaque fichier du paquet.

## Vérifier une archive après téléchargement ou copie
Dans le dossier du projet :

```bash
npm install
npm run release:verify
npm test
npm run check
```

Le contrôle du manifeste détecte les fichiers modifiés, manquants ou ajoutés depuis la création du manifeste. Il ne remplace pas les tests logiciels.

## Créer le manifeste d'une nouvelle version
Après les modifications, les tests et la mise à jour du registre :

```bash
npm run release:manifest
npm run release:verify
```

Le manifeste est créé à la racine du projet. Pour produire une archive, inclure le manifeste et tous les fichiers suivis, mais exclure `.git` et `node_modules`.

## Sauvegarde indépendante recommandée
Garder au minimum deux copies :
- une archive dans la bibliothèque de fichiers ChatGPT ou un stockage privé contrôlé par le propriétaire ;
- une copie locale ou sur un espace cloud privé dont le propriétaire contrôle les accès.

À terme, utiliser un dépôt Git privé appartenant au propriétaire, avec un tag immuable par version (`v3.4.0`, `v3.5.0`, etc.). Ne jamais publier les fichiers `.env`, mots de passe, clés API, certificats privés, sauvegardes de données réelles ou informations personnelles.

## Reprise dans une nouvelle conversation
Transmettre l'archive la plus récente et demander de lire, dans cet ordre :
1. `docs/PROJECT_STATE.md` ;
2. `docs/PROJECT_CONTINUITY.md` ;
3. `docs/VALIDATION_LEDGER.md` ;
4. le `README.md` et les documents métier liés à la tâche suivante.

La nouvelle session doit vérifier le manifeste avant modification, reprendre le dernier jalon validé, ne pas réécrire les fonctions inchangées et ajouter tout résultat nouveau au registre. Elle doit distinguer tests unitaires, tests simulés, intégration réelle et production.

## Règle anti-perte
Ne jamais considérer une réponse de chat comme l'unique exemplaire du code. Une version n'est considérée comme sauvegardée que lorsque l'archive ZIP existe, que son intégrité est contrôlée et qu'une seconde copie indépendante est conservée.

## Contrôle supplémentaire du paquet
À chaque livraison, vérifier également que le nom du dossier racine dans l’archive correspond exactement à la version annoncée (`TROC_X.Y/`), que `package.json` porte la même version et que `/health` renvoie cette version. La version 3.6 ajoute un test automatisé pour ce dernier point.


## Contrôle de cohérence de version
À chaque reprise, comparer obligatoirement : nom de l'archive, nom du dossier racine interne, `package.json.version` et version renvoyée par `/health`. Ils doivent correspondre au même numéro de version. Si un seul diffère, corriger avant de poursuivre et consigner l'anomalie dans le registre.


### Reprise après TROC 3.10
Base : TROC 3.10.0. Lire `PROJECT_STATE.md`, `VALIDATION_LEDGER.md` et `README.md`. Profils : endpoints `GET/PUT /api/v1/profile` et `GET /api/v1/profiles/:userId`. Les profils privés ne sont visibles que par leur propriétaire. Prochaine priorité : validation PostgreSQL réelle sur base jetable, puis intégration frontends. Ne pas déclarer ces étapes réalisées avant exécution.


### Mise à jour 3.11
- Endpoint public des annonces d'un profil : `GET /api/v1/profiles/:userId/listings`.
- Le profil doit être visible par le visiteur ; les profils privés restent masqués (404).
- La route ne renvoie que les annonces publiées appartenant à ce membre, jamais les brouillons ou annonces non publiées. Pagination maximale : 50.
- Tests mémoire et SQL simulé ajoutés ; PostgreSQL réel non validé.
- Reprise : poursuivre vers le parcours de consultation détaillée d'annonce et l'interface web, sans présenter l'application comme terminée.

### Mise à jour 3.12
- Route de détail public `GET /api/v1/listings/:listingId` ajoutée.
- Seules les annonces publiées sont consultables ; profil propriétaire privé masqué.
- Tests ajoutés sur la route HTTP et le contrat SQL.

- Base de code actuelle à reprendre : TROC 3.12.0. Suite complète 94/94, contrôle syntaxique et manifeste 65 fichiers vérifiés.


### Mise à jour 3.13
- Base de référence : TROC 3.13.0.
- Fondation photo : types JPEG/PNG/WebP, limite 8 Mio, 8 photos par annonce, modération PENDING/APPROVED/REJECTED ; affichage conditionné à annonce publiée + photo approuvée.
- Migration 011 ajoutée. Pas encore d'upload réel ni de fournisseur de stockage ; ne pas présenter cette fondation comme une galerie photo opérationnelle.
- Reprendre depuis l'archive TROC_3.13.zip ; exécuter `npm test`, `npm run check`, `npm run release:verify`.


### Version 3.14
La base 3.14 ajoute un service de stockage photo privé local (UUID, signature binaire, limites de taille, clés de stockage non manipulables). Il s'agit d'un socle technique uniquement : aucun endpoint HTTP d'upload, aucune liaison SQL et aucun stockage objet externe ne sont encore raccordés. Prochaine étape : tests d'intégration et contrat de métadonnées photo, puis raccordement contrôlé au workflow d'annonce.

### Mise à jour 3.15
- Base de livraison : TROC 3.15.0, issue du socle de stockage privé 3.14.0.
- Ajout upload binaire authentifié sur `/api/v1/listings/:id/photos`, suppression propriétaire et lecture publique conditionnée à `APPROVED` + annonce `PUBLISHED`.
- Adaptateurs mémoire/PostgreSQL enrichis ; migration 012 pour position unique et plafond de huit photos.
- Les fichiers sont stockés localement via `PHOTO_STORAGE_ROOT` (défaut `./var/private-photos`) ; prévoir un volume persistant et des sauvegardes avant tout déploiement.
- Les photos restent en attente de modération ; aucun outil de validation administrative n'est encore fourni.
- Reprise suivante : modération des photos, traitement image (redimensionnement/EXIF), puis interface web. PostgreSQL réel reste à valider.

TROC 3.16 : reprendre sur la modération photo administrateur (migration 013, rôle ADMIN attribué uniquement hors API, file pending, approbation/rejet avec audit). Vérifier le journal VALIDATION_LEDGER.md et ne pas prétendre à une validation PostgreSQL réelle.


### TROC 3.17 — sécurité communautaire
Base actuelle : 3.17.0. Migration 014, signalements privés (annonce/membre), revue admin avec audit, blocages membres (création/retrait/liste). API : `POST /api/v1/reports`, `GET /api/v1/admin/reports`, `PATCH /api/v1/admin/reports/:id`, `GET /api/v1/blocks`, `POST/DELETE /api/v1/blocks/:userId`. Les blocages ne sont pas encore appliqués aux workflows d'échange ou à la messagerie ; ils constituent actuellement un état relationnel consultable par le backend. Reprendre depuis TROC_3.17.zip. Vérifier `VALIDATION_LEDGER.md` avant de relancer les tests.


### TROC 3.18 — blocages appliqués aux échanges
Base actuelle : 3.18.0. Les propositions directes/circulaires vérifient les blocages entre toutes les paires de participants ; les révisions, consentements et démarrages sont également bloqués si une relation de blocage existe. Le contrôle PostgreSQL est dans la transaction. Le déblocage autorise une nouvelle proposition. La messagerie a été ajoutée au jalon 3.29 et n'est donc pas protégée à ce jalon. PostgreSQL réel non exécuté. Reprendre depuis TROC_3.18.zip et consulter VALIDATION_LEDGER.md.


### TROC 3.19 — sérialisation des blocages
Base actuelle : 3.19.0. Le blocage/déblocage et les opérations d'échange utilisent un verrou consultatif transactionnel partagé par paire de membres, avec ordre déterministe pour éviter les interblocages entre paires. La suite et les contrats SQL doivent être relus ; PostgreSQL réel n'est toujours pas exécuté. Reprendre depuis TROC_3.19.zip.

### TROC 3.20 — diagnostic de l'état des migrations
Base actuelle : 3.20.0. Nouveau `npm run db:status` : diagnostic strictement en lecture seule du registre des migrations PostgreSQL, avec détection des migrations en attente, checksum divergents et versions inconnues dans la base. Le diagnostic n'applique rien. PostgreSQL réel reste à valider ; exécuter cette commande uniquement avec un `DATABASE_URL` vers la base voulue, après vérification de l'environnement.


### TROC 3.21 — harnais d'intégration PostgreSQL
Base actuelle : 3.21.0. Nouveau `npm run test:postgres` exige `TROC_TEST_DATABASE_URL` vers une base dédiée dont le nom contient `test`. Le script refuse les noms de base non conformes avant d'appeler les migrations. Scénarios live : 15 migrations enregistrées, concurrence des revendications d'annonce, rollback transactionnel de réservation. Les tests live sont ignorés dans `npm test` sans variable dédiée. Aucun PostgreSQL réel n'était disponible ici : ils n'ont pas été exécutés. Ne jamais utiliser une base de production pour ce harnais.

### TROC 3.22 — premier client web
Base de référence : 3.22.0. Dossier `web/` : client responsive HTML/CSS/JS natif pour accueil, recherche d'annonces, inscription, connexion et publication. Les routes utilisées existent dans l'API. Le client suppose une même origine HTTPS et cookie de session HTTP-only. Le serveur ne sert pas les fichiers web automatiquement ; hébergement statique ou reverse proxy à configurer. Ne pas prétendre à une application web finalisée ni à un déploiement. Applications mobiles, messagerie, workflow d'échange visuel, modération visuelle, intégration photo navigateur et validation réelle restent à faire.


## Mise à jour 3.23.0
Interface web enrichie d'un espace personnel (lecture/édition du profil, visibilité publique/privée et déconnexion). Tests du client web renforcés. Les tests réels PostgreSQL et le déploiement restent à effectuer.

### TROC 3.24 — détail annonce et profil public
Base actuelle : 3.24.0. Le client web ouvre le détail d'une annonce publiée via l'API, puis le profil public du propriétaire et ses annonces publiées. La visibilité privée est appliquée côté serveur et les contenus API sont rendus via `textContent`, sans `innerHTML`. Tests de la version : 132 réussis, 0 échec, 3 tests PostgreSQL live ignorés faute de base dédiée. Le navigateur réel, PostgreSQL réel, hébergement HTTPS, workflow d'échange visuel, messagerie et applications mobiles restent à faire. Reprendre depuis TROC_3.24.zip et relire `PROJECT_STATE.md`, `PROJECT_CONTINUITY.md` et `VALIDATION_LEDGER.md`.

### TROC 3.25 — première proposition d'échange web
Base actuelle : 3.25.0. Le membre connecté peut, depuis le détail d'une annonce d'un autre membre, choisir une de ses annonces publiées puis créer une proposition directe. Nouvelle route authentifiée `GET /api/v1/my/listings` ; création via `POST /api/v1/exchanges`. L'API/workflow serveur reste responsable des validations et des revendications exclusives. L'autre membre doit encore consentir individuellement. Cette étape ne fournit pas encore de boîte de réception des propositions, de page de suivi, de messagerie, ni d'interface de consentement/révision. Les tests navigateur et PostgreSQL live ne sont pas réalisés. Reprendre depuis TROC_3.25.zip et relire les trois documents d'état/continuité/validation.
Validation version 3.25.0 : 134 tests réussis, 0 échec, 3 tests PostgreSQL live ignorés ; `npm run check` réussi ; manifeste de 88 fichiers sans différence. Ne pas confondre ces tests automatisés avec un test navigateur ou PostgreSQL réel.


## Version 3.26.0

Current release: 3.26.0. Includes member-scoped exchange inbox, consent/cancel/start/confirm-completion controls, PostgreSQL and memory list adapters. 135 passed, 3 live PostgreSQL tests skipped. Next: improve negotiation revision UI, exchange detail/history, notification delivery and browser/PostgreSQL validation.


## Version 3.27.0 — négociation web enrichie
La boîte « Mes échanges » affiche désormais le nombre de consentements et l’état individuel de chaque participant. Chaque carte donne accès à l’historique des versions des conditions et à un formulaire de révision des conditions textuelles. Une révision utilise `PUT /api/v1/exchanges/:id/revision` ; elle ne modifie pas la liste des participants et les consentements antérieurs sont réinitialisés côté workflow. L’historique est lu via `GET /api/v1/exchanges/:id/terms-history`. Les contenus restent rendus sans `innerHTML`. Limites : cette interface ne permet pas encore de remplacer les annonces proposées dans une révision ; pas de test navigateur réel ni PostgreSQL live à ce stade.


## Version 3.28.0 — révision des annonces proposées
- L’interface de négociation permet de remplacer l’annonce du participant connecté dans une révision.
- Les annonces proposées par les autres participants sont conservées ; le serveur vérifie toujours la validité de l’ensemble.
- La modification passe par `PUT /api/v1/exchanges/:id/revision`; les consentements sont réinitialisés par le workflow.
- Test de contrat client ajouté. Les tests navigateur et PostgreSQL réel restent à effectuer.

### TROC 3.29.0 — messagerie privée par échange
Avancement global estimé : **36 %** (35 % au jalon précédent).
Base de reprise : TROC 3.29.0. Migration `015_exchange_messaging.sql` crée `exchange_messages`, avec clé étrangère composite vers `exchange_participants`, contrainte de texte non vide (1–4 000 caractères) et index de chronologie. Adaptateurs mémoire et PostgreSQL ajoutés. Routes authentifiées : `GET /api/v1/exchanges/:id/messages?beforeId=&limit=` et `POST /api/v1/exchanges/:id/messages` avec `{ "body": "..." }`. Seuls les participants peuvent lire/écrire ; l'envoi est interdit après clôture/refus/annulation ; les blocages interdisent l'envoi. L'UI web a un panneau de conversation par échange. Pas de WebSocket, accusés de lecture ni notifications push connectées. Les messages sont conservés en lecture seule après clôture. Tests PostgreSQL live et navigateur réel restent à exécuter. Vérifier le journal de validation avant toute reprise.


## TROC 3.30.0 — notifications privées de nouveaux messages
- Chaque message envoyé déclenche une entrée `EXCHANGE_MESSAGE` dans l'outbox pour chacun des autres participants de l'échange ; l'expéditeur ne reçoit pas sa propre notification.
- Le payload ne contient ni le texte du message ni son contenu privé : uniquement `exchangeId`, `messageId` et `senderUserId`.
- PostgreSQL : insertion du message et fan-out de l'outbox dans la même transaction ; si l'outbox échoue, l'envoi du message est annulé aussi.
- Adaptateur mémoire aligné pour le développement et les tests.
- Cette version prépare la livraison par un fournisseur, mais n'en connecte aucun : pas de push FCM/APNs/Web Push, pas de temps réel ni d'accusés de lecture.


### TROC 3.30.0 — notifications de messages
Base de reprise : TROC 3.30.0. L'envoi d'un message privé crée une notification `EXCHANGE_MESSAGE` pour chaque participant autre que l'expéditeur. Le payload contient uniquement les identifiants d'échange, message et expéditeur ; aucun texte privé. L'écriture du message et le fan-out de l'outbox sont atomiques en PostgreSQL. Les fournisseurs FCM/APNs/Web Push ne sont pas encore raccordés ; pas de livraison push effective. `npm test` : 146 passés, 0 échec, 4 ignorés ; `npm run check` réussi. Prochaine étape recommandée : définir un contrat de livraison multi-fournisseur et un worker avec fournisseur simulé avant raccordement réel.


## TROC 3.31.0 — worker de livraison des notifications
- Ajout d'un worker d'outbox qui réclame les notifications avec lease, appelle un fournisseur injecté, marque les succès SENT et planifie les échecs en RETRY/DEAD via le repository PostgreSQL existant.
- Ajout d'un adaptateur HTTP générique configurable uniquement par `NOTIFICATION_DELIVERY_URL` (HTTPS obligatoire), avec clé d'idempotence basée sur l'identifiant outbox, timeout et payload sans contenu du message privé.
- Activation facultative au démarrage : nécessite PostgreSQL et URL de passerelle explicitement configurée ; sans configuration, aucun envoi n'est revendiqué. Arrêt des workers sur SIGTERM/SIGINT.
- Limite : ce n'est pas encore un connecteur FCM/APNs/Web Push natif. La passerelle doit être fournie et testée séparément. Sémantique at-least-once : un doublon reste possible après acceptation distante suivie d'un crash avant marquage SENT ; la passerelle doit respecter `Idempotency-Key`.

## TROC 3.33.0 — accusés de lecture

Base de reprise : 3.33.0. La migration 016 ajoute `exchange_message_reads` avec unicité (message, lecteur), FK composites vers message et participant du même échange. Routes : POST `/api/v1/exchanges/:id/messages/read` pour marquer jusqu'à 100 messages entrants ; GET `/api/v1/exchanges/:id/messages/:messageId/reads` pour que l'expéditeur consulte les lecteurs. Le client web marque les messages entrants visibles comme lus au chargement. Les adaptateurs mémoire/PostgreSQL et tests sont inclus. Résultats : 154 pass, 0 fail, 4 skipped (PostgreSQL live non configuré) ; `npm run check` réussi. La migration n'a pas été exécutée sur un PostgreSQL réel et aucun test navigateur réel n'a été fait.

## Reprise après TROC 3.33.0
- Flux privé SSE `GET /api/v1/exchanges/:id/messages/events`, authentification par session ou bearer et contrôle d'appartenance.
- PostgreSQL `LISTEN/NOTIFY` sur `troc_exchange_messages`, événement publié dans la transaction d'envoi ; connexion dédiée par abonné.
- Payload temps réel limité à `exchangeId`, `messageId`, `senderUserId` ; aucun corps de message.
- Adaptateur mémoire compatible ; interface web rafraîchit la conversation sur événement.
- À valider ensuite : tests réels PostgreSQL avec deux connexions, test navigateur réel/EventSource, reconnexion et reprise via historique, limites de connexions SSE et stratégie de diffusion multi-instance.


## Reprise après TROC 3.33.1

La dernière archive 3.33.0 a été récupérée depuis la bibliothèque et inspectée. Une anomalie a été confirmée dans `tests/postgres-live.integration.test.mjs` : l'intitulé annonçait 16 migrations mais l'assertion attendait 15. Correction en 3.33.1 : attente de 16, package et `/health` en 3.33.1. La suite locale reste basée sur Node/tests/mocks ; PostgreSQL réel n'est pas installé/disponible dans l'environnement de travail. Ne pas déclarer la base validée avant exécution avec une vraie `TROC_TEST_DATABASE_URL`.

### Procédure de validation PostgreSQL (mise à jour 3.33.1)
Consulter `docs/POSTGRESQL_VALIDATION_RUNBOOK.md` avant le premier test sur moteur réel. Il décrit une instance Compose isolée `troc_test`, l'usage de `TROC_TEST_DATABASE_URL`, les quatre scénarios live actuels et la conservation des preuves. Ne jamais lancer le runner sur une base utile : il applique les migrations et crée/supprime des fixtures. SSE, accusés de lecture réels et fournisseur push restent hors du périmètre live actuel.

## Reprise après TROC 3.34.0
La version 3.34.0 ajoute un cinquième test PostgreSQL live couvrant la souscription `LISTEN/NOTIFY` sur connexion dédiée, la notification après commit, l'outbox sans corps de message, les accusés de lecture persistants/idempotents et les droits de lecture des reçus. Le test reste ignoré si `TROC_TEST_DATABASE_URL` n'est pas fournie. La reprise automatique SSE après coupure et la livraison fournisseur externe restent hors périmètre. Vérifier les résultats de `npm test`, `npm run check`, `npm run release:manifest` et `npm run release:verify` avant de considérer l'archive prête.


### Résultats de la livraison 3.34.0
`npm test` : 161 tests, 156 passés, 0 échec, 5 ignorés (intégrations PostgreSQL live sans base dédiée). `npm run check` réussi. Manifeste de 96 fichiers vérifié sans différence. Les binaires `docker`, `podman`, `psql`, `postgres` et `initdb` sont absents de l'environnement. Ne pas assimiler ces contrôles locaux à une validation PostgreSQL réelle.


## Reprise après TROC 3.35.0
La messagerie web conserve désormais `EventSource` pendant les événements, et relit l'historique REST à l'ouverture/reconnexion et à la réception d'événements. La reconnexion native du navigateur est utilisée ; le fil REST demeure la source de vérité pour récupérer les messages manqués et éviter les doublons d'affichage. Vérifier les résultats de la suite et du manifeste. La validation en navigateur réel, les coupures réseau contrôlées, PostgreSQL réel et la livraison push externe restent à effectuer dans un environnement dédié.

### Résultats de la livraison 3.35.0
`npm test` : 162 tests, 157 passés, 0 échec, 5 ignorés (tests PostgreSQL live sans base dédiée). `npm run check` et contrôles syntaxiques web/API réussis. Manifeste : 96 fichiers, aucune différence. Le navigateur réel, les coupures réseau réelles et PostgreSQL réel ne sont pas validés dans cet environnement.


## Reprise après TROC 3.36.0
Le service d'authentification limite désormais les échecs de connexion par e-mail normalisé + adresse réseau : 8 échecs sur 15 minutes, réponse HTTP 429 et `Retry-After`, remise à zéro après succès. Implémentation actuelle en mémoire par processus uniquement ; elle ne protège pas de façon coordonnée un déploiement multi-instance et doit être remplacée par un stockage partagé atomique avant montée en charge. Les tests couvrent le service et la route HTTP. Vérifier `npm test`, `npm run check`, le manifeste et l'archive. PostgreSQL réel, navigateur réel et test de charge non exécutés.


## Reprise après TROC 3.37.0
La route `POST /api/v1/auth/logout-all` révoque toutes les sessions actives du compte authentifié. La recherche de session PostgreSQL exige désormais aussi `account_status='ACTIVE'`, et l'adaptateur mémoire applique le même filtre. La migration 010 révoque déjà les sessions lors d'un changement vers un statut inactif ; le filtre de lecture fournit une défense supplémentaire. Tests HTTP mémoire et contrat SQL statique ajoutés. Prochaine étape : traiter la protection CSRF de manière explicite pour l'authentification par cookie, puis étudier une gestion des sessions/appareils (liste, dates, révocation ciblée) sans exposer de jetons.


## Reprise après TROC 3.38.0
L'API bloque désormais les opérations mutantes authentifiées par cookie si l'en-tête Origin manque ou ne correspond pas à l'hôte de la requête ; `Sec-Fetch-Site`, lorsqu'il est présent, doit être `same-origin`. Les clients Bearer ne sont pas soumis à ce contrôle. Tests HTTP ciblés ajoutés. À la prochaine étape, examiner la gestion des sessions par appareil (métadonnées minimales, liste des sessions sans jetons, révocation ciblée), puis préparer un test navigateur réel et une politique d'origine explicite adaptée au proxy de production. Ne pas déclarer CSRF totalement audité ni production sécurisée.


## Reprise après TROC 3.39.0
- Gestion minimale des sessions par appareil : liste des sessions actives (identifiant opaque UUID, dates de création et d'expiration) et révocation ciblée par propriétaire. Aucun user-agent ou adresse IP n'est stocké ni exposé.
- La révocation ciblée vérifie simultanément l'identifiant de compte et l'UUID de session. Les secrets de session ne sont jamais retournés.
- Tests mémoire et HTTP ajoutés ; validation PostgreSQL réelle et navigateur non effectuée.


## Reprise après TROC 3.40.0
- Changement de mot de passe via POST /api/v1/auth/change-password ; vérifie l'ancien mot de passe, applique la politique existante et révoque toutes les sessions. Reconnexion obligatoire.
- Prochaine étape : conception du flux de récupération de compte avec jetons aléatoires à usage unique, stockage uniquement du digest, expiration courte, invalidation atomique et fournisseur e-mail vérifié. Ne pas implémenter de récupération sans canal de livraison et vérification d'adresse.


## Reprise après TROC 3.41.0
- Durcissement du changement de mot de passe contre les demandes concurrentes : le dépôt ne met à jour le hash que si l'ancien hash correspond toujours à celui qui vient d'être vérifié. La révocation des sessions intervient uniquement si cette mise à jour conditionnelle réussit, dans la même transaction PostgreSQL.
- Le résultat concurrent est explicite (`PASSWORD_CHANGE_CONFLICT`) ; le client peut inviter l'utilisateur à recommencer avec son mot de passe actuel.
- Tests ciblés ajoutés : course concurrente sur adaptateur mémoire et contrat SQL PostgreSQL. Ces tests ne remplacent pas un test PostgreSQL réel.
- Prochaine étape : continuer la récupération de compte uniquement avec une vraie stratégie de vérification d'adresse et un fournisseur e-mail configuré ; ne jamais renvoyer le jeton de réinitialisation dans une réponse API de production.


## Reprise après TROC 3.42.0
- Le changement de mot de passe dispose maintenant d'un limiteur distinct du login : 5 échecs par compte + source réseau sur 15 minutes par défaut, réponse HTTP 429 et en-tête `Retry-After`.
- Le compteur est remis à zéro après un changement réussi ; les mots de passe incorrects et conflits concurrents comptent comme échecs.
- Limite explicite : stockage en mémoire dans un processus. Ne pas considérer cette protection suffisante pour plusieurs instances ou un déploiement public sans limiteur partagé atomique et stratégie de confiance proxy/IP.
- Tests ciblés : authentification, route HTTP et contrat SQL. Pour la suite, traiter la récupération de compte uniquement après vérification d'adresse et raccordement réel d'un fournisseur d'e-mail ; ne pas exposer de jeton de récupération en API.

## Reprise après TROC 3.43.0
- Ajout d'un second limiteur de changement de mot de passe, global par compte et indépendant de l'adresse réseau : 10 échecs / 15 minutes par défaut, en complément du plafond par source (5 / 15 minutes).
- Un test vérifie qu'un utilisateur ne peut pas contourner le plafond global en changeant d'adresse réseau. Les deux limites sont remises à zéro après changement réussi.
- Limite restante : les deux compteurs sont locaux au processus. Avant déploiement multi-instance, utiliser un stockage partagé atomique et définir une politique fiable de récupération de l'adresse client derrière proxy.
- Ne pas démarrer la récupération e-mail sans fournisseur de livraison réellement configuré et vérification préalable de l'adresse.


## TROC 3.44.0 — test d'intégration PostgreSQL du changement de mot de passe
- Ajout d'un sixième scénario PostgreSQL live : exécute le véritable dépôt `createPostgresAuthRepository` sur une base dédiée et vérifie le compare-and-swap, le non-effet d'un hash périmé et la révocation de session après succès.
- Le test vérifie également qu'un échec de mise à jour ne révoque pas la session.
- Ce test est ignoré sans `TROC_TEST_DATABASE_URL` et ne constitue donc pas une preuve d'exécution PostgreSQL dans l'environnement local.
- Avant toute validation réelle, lancer le runbook sur une base jetable dont le nom contient `test`.

### Résultats de la livraison 3.44.0
- `npm test` : **184 tests, 178 réussis, 0 échec, 6 ignorés** (tous les tests PostgreSQL live, faute de `TROC_TEST_DATABASE_URL`).
- `npm run check` réussi ; `node --check web/app.js` réussi.
- Manifeste : **98 fichiers**, `MANIFEST_OK checked=98 missing=0 added=0 changed=0`.
- Archive ZIP et SHA-256 à confirmer après création.
- Les commandes `docker`, `podman`, `psql` et `postgres` ne sont pas disponibles dans cet environnement ; aucun test PostgreSQL réel n'a été exécuté.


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


## TROC 3.47.0 — scénario de réservation circulaire à trois participants
- Base extraite de l’archive 3.46.0 vérifiée dans la bibliothèque.
- Nouveau test live : crée trois utilisateurs, un échange `CIRCULAR`, trois participants et trois annonces détenues individuellement ; appelle `reserve_exchange_listings` dans une transaction ; vérifie les trois réservations, les trois statuts `RESERVED` et l’événement d’audit unique.
- Version package et `/health` alignées sur 3.47.0 ; test HTTP de version actualisé.
- `npm test` : **187 tests, 178 réussis, 0 échec, 9 ignorés**. Les neuf tests ignorés sont les scénarios PostgreSQL live sans `TROC_TEST_DATABASE_URL`.
- `npm run check` réussi ; `node --check web/app.js` réussi.
- Le test circulaire est ajouté mais n’a pas été exécuté sur PostgreSQL réel. Aucun changement de migration (16 migrations).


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


### Reprise après TROC 3.53.0
Base de référence : `TROC_3.53.0`. La route administrative `GET /api/v1/admin/exchange-disputes` est protégée par le rôle `ADMIN`. Elle expose uniquement les échanges à l'état `DISPUTED`, l'identité technique des participants, le motif et la date. La prochaine étape est de concevoir une résolution encadrée, avec décisions auditées, sans modifier automatiquement les réservations tant que la politique de résolution n'est pas définie.

## Continuity — 3.54.0
Dispute resolution is now available through an ADMIN-only endpoint. `RESUME` restores the pre-dispute state stored in the original dispute event; `CANCEL` releases still-reserved listings and reservation rows. The resolution reason and administrator identity are retained in the audit event. Real PostgreSQL integration remains pending; the PostgreSQL repository implementation has not been exercised against a live database in this environment.


## Continuity — 3.55.0
Disputed exchanges are frozen against participant cancellation; only the ADMIN resolution endpoint may resume or cancel them. PostgreSQL authentication queries now select the persisted role, avoiding accidental demotion of ADMIN sessions to the default MEMBER role. Public registration does not accept a caller-supplied role. Live PostgreSQL validation remains pending.

## Continuity — 3.56.0
The first administrator can now be initialized only through a server-side CLI procedure, never through public registration or an HTTP role endpoint. It requires explicit confirmation, an existing ACTIVE member, a transaction-scoped advisory lock, and zero existing ADMIN accounts. Role promotion and audit insertion are atomic. Migration 017 creates `admin_role_events`. The bootstrap is intentionally one-shot; subsequent role grants/revocations remain DBA-controlled and need a separately designed audited procedure. The live script has not been run against PostgreSQL.

## Continuity — 3.57.0
Admin-only member suspension/reactivation is available at `PATCH /api/v1/admin/users/:id/status`. Only MEMBER accounts can be targeted; self-actions and ADMIN targets are rejected. A reason is mandatory. PostgreSQL changes are transactional, serialize through an advisory lock, and append to `admin_account_events`; the existing inactive-account trigger revokes sessions on suspension. Reactivation does not restore old sessions. Migration 018 added. Suite: 214 total, 202 pass, 0 fail, 12 skipped; no live PostgreSQL execution yet.


## Continuity — 3.58.0
Suspended account listings are excluded from public search, public listing detail, member listing feeds, and public photo delivery. Listing creation and owner edits/status changes are blocked for suspended owners. New exchange creation now checks every participant and every listing owner is ACTIVE; PostgreSQL uses `FOR SHARE` locks on owner rows before stable ordered listing row locks so concurrent account suspension serializes against exchange creation. Existing exchanges are not automatically cancelled by suspension. Full PostgreSQL live verification remains pending.


## TROC 3.59.0 — gel des échanges existants en cas de suspension
- Une suspension ne détruit pas et n'annule pas automatiquement les échanges déjà engagés. En revanche, tant qu'un seul participant est suspendu, les opérations des participants sur l'échange sont gelées : consentement, révision, démarrage, confirmation de réalisation et annulation.
- Les annonces déjà réservées restent réservées pendant ce gel : aucune libération automatique qui pourrait permettre à un tiers de prendre les biens engagés. Après réactivation du compte, le workflow peut reprendre normalement.
- Le dépôt mémoire vérifie l'état actif de tous les participants avant les opérations concernées. Le dépôt PostgreSQL effectue la même vérification avec `FOR SHARE OF u` sur les lignes des comptes, dans la transaction de l'échange, afin de sérialiser les actions avec la suspension administrative.
- L'ouverture d'un litige reste possible pour un participant actif afin de signaler un problème lié à l'échange ; le compte suspendu ne peut plus s'authentifier car ses sessions sont révoquées. La décision administrative de résolution demeure distincte.
- Tests ajoutés : gel d'une proposition, gel d'un échange `IN_PROGRESS` sans libération des annonces, reprise après réactivation et contrat du dépôt PostgreSQL.
- Suite complète : **222 tests, 210 réussis, 0 échec, 12 ignorés**. `npm run check` à confirmer après finalisation du paquet. Aucun test PostgreSQL live exécuté.
- Aucun changement de schéma : pas de migration supplémentaire.


## Continuity — 3.59.0
A suspended participant freezes participant-driven operations on every existing exchange involving that account: consent, revision, start, completion confirmation, and participant cancellation. Reserved listings remain reserved; suspension does not automatically cancel or release inventory. After reactivation, the workflow can continue. PostgreSQL checks all exchange participants with `FOR SHARE OF u` inside the workflow transaction to serialize these actions against account suspension. Memory tests cover proposal freeze, in-progress freeze, inventory retention, and resumption after reactivation. Live PostgreSQL validation is still pending.

## Reprise après TROC 3.60.0
La messagerie tient désormais compte de la suspension des comptes : envoi interdit pour le membre suspendu, nouvelle souscription SSE refusée, flux SSE déjà ouvert contrôlé périodiquement et fermé après suspension. L'historique reste consultable par les autres participants et ceux-ci peuvent continuer à écrire. Les dépôts mémoire et PostgreSQL sont alignés. Tests complets : 212 réussis, 0 échec, 12 PostgreSQL live ignorés. Prochaine priorité recommandée : vérifier le comportement des notifications outbox lorsqu'un destinataire est suspendu (ne pas livrer de notification à un compte suspendu, sans supprimer l'historique ni perdre les notifications à réessayer après réactivation), puis valider les migrations et les scénarios sur une vraie base PostgreSQL.

## Continuity — 3.61.0
Notification delivery now excludes suspended recipients at PostgreSQL outbox-claim time by joining `users` and requiring `account_status='ACTIVE'`. The worker performs a second active-status check immediately before calling the external provider. If a recipient became suspended after claim, the row is deferred for 15 minutes, its lease is released, and the attempt counter is compensated so a long suspension does not exhaust retries. Notifications remain stored and can be delivered after reactivation. Tests: 227 total, 215 passed, 0 failed, 12 skipped; `npm run check` passed. The 12 live PostgreSQL tests remain unexecuted. There is an unavoidable small race between the final status check and the external provider accepting the push; already transmitted pushes cannot be recalled.


Base actuelle : TROC 3.62.0. Préférences notifications via GET/PUT `/api/v1/notifications/preferences`; migration 019; security notifications obligatoires, catégories messages/exchange/community/marketing, état outbox `SUPPRESSED`. Lire PROJECT_STATE et VALIDATION_LEDGER avant suite. PostgreSQL live non exécuté.


Base actuelle : TROC 3.63.0. Centre de notifications backend : migration 020, table `notification_inbox` alimentée par trigger depuis `notification_outbox`; API GET liste paginée + unreadCount, PATCH `/:id/read`, POST `/read-all`; adaptateurs mémoire/PostgreSQL. Tests unitaires et contrats SQL ajoutés. PostgreSQL live et interface web du centre restent à faire. Reprendre depuis l'archive TROC_3.63.0.zip et relire PROJECT_STATE, PROJECT_CONTINUITY et VALIDATION_LEDGER.


## TROC 3.64.0 — interface web du centre de notifications

- Ajout d’un accès Notifications visible après authentification, avec compteur des notifications non lues.
- Ajout d’une fenêtre dédiée : liste chronologique, filtre non lues, lecture individuelle, lecture globale et pagination par lots de 20.
- Les textes sont rendus avec `textContent` et limités à 240 caractères ; aucune donnée de notification n’est injectée comme HTML.
- L’interface utilise les routes existantes `/api/v1/notifications`, `/read`, `/read-all`.
- Déconnexion : fermeture du centre et remise à zéro du compteur côté interface.
- Cette livraison concerne le client web ; elle ne constitue pas encore l’interface Flutter mobile.
- Validation navigateur réel non effectuée ; tests automatisés et contrôles statiques uniquement.

Current release: 3.64.0. The web notification center now provides unread count, chronological inbox, unread-only filter, mark-one/read-all actions, and 20-item pagination. Continue with browser E2E and mobile client integration; preserve the explicit limitation that real PostgreSQL tests remain unrun.


## Continuity — TROC 3.65.0
Web notification cards carrying a string `payload.exchangeId` now offer “Ouvrir cet échange”. The action marks it read when needed, opens the member's exchange list, locates the exact exchange card, scrolls to it, and opens its private message panel. Notifications without an exchange ID retain the standard mark-read behavior. Automated suite: 243 total, 231 passed, 0 failed, 12 skipped (live PostgreSQL). Syntax check passed. No real browser, PostgreSQL, Flutter build, or deployment validation was performed. Next: begin Flutter client foundation against the existing API contracts.

## Reprise après 3.66.0
La base courante ajoute une première fondation Flutter (`mobile/`) et l'endpoint `POST /api/v1/auth/token` pour authentification Bearer native. Le client lit la liste « Mes échanges ». Avant d'élargir l'interface mobile, installer un SDK Flutter compatible et exécuter `flutter pub get`, `flutter analyze`, `flutter test`, puis builds Android/iOS. Continuer ensuite par annonces/recherche et parcours d'échange. Le serveur réel et PostgreSQL doivent être validés séparément.


## TROC 3.67.0 — consultation des annonces sur mobile
- Le client Flutter ajoute un onglet « Annonces » avec filtres ville et catégorie, recherche via `GET /api/v1/listings`, rafraîchissement par geste et cartes descriptives. L'onglet « Mes échanges » reste disponible.
- Le client API encode les paramètres de recherche avec `Uri(queryParameters: ...)`. Les résultats affichés sont ceux fournis par l'API ; aucune image de photo n'est encore intégrée à cette vue.
- Ajout d'un test Flutter de fumée pour l'écran de connexion. Il n'a pas pu être exécuté ici, faute de SDK Flutter/Dart.
- Aucun build Android/iOS ni test sur appareil réel n'est revendiqué. Le backend PostgreSQL réel et les tests navigateur restent non validés.


## TROC 3.68.0 — annonces mobiles
Le client mobile dispose maintenant d'un détail d'annonce, d'un onglet « Mes annonces » et d'un formulaire de publication relié aux routes existantes. La publication valide côté client les contraintes principales puis laisse le serveur appliquer ses validations définitives. La liste personnelle se recharge après succès. Prochaine étape : édition/archivage des annonces via les routes métier réellement disponibles, puis intégration des photos privées. Ne pas revendiquer de compilation Flutter : le SDK manque dans l'environnement.


## TROC 3.69.0 — gestion mobile des annonces
Le client Flutter permet maintenant d'éditer une annonce via `PUT /api/v1/listings/:id` et de l'archiver via `PATCH /api/v1/listings/:id/status`. Le menu de gestion est visible dans « Mes annonces » et l'archivage exige une confirmation. Le serveur reste l'autorité pour la propriété et le verrouillage des annonces. Photos mobiles encore absentes. Flutter/Dart non disponibles : ne pas prétendre à une analyse, des tests Flutter ou un build natif.


## TROC 3.70.0 — gestion des photos depuis le mobile

- Ajout de `image_picker` au client Flutter. Depuis le menu de chaque annonce personnelle, le membre peut choisir une photo de la galerie, la transférer à l’API en binaire (`image/jpeg`, `image/png`, `image/webp`) et supprimer une photo qu’il vient d’ajouter pendant la session de gestion.
- Le client limite localement le fichier à 8 Mo et rappelle que les photos restent en attente de modération. Le serveur conserve les contrôles d’authentification, de propriété, de signature réelle du fichier, de quota et de stockage privé existants.
- L’interface ne prétend pas afficher la bibliothèque complète des photos existantes : aucun endpoint de lecture des photos privées du propriétaire n’existe encore. La liste affichée dans ce dialogue concerne uniquement les photos envoyées pendant la session courante.
- Dépendance `image_picker` déclarée ; les dossiers de plateformes Flutter Android/iOS ne sont pas encore générés dans ce dépôt. Les permissions natives et les builds restent à configurer/valider avec Flutter.
- Tests Node.js de contrat vérifient la présence du client API, des contrôles et de l’interface ; ils ne remplacent pas les tests Flutter sur appareils.

## TROC 3.71.0 — galerie persistante des photos
Le mobile charge maintenant les métadonnées des photos déjà envoyées, affiche leur état de modération et permet leur réorganisation et suppression individuelle. API propriétaire : `GET /api/v1/listings/:id/photos`; réordonnancement : `PUT /api/v1/listings/:id/photos/order` avec `photoIds`. Le dépôt PostgreSQL verrouille l'annonce et les photos, valide l'ensemble exact des identifiants et met à jour les positions sans collision d'index unique. Les clés de stockage restent privées. Les miniatures privées ne sont pas encore affichées. Étape suivante : aperçu authentifié des photos privées, puis propositions d'échange sur mobile.


## TROC 3.72.0 — aperçus privés de la galerie mobile
- Ajout de `GET /api/v1/listings/:listingId/photos/:photoId/content`, protégé par authentification Bearer/cookie et vérification stricte de propriété dans le dépôt. Les images sont servies avec `private, no-store` et `nosniff`; aucun lien public ni clé de stockage n'est exposé.
- Le dépôt mémoire et PostgreSQL fournissent uniquement les métadonnées internes nécessaires après vérification du propriétaire.
- Le client Flutter télécharge les octets avec son jeton conservé dans le stockage sécurisé et affiche les aperçus via `Image.memory` dans la galerie, y compris les photos en attente ou refusées, accessibles seulement à leur propriétaire.
- Les tests Node ajoutent la vérification du contrôle de propriété et un contrat client/route/aperçu. Ils ne remplacent pas les tests Flutter, PostgreSQL live ou appareils réels.

## TROC 3.73.0 — proposition directe mobile
Le membre peut ouvrir une annonce publiée d'un autre membre, choisir une de ses propres annonces publiées et envoyer une proposition directe via l'API métier déjà existante. La proposition est enregistrée en `PROPOSED`, avec le consentement initial de l'initiateur seulement ; le destinataire doit encore consentir. Le texte des conditions rappelle l'organisation libre de la remise physique, l'absence de livraison TROC et la recommandation de lieu public sans partage d'adresse privée. La négociation et le consentement complets sur mobile, ainsi que les échanges circulaires mobiles, restent à développer. Aucune validation Flutter réelle faute de SDK.


## TROC 3.75.0 — consentement mobile
- L'onglet « Mes échanges » affiche l'état, les conditions et les annonces (titre/ville) avant de proposer un consentement explicite.
- Le bouton « Donner mon accord » appelle la route existante `POST /api/v1/exchanges/:id/consent`; le backend conserve les règles de consentement unanime et de réservation atomique.
- Les listes des adaptateurs mémoire et PostgreSQL incluent les métadonnées non sensibles des annonces affectées.
- Un test de contrat Node vérifie le client, la route et la présentation des annonces avant consentement. Ce test n'est pas un test Flutter ni une validation PostgreSQL live.
- Résultat final vérifié 3.75.0 : `npm run check` réussi ; `npm test` = **255 tests, 243 réussis, 0 échec, 12 ignorés** ; manifeste SHA-256 : 126 fichiers, vérification complète sans fichier manquant, ajouté ou modifié. Flutter/Dart et PostgreSQL live non disponibles/non exécutés.

## Reprise après 3.75.0
La négociation mobile des conditions textuelles et l'historique des versions sont disponibles dans l'interface Flutter. Étape réalisée en 3.76.0 : remplacement de l’annonce du membre pendant une révision mobile. Étape réalisée en 3.77.0 : refus explicite d’une proposition depuis mobile, avec libération atomique des annonces côté PostgreSQL. Prochaine étape : développer les échanges circulaires à trois et quatre participants dans l’interface mobile.


## TROC 3.76.0 — remplacement d’annonce pendant la négociation mobile
- Le formulaire Flutter de révision charge les annonces publiées appartenant au membre connecté et identifie son annonce déjà affectée à l’échange. Il peut conserver cette annonce ou la remplacer par une autre annonce publiée.
- Le payload de révision transmet la liste complète des affectations : les annonces des autres participants sont conservées à l’identique et seule l’affectation du membre courant est remplacée. Le backend continue de vérifier propriété, disponibilité, conflits de réservation, participants et état de l’échange.
- Toute révision déclenche le mécanisme serveur existant : nouvelle version d’historique, réinitialisation de tous les consentements et nouvelle période d’expiration. Aucun argent, crédit ou token n’est introduit.
- Le test de contrat Node vérifie le transport authentifié de `listings`, le sélecteur d’annonces personnelles et la conservation des affectations des autres participants. Il ne remplace pas une compilation ou un test Flutter réel.
- Limites inchangées : aucun test Flutter sur appareil, aucun build Android/iOS et aucun test PostgreSQL live exécuté dans cet environnement.


## TROC 3.77.0 — refus explicite d’une proposition mobile

Le membre peut refuser une proposition à l’état PROPOSED ou NEGOTIATING depuis Mes échanges, après confirmation. Le serveur vérifie l’appartenance et l’état, journalise `EXCHANGE_REJECTED`, passe l’échange à `REJECTED` et libère les réservations/claims des annonces. Les états ACCEPTED et ultérieurs ne peuvent pas être refusés par cette action. Aucun argent, crédit ou token.

## TROC 3.78.0 — premier parcours circulaire mobile
Le client mobile permet maintenant de créer un échange à trois membres depuis la recherche : une annonce personnelle et deux annonces publiques de propriétaires distincts. Les trois affectations sont transmises à `POST /api/v1/exchanges`, qui applique les validations métier communes. Les trois membres doivent ensuite consentir. Limites : le parcours mobile à quatre membres n’est pas encore intégré ; pas de compilation Flutter, d’essai sur appareil ou de PostgreSQL live dans cet environnement.
Prochaine étape : parcours circulaire à quatre membres, puis amélioration de la visualisation des chaînes d’échange et de leurs consentements.


## TROC 3.79.0 — point de contrôle collectif avant remise physique
- Le bouton serveur/mobile de démarrage n'active plus immédiatement `IN_PROGRESS` au premier clic. Chaque participant doit enregistrer sa confirmation de présence et de disponibilité via l'action authentifiée `/api/v1/exchanges/:id/start`.
- La première confirmation laisse l'échange en `ACCEPTED`. Le passage à `IN_PROGRESS` n'a lieu qu'après la confirmation de tous les participants. Les événements `PARTICIPANT_READY` et `EXCHANGE_STARTED` sont historisés.
- Migration 021 ajoute `exchange_participants.ready_at`; la liste mobile des échanges expose un indicateur de préparation par participant. La répétition d'une confirmation est idempotente.
- Le client affiche explicitement qu'aucun bien ne doit être remis avant la confirmation collective. Les membres sont invités à effectuer les remises de manière coordonnée au même rendez-vous.
- Limite importante : ce point de contrôle est une déclaration des participants, pas une preuve de présence physique ni un mécanisme de garde/escrow. TROC ne peut pas garantir une remise simultanée et ne détient pas les biens. Le risque de départ après confirmation demeure ; en cas de remise partielle, il faut ouvrir un litige et conserver les preuves.


## Dernière version de référence : TROC 3.79.0
La protection collective avant remise physique est désormais intégrée. Lire la section 3.79.0 de `PROJECT_STATE.md` et `VALIDATION_LEDGER.md`. Migration 021 obligatoire lors du prochain déploiement PostgreSQL. Les confirmations de présence sont déclaratives et ne garantissent pas une remise simultanée.


## TROC 3.80.0 — parcours circulaire à quatre membres
Le client Flutter propose désormais les boutons « À trois » et « À quatre ». Le parcours à quatre permet de choisir une annonce personnelle et trois annonces appartenant à trois propriétaires externes distincts, puis crée l’échange avec les quatre affectations. Le workflow backend partagé applique les mêmes contrôles et le même point de préparation collectif. Test de contrat Node ajouté ; aucune compilation Flutter ni validation PostgreSQL live n’est revendiquée. Prochaine priorité : améliorer la lecture visuelle de la chaîne et afficher clairement les biens donnés/reçus ainsi que les accords et confirmations de préparation de chaque participant.


## TROC 3.82.0 — visualisation de la chaîne circulaire mobile
- Dans « Mes échanges », les propositions à trois ou quatre participants affichent une chaîne ordonnée : chaque propriétaire, son annonce, puis le participant suivant dans la liste circulaire. Le dernier participant revient au premier.
- Un compteur d’accords présente les consentements obtenus sur le total des participants. Les confirmations de préparation restent affichées dans le bloc de présence collective existant.
- Les identifiants sont abrégés ; aucune coordonnée privée n’est révélée.
- Limite de modèle à garder visible : les affectations enregistrent `offeredByUserId` et les participants sont ordonnés, mais aucun `recipientUserId` explicite n’est encore stocké par annonce. L’écran représente donc l’ordre circulaire convenu par le parcours de création, sans prétendre que la destination de chaque remise est une donnée métier persistée. À traiter avant une contractualisation plus forte des transferts.


## TROC 3.82.0 — destinataire explicite de chaque annonce

- Migration 022 : ajout de `exchange_listings.recipient_user_id`, rétro-remplissage des échanges existants selon l'ordre circulaire des participants, contrainte FK composite vers le participant du même échange et index de lecture.
- Domaine : fonction `assignExchangeRecipients` attribue à chaque annonce le participant suivant dans la chaîne, avec fermeture du cycle (dernier participant vers le premier) et rejet d'un destinataire falsifié.
- Dépôts mémoire et PostgreSQL : les propositions et révisions persistent `recipientUserId`; les listes d'échanges renvoient explicitement le destinataire. Les snapshots des versions de conditions conservent aussi cette relation.
- Tests ciblés : 3 tests de routage à trois/quatre participants et de rejet d'affectation invalide.
- Limites : migration 022 relue statiquement mais non appliquée sur PostgreSQL réel ; tests PostgreSQL live ignorés sans `TROC_TEST_DATABASE_URL`. Aucun test Flutter/appareil ou navigateur réel.

## TROC 3.83.0 — destinataires affichés depuis la donnée persistée
Les interfaces web et mobile affichent désormais le destinataire explicite de chaque affectation. Elles n'infèrent plus le destinataire à partir de l'ordre des participants ; une valeur manquante est signalée. Deux tests de contrat Node couvrent les deux clients. Reprendre depuis TROC_3.83.0.zip. PostgreSQL live, compilation Flutter et navigateur réel restent à valider.


### 3.84.0 — prochaine continuité
Le protocole backend de remise par annonce est en place. Avant une intégration UI, vérifier les retours API sur les échanges existants et ajouter des tests PostgreSQL live pour concurrence propriétaire/destinataire, contestation et clôture atomique. Les clients mobile/web doivent ensuite afficher chaque transfert et ses actions uniquement au rôle concerné.


## Reprise après 3.85.0
La version 3.85.0 intègre les actions de remise et réception dans les interfaces web et Flutter. Les commandes sont conditionnées au rôle enregistré (propriétaire/destinataire) et au statut persistant de chaque transfert. La suite complète passe 266 tests, 12 tests PostgreSQL live sont ignorés. Avant de poursuivre, lire `PROJECT_STATE.md` et `VALIDATION_LEDGER.md`. Prochaine priorité : tests d'intégration HTTP des actions transfert (propriétaire, destinataire, contestation, gel) et revue des notifications/rafraîchissement après changement de statut.


## Reprise après 3.86.0
La réponse PostgreSQL de confirmation de réception indique désormais correctement `COMPLETED` lorsque le dernier transfert reçu termine l'échange. Deux tests de contrat couvrent le retour d'état et la condition de clôture. Prochaine priorité : tests d'intégration PostgreSQL live et navigateur/mobile réels dès qu'un environnement approprié est disponible.


## Reprise après TROC 3.87.0
L'outbox reçoit maintenant des notifications `EXCHANGE_UPDATED` pour déclaration de remise, réception confirmée et contestation. Les notifications sont créées transactionnellement côté PostgreSQL et en mémoire pour les tests. Le contenu du motif de litige n'est pas inclus. Prochaine priorité : vérifier les notifications du centre et leur actualisation dans les clients ; les fournisseurs push restent non connectés.


## Reprise après TROC 3.88.0
Le centre web de notifications permet maintenant de filtrer côté serveur les événements de remise/réception, contestation/litige, messages et autres. Le paramètre de catégorie est borné par une liste autorisée ; le filtrage reste recipient-scoped. Le compteur non lu reste global. Prochaine priorité : intégrer un rafraîchissement des notifications après actions d'échange et vérifier les événements d'administration/résolution de litige.

## Reprise après TROC 3.89.0
Le centre de notifications web se rafraîchit via l'API REST toutes les 15 secondes uniquement lorsqu'il est ouvert et que l'onglet est visible. Le rafraîchissement est relancé au retour de visibilité et le minuteur est arrêté à la fermeture/déconnexion. Il s'agit de polling, pas de SSE ni de push. Prochaine priorité : vérifier les notifications émises par les décisions administratives de litige et leur classification dans le centre.


## TROC 3.90.0 — notification des décisions administratives
- La résolution d’un litige (`RESUME` ou `CANCEL`) crée désormais une notification `EXCHANGE_UPDATED` pour chaque participant concerné.
- L’écriture de l’événement d’audit, la modification de l’état et l’ajout des notifications sont dans la même transaction PostgreSQL.
- Le payload de notification contient l’identifiant de l’échange et la décision, mais jamais le motif confidentiel de l’administrateur.
- L’adaptateur mémoire applique le même comportement. Un test HTTP vérifie les destinataires et l’absence du motif privé.
- Validation : `npm run check` réussi ; `npm test` = 290 tests, 278 réussis, 0 échec, 12 ignorés. Les 12 tests ignorés nécessitent PostgreSQL live.
- Aucun test PostgreSQL réel, navigateur réel ou build Flutter n’est revendiqué.


### Reprise 3.91.0
La dernière version source est `TROC_3.91.0`. Elle ajoute une régression de reprise après litige à trois participants et un contrôle du filtre SQL `status='DISPUTED'`. Reprendre les vérifications depuis cette version, sans considérer les tests simulés comme validation d'une base PostgreSQL réelle.


### Reprise après TROC 3.92.0
La version de référence est `TROC_3.92.0`. Elle ajoute `npm run postgres:preflight`, contrôle strictement en lecture seule d'une base PostgreSQL de test dédiée, et centralise la validation de l'URL utilisée par `npm run test:postgres`. Les tests automatisés locaux sont à 295 (283 réussis, 12 ignorés). Prochaine étape : exécuter le préflight puis les 12 scénarios live sur une instance jetable PostgreSQL dont le nom contient `test`, avant tout essai sur une base utile. Aucun test live n'est encore revendiqué.


### Reprise à partir de TROC 3.93.0
La dernière version ajoute `npm run db:plan`, un contrôle en lecture seule des migrations avant déploiement. La prochaine validation majeure reste l'exécution sur une instance PostgreSQL dédiée réelle : préflight, plan, migrations, statut et tests d'intégration live. Ne pas présenter les tests contractuels Node comme une validation PostgreSQL live.


### Reprise à partir de TROC 3.94.0
- Le runner d'intégration PostgreSQL a été durci : les erreurs de création de processus, les codes de sortie non nuls et les interruptions sont gérés explicitement ; les étapes restent strictement séquentielles (préflight, migrations, tests live).
- Le test live demeure ciblé sur `tests/postgres-live.integration.test.mjs`.
- `npm run check` et `npm test` réussis : 304 tests, 292 réussis, 0 échec, 12 ignorés.
- À faire : validation PostgreSQL réelle sur une base jetable, build Flutter, essais appareils, navigateur réel et déploiement contrôlé.


## Reprise après TROC 3.122.0
- Base à reprendre : `TROC_3.122.0.zip`, archivée dans `/TROC/TROC_3.122.0.zip`.
- Vérifier `docs/PROJECT_STATE.md`, `docs/VALIDATION_LEDGER.md` et `RELEASE_MANIFEST.json` avant toute modification.
- Le moteur API accepte désormais les chaînes circulaires de 3 à 8 membres ; Flutter permet encore de créer les parcours 3 et 4 membres seulement.
- Prochaine tâche recommandée : concevoir une interface Flutter générique pour choisir 3 à 8 participants et une annonce par membre, sans duplication de code entre les assistants « à trois » et « à quatre ».


## Reprise après TROC 3.123.0
- Base de référence : `TROC_3.123.0.zip`, archivée dans `/TROC/TROC_3.123.0.zip`.
- Le parcours Flutter de création d'échanges circulaires propose de 3 à 8 participants, avec annonces distinctes et propriétaires distincts.
- Le moteur serveur circulaire 3–8 était déjà présent dans la version précédente.
- Décision métier à respecter : prêt gratuit, sans service exigé, avec obligation de restitution du bien. Le workflow `LOAN_FOR_SERVICE` existant est un ancien mécanisme incompatible et doit être remplacé proprement avant de présenter le prêt gratuit comme disponible.
- Ne pas annoncer de compilation Flutter, de validation PostgreSQL réelle ni de test sur appareil : ces opérations restent à faire dans un environnement équipé.


## Reprise après TROC 3.124.0
- Nouvelle version de travail : `TROC_3.124.0.zip`.
- La direction artistique marocaine exclut absolument zellige, mosaïques, motifs traditionnels et imagerie folklorique. Voir `docs/MOROCCAN_DESIGN_DIRECTION.md`.
- Le thème Flutter de base utilise ivoire, vert profond, terre cuite et ocre, avec courbes et formes organiques à développer sans motifs.
- Le workflow de prêt gratuit avec restitution reste à implémenter ; ne pas le confondre avec l'ancien prêt contre service.
- 385 tests réussis, 0 échec, 12 ignorés ; manifeste 197 fichiers vérifiés. Build Flutter non vérifié.

### Reprise 3.125.0
La prochaine étape prioritaire est de compléter le dépôt PostgreSQL pour `LOAN_FREE` (transactions et verrouillage de l'annonce, événements, notifications), puis raccorder les interfaces web et Flutter. La migration 029 est préparée mais doit être testée sur PostgreSQL réel. Ne pas supprimer le workflow historique `LOAN_FOR_SERVICE` avant stratégie de migration des annonces existantes.

## Reprise après TROC 3.126.0
La version 3.126.0 branche le mode `LOAN_FREE` au dépôt PostgreSQL et corrige le retour du bien : après confirmation par le prêteur, l'annonce redevient `PUBLISHED`. Le prochain travail est de raccorder les interfaces web et Flutter au parcours dédié, puis de valider migration et transactions sur PostgreSQL réel. Ne pas déclarer le prêt gratuit prêt pour production avant ces validations.


## Reprise après TROC 3.127.0
Le parcours Web du prêt gratuit est maintenant raccordé : publication d'une annonce `LOAN_FREE`, demande avec date de restitution, espace personnel avec actions de workflow et signalement de litige. Le parcours de prêt contre service reste séparé pour préserver les données historiques. Prochain bloc : intégrer le même parcours dans Flutter/Android, ajouter les validations UI correspondantes, puis lancer les essais PostgreSQL réels et le build Android lorsque les outils seront disponibles.


## Point de reprise — TROC 3.128.0 (19 décembre 2026)

Dernière archive : `TROC_3.128.0.zip`. Le parcours de prêt gratuit est désormais exposé dans le client Android : publication `LOAN_FREE` (biens uniquement), recherche/filtre, demande avec date de restitution, onglet dédié, actions d'acceptation/refus/remise/restitution/confirmation/annulation/litige. Le client appelle les routes serveur déjà présentes (`/api/v1/listings/:id/free-loan-requests`, `/api/v1/my/free-loans`, `/api/v1/free-loans/:id/actions`). Les modes prêt contre service, don et échange restent distincts.

État de validation : 394 tests Node réussis, 0 échec, 12 ignorés ; `npm run check` réussi ; manifeste vérifié sur 206 fichiers. Flutter/Dart n'est pas disponible ici : syntaxe/compilation Flutter et tests sur appareil restent à faire. Aucune validation PostgreSQL live n'est revendiquée.


## Point de reprise — TROC 3.129.0 (19 décembre 2026)

Le centre de notifications classe désormais les événements du prêt gratuit dans les catégories de transfert/restitution et de litige, avec cohérence entre mémoire et PostgreSQL. Une file privée `GET /api/v1/admin/free-loan-disputes` expose les litiges ouverts aux seuls administrateurs, avec pagination bornée et champs minimaux. Les motifs détaillés ne sont pas inclus dans les notifications. Validation locale : 400 tests réussis, 0 échec, 12 ignorés ; `npm run check` réussi. Prochaine priorité : concevoir et tester la résolution administrative sans libérer un bien qui n'a pas été physiquement restitué ; puis validation PostgreSQL réelle et compilation Flutter/Android.


## Reprise version 3.131.0
La version 3.131.0 ajoute la résolution administrative des litiges de prêt gratuit. Reprendre depuis `TROC_3.131.0.zip`. Vérifier en priorité les transactions PostgreSQL et les tests réels de réservation/libération d’annonce ; la clôture administrative est interdite après remise physique.


## Reprise version 3.131.0
La version 3.131.0 ajoute l’espace web d’administration des litiges de prêts gratuits et l’historique des événements dans la file. Reprendre depuis `TROC_3.131.0.zip`. Vérifier les tests navigateur réels et les parcours PostgreSQL avant pilote.


## Reprise version 3.132.0
La version 3.132.0 ajoute un journal persistant des décisions administratives de litiges de prêts gratuits. Reprendre depuis `TROC_3.132.0.zip`. La décision est enregistrée dans la même transaction que la modification du prêt. Vérifier la migration 029 sur PostgreSQL réel et l'interface dans un navigateur avant pilote.


## Reprise version 3.133.0
La version 3.133.0 ajoute les filtres du journal des décisions de prêts gratuits (administrateur, décision, période), leur interface Web, la validation serveur et les index SQL. Le journal reste limité aux décisions de prêts gratuits ; l'unification de l'ensemble des audits administratifs n'est pas encore réalisée. Reprendre depuis `TROC_3.133.0.zip`. Vérifier migration 031 et tests PostgreSQL réels avant pilote.


## Reprise version 3.134.0
La version 3.134.0 ajoute une vue d'audit administratif unifiée sur les tables déjà existantes (comptes, rôles, modération photo, signalements, prêts gratuits) et une route ADMIN paginée/filtrable. Migration 032. Les journaux spécialisés restent sources de vérité ; les décisions de dons et d'échanges ne sont pas encore intégrées. Reprendre depuis `TROC_3.134.0.zip`. Vérifier migration 032 sur PostgreSQL réel. Le moteur Swap et l'IA de chaînes de troc restent des priorités fonctionnelles à auditer et compléter ; ne pas les considérer achevés sur la seule base des parcours circulaires existants.


### Reprise après TROC 3.164.0
- Base de travail : `TROC_3.164.0.zip`.
- La route SWAP dispose d'un test HTTP couvrant une découverte conceptuelle sans recoupement lexical, avec réciprocité, consentement et absence de transaction automatique.
- Le fournisseur d'embeddings reste optionnel et doit être configuré explicitement ; les tests injectent un fournisseur simulé.
- Avant tout pilote : tester le fournisseur distant choisi, contrôler ses conditions de traitement des données, valider PostgreSQL sur instance réelle, compiler Flutter et tester les parcours sur appareils.


## Reprise vérifiée — 24 décembre 2026

- Point de départ : `main` au commit `cdb3f0ab8335c5047c5426e842091fe0e9779a2e`, package `3.172.0`.
- PR #39 est fusionnée ; son identité graphique contemporaine, ses sons originaux locaux et sa démonstration SWAP sont la base à conserver.
- PR #26, #28 et #36 sont fermées car leurs changements fonctionnels sont déjà intégrés dans `main` dans des versions plus récentes. Ne pas réutiliser leurs branches anciennes.
- La démonstration SWAP est un parcours hors ligne. Elle doit montrer proposition, consentement individuel, préparation, remise, puis confirmation finale ; elle ne doit jamais simuler une réservation ou un échange réel.
- Pour récupérer un APK : dépôt GitHub privé → Actions → exécution du workflow `TROC Android platform` ou `TROC quality checks` → section Artifacts. Les artefacts expirent après 30 jours ; télécharger et conserver une copie dans un espace privé contrôlé par le propriétaire. Aucun lien d'artefact GitHub ne doit être présenté comme permanent.
- Les tests sur appareil Android physique ne sont pas réputés effectués tant que la checklist `docs/ANDROID_DEVICE_TEST_CHECKLIST.md` n'a pas été remplie avec un appareil réel.
- Le dépôt ne contient pas de fichier `LICENSE`. Ne pas ajouter de licence, de société, de titulaire juridique ou de transfert de droits sans validation explicite.
- Aucune dépense, migration Neon de production, signature de publication ou mise en ligne publique n'est incluse dans cette étape.

