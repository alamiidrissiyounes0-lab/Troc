> **État vérifié — 22 décembre 2026, après fusion de la PR #7**  
> `main` contient le correctif du manifeste (commit `909e229bf962c86b65036a56aeac7c7962a3ff93`) : 265 fichiers reproductibles, artefacts Flutter/Android générés exclus. La CI de la PR #7 a réussi sur les trois jobs : contrôles Node et manifeste, Flutter analyse/tests, build Docker. Elle a exécuté 539 tests Node (521 réussis, 0 échec, 18 ignorés). Le nouveau run de validation de `main` (#231) est encore en cours au moment de cette mise à jour ; ne pas le déclarer réussi avant son résultat final.  
> Les PR #2 (SWAP, limite de 4 participants et confirmation finale), #3 (durcissement PostgreSQL et tests litiges), #4 et #5 (projet Android natif et correctif Flutter) sont déjà fusionnées dans `main`.  
> La branche Neon de test a fait l'objet d'une vérification indépendante : 35 migrations (001–035) et empreintes 35/35 concordantes. Les tests PostgreSQL live ne sont pas exécutés dans la CI faute de `TROC_TEST_DATABASE_URL`. La base Neon de production reste non migrée.  
> L'APK généré est un APK debug uniquement ; l'identifiant Android reste provisoire (`com.example.troc_mobile`), l'URL API HTTPS de production n'est pas configurée et le déploiement public n'est pas prêt.  

# TROC — état de déploiement vérifié (3.172.0)

Dernière vérification du dépôt : 21 décembre 2026.

## Code et contrôles

- Dépôt : `alamiidrissiyounes0-lab/Troc`, branche `main`.
- Version applicative : `3.172.0`.
- Commit source importé : `ee45c4b30f1c747e6ac54703486290edd4f1c947`.
- Import de l'archive : workflow GitHub Actions réussi.
- Manifeste de livraison : 236 fichiers vérifiés, aucun fichier manquant, ajouté ou modifié.
- Suite automatisée de cette archive : 512 tests, 497 réussis, 0 échec, 15 ignorés.
- Les tests PostgreSQL ignorés ne constituent pas une validation sur une base réelle.

Le workflow CI `.github/workflows/ci.yml` est configuré pour exécuter les contrôles de syntaxe, les tests, la vérification du manifeste et la construction Docker à chaque push sur `main` et sur les pull requests. Son résultat doit être vérifié dans GitHub Actions ; sa configuration seule ne prouve pas que les contrôles ont réussi.

## État PostgreSQL connu

- Branche Neon de test : `br-shy-pond-bna6c87u`, base `troc_test` ; 33 tables applicatives et migrations 001 à 033 présentes.
- Branche Neon de production : `br-misty-block-bnasqx2p`, base `neondb` ; aucune table applicative TROC n'a été créée.
- Le rôle technique `troc_runtime` a été vérifié sur la base de test pour les permissions applicatives attendues.
- La production n'a pas été migrée. Aucune migration ni écriture n'a été lancée sur la base de production.

## Blocages avant une vraie mise en service

1. Choisir et configurer un hébergeur HTTPS pour l'API Node/Docker.
2. Préparer la base de production et appliquer les 33 migrations après sauvegarde et validation explicite.
3. Fournir à l'hébergeur les secrets via son gestionnaire de variables, jamais dans GitHub ou dans le code : `DATABASE_URL` (rôle applicatif dédié), `PGSSL=true`, `NODE_ENV=production`, `TROC_PUBLIC_BASE_URL`.
4. Monter un volume persistant privé pour `PHOTO_STORAGE_ROOT` ; le système de fichiers éphémère d'un conteneur ne convient pas aux photos.
5. Renseigner l'URL HTTPS réelle de l'API dans la configuration de build Flutter via `TROC_API_URL`.
6. Effectuer des tests réels : santé API, inscription/connexion, annonces, échanges, photos, droits PostgreSQL, puis build et essai Android.

## Limite importante

Le serveur refuse de démarrer en production si `DATABASE_URL` ou `PGSSL=true` est absent. Le stockage mémoire est réservé au développement et ses données ne sont pas persistantes. Le contrôle de pré-déploiement doit donc être exécuté et le service ne doit pas être annoncé comme opérationnel tant que PostgreSQL, HTTPS et le client Android ne sont pas réellement raccordés.

Aucun compte personnel, nom de société, mot de passe, jeton ou URL de connexion contenant un secret ne doit être ajouté au dépôt.


## Correctifs de sécurisation ajoutés le 21 décembre 2026

- Le serveur en production exige déjà `DATABASE_URL` et `PGSSL=true` ; il refuse de démarrer sans ces paramètres et ne bascule pas vers le stockage mémoire. Le mode mémoire est réservé au développement.
- Le script `scripts/migrate.js` exige maintenant `TROC_ALLOW_PRODUCTION_MIGRATIONS=true` si `NODE_ENV=production`. Ce paramètre constitue un opt-in explicite ; il ne remplace pas une sauvegarde vérifiée ni la revue du plan de migrations en lecture seule.
- Les photos sont stockées dans `PHOTO_STORAGE_ROOT`, par défaut `/app/var/private-photos` dans le conteneur. L'hébergeur doit monter un volume persistant à cet emplacement et accorder les droits d'écriture à l'utilisateur `node`.
- Run CI #28 (commit `8e859a3`) : analyse et tests Flutter réussis ; build Docker réussi ; contrôle syntaxique et 512 tests Node réussis (497 réussis, 15 ignorés) ; seule l'étape de vérification du manifeste a échoué, car `docs/PROJECT_STATE.md` avait changé sans mise à jour de son empreinte.
- Correction du manifeste enregistrée ensuite dans le commit `4fbe7cd` ; son empreinte et sa taille ont été recalculées et comparées à celles du fichier. Le workflow n'a pas encore été relancé sur ce commit : le succès CI global reste donc à confirmer.
- Sur la branche de test, les 33 fichiers de migration du dépôt ont été comparés un à un aux empreintes du registre PostgreSQL : 33/33 conformes. Schéma observé : 34 tables, 99 index, 64 clés étrangères et 245 contraintes CHECK. Le rôle `troc_runtime` s'est connecté et a lu la table applicative `users`.
- Les tables métier de test restent vides ; la base de production reste sans table TROC et n'a reçu aucune migration.

## Mise à jour du registre des migrations — 22 décembre 2026

Le dépôt contient désormais 35 migrations (001 à 035). Le contrôle Neon de test documenté plus haut portait sur les migrations 001 à 033 ; il ne prouve pas que les migrations 034 et 035 ont été appliquées à cette base. Le préflight pilote exige maintenant 35 migrations enregistrées et doit donc rester bloquant tant que l'état réel de la base n'a pas été vérifié et mis à niveau dans un environnement autorisé. Aucune migration de production n'est lancée par cette correction.
