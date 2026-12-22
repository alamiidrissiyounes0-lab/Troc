> **État vérifié — 22 décembre 2026, après réussite du workflow Android #51058145076.**  
> Référence du build Android : commit `f5f4d96a216ab19372c66788afb2c2a7bacce503` ; la PR #10 a synchronisé la documentation et a été fusionnée dans `main` au commit `2dfa4803ff40bb8c8c2e5a20ef3776f04bdd1c83`. Le manifeste recense 266 fichiers. Les PR #8, #9 et #10 sont intégrées. La CI qualité #51058145216 a réussi ses trois jobs avant le commit automatique du manifeste ; le workflow Android #51058145076 a ensuite réussi Flutter analyse/tests, build APK debug, contrôles Node, tests Node, vérification du manifeste, build Docker, téléversement de l’artefact et commit du manifeste.
> Artefact vérifié : `troc-android-debug-apk` (77 803 209 octets), contenant `app-debug.apk` (156 733 298 octets). Conservation GitHub jusqu’au 29 décembre 2026 à 12:38 UTC. Il s’agit d’un APK **debug**, pas d’une version signée de publication.
> Neon test : migrations 001–035 présentes, empreintes 35/35 concordantes. Les tests PostgreSQL live restent non exécutés faute de `TROC_TEST_DATABASE_URL`/`TROC_RUNTIME_TEST_DATABASE_URL`. La base de production reste non migrée.
> L’identifiant Android `com.example.troc_mobile` et la signature debug sont provisoires ; l’URL HTTPS de l’API de production n’est pas configurée. Aucun déploiement public n’est prêt.
> Règles produit maintenues : échanges directs à 2, circulaires à 3 ou 4 participants maximum (initiateur inclus), sans argent dans le troc ni crédits/tokens internes ; prêts gratuits et prêts contre service conservés.

# TROC — état de déploiement vérifié (3.172.0)

Dernière vérification du dépôt : 22 décembre 2026.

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

- Branche Neon de test : `br-shy-pond-bna6c87u`, base `troc_test` ; migrations 001 à 035 présentes et empreintes 35/35 concordantes.
- Branche Neon de production : `br-misty-block-bnasqx2p`, base `neondb` ; aucune table applicative TROC n'a été créée.
- Le rôle technique `troc_runtime` a été vérifié sur la base de test pour les permissions applicatives attendues.
- La production n'a pas été migrée. Aucune migration ni écriture n'a été lancée sur la base de production.

## Blocages avant une vraie mise en service

1. Choisir et configurer un hébergeur HTTPS pour l'API Node/Docker.
2. Préparer la base de production et appliquer les 35 migrations après sauvegarde vérifiée, plan relu et validation explicite.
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

Vérification Neon de test actualisée le 22 décembre 2026 : les 35 migrations (001 à 035) sont enregistrées dans `troc_test` et leurs 35 empreintes SHA-256 correspondent aux fichiers du dépôt. Cette vérification porte uniquement sur la branche de test ; aucune migration de production n'a été lancée.
