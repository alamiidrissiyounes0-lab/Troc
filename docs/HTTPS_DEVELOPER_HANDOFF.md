# TROC — Dossier de reprise développeur : mise en service HTTPS

**Date de préparation : 24 décembre 2026**  
**Dépôt :** `alamiidrissiyounes0-lab/Troc`  
**Branche de référence :** `ops/neon-test-function-bundle`  
**Branche principale :** `main` (protégée — ne pas modifier ni fusionner sans accord explicite du propriétaire)

## 1. Objet et état réel

Ce dossier permet à un développeur de reprendre la mise en service HTTPS sans recommencer les travaux déjà réalisés.

Le chemin réseau prévu est :

`Application Android → Cloudflare Worker (HTTPS workers.dev) → Neon Function (HTTPS) → PostgreSQL`

Le Worker Cloudflare constitue la passerelle publique. Il ajoute un secret d'origine partagé avec la Neon Function. L'application Android ne doit jamais contenir ce secret ni appeler directement Neon.

### État vérifié au 24/12/2026

| Élément | État | Preuve / remarque |
|---|---|---|
| Fonction Neon de test `api` | Déployée | Déploiement actif n° 6, statut `completed` |
| URL Neon de test | Confirmée | Voir section 2 |
| Secret Neon `TROC_EDGE_SHARED_SECRET` | Nom présent dans l'environnement | La valeur est masquée ; son égalité avec le secret GitHub n'a pas été vérifiée |
| Déclencheur de maintenance Neon | Actif | `troc-maintenance`, chaque minute UTC, prochain lancement communiqué par Neon |
| Code Worker Cloudflare | Présent dans la branche | `edge/cloudflare-worker/src/index.js` |
| Configuration Worker | Présente | `edge/cloudflare-worker/wrangler.toml` |
| Workflow de déploiement Cloudflare | Présent | `.github/workflows/deploy-cloudflare-edge-test.yml` |
| Déploiement Worker Cloudflare | **Non réalisé** | Aucun déploiement réussi ni hostname `workers.dev` confirmé |
| Secret GitHub `CLOUDFLARE_API_TOKEN` | **Invalide** | Diagnostic du 24/12 : longueur 19, caractères inattendus ; Cloudflare renvoie 6003 / 6111 sur l'en-tête Authorization |
| APK Android debug | Compilé et archivé | Workflow GitHub Actions n° 51581246962 ; artefact `troc-android-test-branch`, 77 840 392 octets |
| APK release configuré avec l'URL publique | **Non réalisé** | À construire après validation de l'URL Worker |

Le workflow Android et backend n° 51581246962 est terminé avec la conclusion GitHub `success`. Il a validé l'analyse Flutter, les tests mobiles, la compilation APK debug et le téléversement de l'artefact. Le backend a également passé ses tests automatisés (572 réussis, 0 échec, 19 ignorés, sur 591).

## 2. Ressources et références exactes

- Projet Neon : `Younes`
- Project ID : `late-scene-61906762`
- Branche Neon de test : `br-shy-pond-bna6c87u`
- Fonction : slug `api`, déploiement actif n° 6, runtime `nodejs24`
- URL d'invocation Neon confirmée :  
  `https://br-shy-pond-bna6c87u-api.compute.c-10.us-east-2.aws.neon.tech/`
- Worker prévu : `troc-edge-gateway-test`
- Fichier Wrangler : `edge/cloudflare-worker/wrangler.toml`
- Workflow de déploiement : `.github/workflows/deploy-cloudflare-edge-test.yml`
- Workflow Android et backend : [exécution 51581246962](https://github.com/alamiidrissiyounes0-lab/Troc/actions/runs/51581246962)
- Artefact APK (77 840 392 octets, archive ZIP, non expiré au contrôle) : [artefact 17766523118](https://github.com/alamiidrissiyounes0-lab/Troc/actions/runs/51581246962). Expiration GitHub annoncée : 31/12/2026 à 12:11 UTC.

L'URL Neon ci-dessus est l'origine privée protégée par le secret d'origine. **Ne pas l'intégrer dans l'application Android ni la publier comme adresse API publique.**

## 3. Secrets et configuration nécessaires

Les valeurs ne figurent volontairement pas dans ce document. Ne jamais demander au propriétaire de coller un secret dans une conversation, un ticket ou un fichier du dépôt.

### Secrets GitHub du dépôt

Vérifier dans les paramètres du dépôt que ces quatre secrets existent et sont correctement renseignés :

1. `CLOUDFLARE_API_TOKEN` — jeton Cloudflare valide autorisant le déploiement du Worker sur le compte cible.
2. `CLOUDFLARE_ACCOUNT_ID` — identifiant du compte Cloudflare du propriétaire. Valeur communiquée précédemment : `cd169c2e4f00358cc3ae1975d902b12c`.
3. `TROC_TEST_NEON_ORIGIN_URL` — URL exacte de la fonction Neon de test indiquée en section 2.
4. `TROC_EDGE_SHARED_SECRET` — secret aléatoire fort, identique à celui configuré dans l'environnement de la fonction Neon de test.

Le précédent jeton Cloudflare enregistré dans GitHub a échoué au contrôle préalable. Le développeur doit vérifier sa provenance et sa validité, puis faire créer/remplacer le jeton depuis le tableau de bord Cloudflare du propriétaire. Définir uniquement les permissions minimales nécessaires au déploiement d'un Worker et à l'activation de son hostname `workers.dev`, en suivant la documentation Cloudflare/Wrangler en vigueur. Ne pas demander une clé API globale si un jeton limité suffit.

### Secrets de la Neon Function de test

- `TROC_EDGE_SHARED_SECRET` doit contenir exactement la même valeur que le secret GitHub du même nom.
- La valeur actuelle ne peut pas être relue via l'API de gestion et ne doit pas être supposée identique.
- Si elle ne peut pas être confirmée, générer un nouveau secret aléatoire fort, puis le configurer séparément dans Neon et dans GitHub. Ne jamais l'inscrire dans le code, le dépôt, les logs ou l'APK.

### Secrets du Worker

Le workflow écrit automatiquement les secrets runtime suivants dans Cloudflare à partir des secrets GitHub :

- `NEON_ORIGIN_URL`
- `TROC_ORIGIN_SECRET`

`TROC_ORIGIN_SECRET` doit correspondre exactement à `TROC_EDGE_SHARED_SECRET` dans Neon.

## 4. Procédure de déploiement

1. Confirmer que le développeur intervient sur `ops/neon-test-function-bundle`, jamais directement sur `main`.
2. Vérifier la validité du jeton Cloudflare et les droits sur le compte du propriétaire. Le diagnostic précédent a montré un jeton mal formé/rejeté (19 caractères, erreur Cloudflare 6111). Ne pas réutiliser cette valeur.
3. Vérifier les quatre secrets GitHub listés ci-dessus, sans afficher leurs valeurs.
4. Confirmer que le secret d'origine est identique côté Neon et côté GitHub. En cas de doute, en générer un nouveau et mettre à jour les deux côtés de façon coordonnée.
5. Lancer le workflow GitHub Actions `Deploy Cloudflare edge gateway (test)` sur la branche de test.
6. Attendre la fin du workflow et vérifier que les étapes de contrôle du compte, d'enregistrement des secrets Worker et de déploiement réussissent.
7. Récupérer le hostname exact `workers.dev` affiché par Wrangler/Cloudflare. **Ne pas le deviner** et ne pas fabriquer l'URL à partir du nom du Worker.
8. Tester l'endpoint public du Worker et les routes API utiles. Vérifier notamment que les appels directs à l'URL Neon sont rejetés (403), tandis que les appels via le Worker atteignent l'API.
9. Vérifier les en-têtes de confiance : le Worker doit écraser les en-têtes fournis par le client `x-troc-edge-secret` et `x-troc-client-ip`, puis ajouter les valeurs fiables côté edge.
10. Vérifier les parcours réels : santé/ready, inscription, connexion, route authentifiée, lecture/écriture métier et, selon les fonctions activées, photos privées et messages SSE.
11. Une fois l'URL Worker validée, construire un nouvel APK avec l'URL exacte injectée à la compilation via `--dart-define=TROC_API_URL=<URL_WORKER_HTTPS_CONFIRMEE>`. L'utilisateur final ne doit jamais saisir manuellement l'URL.
12. Installer cet APK sur un appareil Android et tester la connexion réelle. Archiver le résultat et les preuves.

## 5. Contrôles de sécurité impératifs

- Aucun secret d'origine dans Android, Git, les journaux, les captures d'écran ou ce dossier.
- Aucun accès direct non authentifié à la Neon Function pour les routes API ordinaires.
- Ne pas désactiver la vérification du secret pour contourner un échec.
- Ne pas exposer les identifiants PostgreSQL ni les clés Object Storage dans l'application.
- Ne pas déployer en production, ne pas modifier `main`, ne pas créer de ressource facturée ou de domaine supplémentaire sans autorisation explicite du propriétaire.
- Le déclencheur de maintenance Neon est déjà activé sur la branche de test ; ne pas en créer un doublon.
- Le Worker refuse la route `/internal/scheduled-tasks` ; la maintenance reste pilotée par le déclencheur Neon signé.

## 6. Fichiers techniques à lire

- `edge/cloudflare-worker/src/index.js`
- `edge/cloudflare-worker/wrangler.toml`
- `.github/workflows/deploy-cloudflare-edge-test.yml`
- `src/neon-function.js`
- `src/security/edge-gateway-auth.js`
- `docs/CLOUDFLARE_EDGE.md`
- `docs/NEON_FUNCTIONS.md`
- `mobile/lib/main.dart` (configuration de `TROC_API_URL`)
- `mobile/lib/src/api_client.dart`

## 7. Définition de « HTTPS terminé »

Ne déclarer le travail terminé que lorsque les preuves suivantes sont réunies :

- le Worker Cloudflare est déployé et son hostname permanent `workers.dev` est confirmé ;
- les deux secrets d'origine correspondent ;
- l'URL Neon directe renvoie 403 pour les routes ordinaires ;
- l'URL Worker répond correctement en HTTPS ;
- les routes d'authentification et au moins un parcours métier fonctionnent via le Worker ;
- un APK Android reconstruit avec cette URL exacte est installé et testé ;
- les journaux et liens des exécutions réussies sont consignés.

**État au moment de la rédaction : HTTPS public via Cloudflare non terminé.** Le blocage précis restant est l'authentification du workflow auprès de Cloudflare avec un jeton valide, puis les vérifications de bout en bout. Ce dossier est un document de reprise et non une déclaration de mise en production.


## 8. Résultats de tests déjà présents dans le dépôt

Les tests unitaires de la passerelle et de la validation côté Neon existent déjà :

- `tests/cloudflare-edge-worker.test.mjs` :
  - configuration Worker manquante → 503 ;
  - accès public à `/internal/scheduled-tasks` refusé → 404 ;
  - IP Cloudflare absente → 400 ;
  - remplacement des en-têtes usurpables par les valeurs edge ;
  - transfert de méthode, chemin, query string et corps ;
  - absence de corps pour GET/HEAD.
- `tests/edge-gateway-auth.test.mjs` :
  - secret absent ou incorrect refusé ;
  - secret exact requis ;
  - IP client doit être une adresse IP valide.

Commandes de contrôle depuis la racine du dépôt :

```bash
npm install --no-audit --no-fund
npm run check
npm test
```

Ces tests ont été inclus dans la suite backend passée avec succès dans l'exécution 51581246962. Ils ne remplacent pas le test réseau réel après déploiement Cloudflare.

## 9. Contrôles HTTP exacts à exécuter après déploiement

L'API expose les routes de santé suivantes dans `src/http/app.js` :

- `GET /health` — service vivant ;
- `GET /health/live` — liveness ;
- `GET /health/ready` — readiness et vérification PostgreSQL.

Après obtention du hostname exact du Worker :

```bash
curl -i https://<WORKER_HOSTNAME_CONFIRME>/health
curl -i https://<WORKER_HOSTNAME_CONFIRME>/health/ready
```

Résultats attendus via le Worker : HTTP 200 et JSON `status: ok` puis `status: ready`.

Tester ensuite les routes applicatives :
- `POST /api/v1/auth/register` (compte de test uniquement) ;
- `POST /api/v1/auth/token` (connexion et émission du jeton mobile) ;
- `GET /api/v1/listings` ;
- `GET /api/v1/swaps/matches?limit=10&maxChainSize=4` après authentification ;
- au moins un parcours d'échange authentifié en environnement de test.

Tester l'origine Neon directement, sans en-têtes internes, sur `/health/ready` : résultat attendu HTTP 403 `EDGE_GATEWAY_REQUIRED`. Ne jamais inclure le secret edge dans une commande copiée dans un historique de terminal partagé.

Les tests d'inscription/connexion doivent utiliser des identifiants temporaires de test, jamais les comptes personnels du propriétaire.

## 10. Construction Android après validation du Worker

Le workflow Android actuel produit un APK **debug sans URL d'API publique injectée**. Il valide la compilation Flutter, pas la connexion à un serveur réel.

Après validation complète de l'URL Worker, depuis le répertoire `mobile` :

```bash
flutter pub get
flutter analyze --no-fatal-infos --no-fatal-warnings
flutter test
flutter build apk --release --dart-define=TROC_API_URL=https://<WORKER_HOSTNAME_CONFIRME>
```

Le chemin de sortie attendu est :

`mobile/build/app/outputs/flutter-apk/app-release.apk`

Vérifier que la version release n'affiche pas le champ de configuration technique et ne permet pas à l'utilisateur de saisir une URL arbitraire. Installer l'APK sur Android et vérifier création de compte, connexion, consultation des annonces, swap multilatéral (maximum 4 participants) et un échange de bout en bout.

Ne pas publier cet APK comme version finale tant que ces essais ne sont pas passés.

## 11. Ce que le propriétaire doit recevoir à la fin de l'intervention

Le développeur remettra au propriétaire :

1. l'URL HTTPS permanente exacte du Worker ;
2. la preuve du déploiement Cloudflare réussi et l'identifiant de l'exécution GitHub ;
3. les résultats horodatés des contrôles `/health`, `/health/ready`, refus direct Neon (403), inscription/connexion et parcours métier ;
4. le nouvel APK Android release construit avec `TROC_API_URL` intégré ;
5. la preuve d'installation et d'essai sur un appareil Android ;
6. la liste des secrets configurés par leur **nom seulement**, sans jamais remettre leurs valeurs dans le document ;
7. la confirmation que tous les changements restent sous le compte et le dépôt du propriétaire, sans transfert de propriété ni ajout d'un tiers comme propriétaire.

## 12. Limites explicites du présent dossier

Ce dossier est le paquet de reprise technique complet à ce stade, mais **pas une attestation de fonctionnement HTTPS**. À la date de préparation :

- le Worker n'est pas encore déployé ;
- aucun hostname `workers.dev` n'est donc confirmé ;
- l'égalité des secrets côté GitHub, Cloudflare et Neon reste à établir ;
- l'APK disponible est une version debug, sans endpoint public injecté ;
- aucun test de bout en bout Android → Cloudflare → Neon n'a encore été effectué.

Le blocage préalable objectivement établi est le jeton Cloudflare rejeté par l'API (diagnostic masqué : 19 caractères, jeu de caractères inattendu, erreur 6003/6111). Le développeur doit corriger ce point avec le propriétaire dans son compte Cloudflare, puis suivre les étapes ci-dessus. Aucun contournement consistant à exposer directement l'URL Neon n'est acceptable.
