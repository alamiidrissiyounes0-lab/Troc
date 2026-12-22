> **État vérifié — 22 décembre 2026, après réussite du workflow Android #51058145076.**  
> Référence du build Android : commit `f5f4d96a216ab19372c66788afb2c2a7bacce503` ; la PR #10 a synchronisé la documentation et a été fusionnée dans `main` au commit `2dfa4803ff40bb8c8c2e5a20ef3776f04bdd1c83`. Le manifeste recense 266 fichiers. Les PR #8, #9 et #10 sont intégrées. La CI qualité #51058145216 a réussi ses trois jobs avant le commit automatique du manifeste ; le workflow Android #51058145076 a ensuite réussi Flutter analyse/tests, build APK debug, contrôles Node, tests Node, vérification du manifeste, build Docker, téléversement de l’artefact et commit du manifeste.
> Artefact vérifié : `troc-android-debug-apk` (77 803 209 octets), contenant `app-debug.apk` (156 733 298 octets). Conservation GitHub jusqu’au 29 décembre 2026 à 12:38 UTC. Il s’agit d’un APK **debug**, pas d’une version signée de publication.
> Neon test : migrations 001–035 présentes, empreintes 35/35 concordantes. Les tests PostgreSQL live restent non exécutés faute de `TROC_TEST_DATABASE_URL`/`TROC_RUNTIME_TEST_DATABASE_URL`. La base de production reste non migrée.
> L’identifiant Android `com.example.troc_mobile` et la signature debug sont provisoires ; l’URL HTTPS de l’API de production n’est pas configurée. Aucun déploiement public n’est prêt.
> Règles produit maintenues : échanges directs à 2, circulaires à 3 ou 4 participants maximum (initiateur inclus), sans argent dans le troc ni crédits/tokens internes ; prêts gratuits et prêts contre service conservés.

# TROC — procédure de validation PostgreSQL réelle

Ce document décrit une validation d'intégration sur une base **jetable dédiée aux tests**. Il ne constitue pas une preuve que PostgreSQL a été exécuté : la preuve doit venir d'un journal d'exécution conservé dans `docs/VALIDATION_LEDGER.md`.

## 1. Prérequis

- Node.js 20 ou supérieur et npm.
- Docker Engine et le plugin `docker compose` (ou un PostgreSQL 16 administré séparément).
- Une base isolée dont le nom contient explicitement `test`, par exemple `troc_test`.
- Aucun compte, mot de passe, dump ou jeu de données de production dans cet environnement.

## 2. Démarrer une instance isolée avec Compose

Depuis la racine du projet, créer un fichier `.env.test` local (ne pas le committer) :

```dotenv
POSTGRES_DB=troc_test
POSTGRES_USER=troc_test_owner
POSTGRES_PASSWORD=replace-with-a-long-random-test-only-password
POSTGRES_PORT=55432
```

Créer également un compte runtime de test séparé, sans droits DDL, et conserver ses identifiants dans un secret local non commité. Le script `database/operations/postgres-runtime-role.sql` décrit les droits du rôle de groupe `troc_app`.

Démarrer un projet Compose distinct. Le nom de projet isole également le volume Docker de cette instance :

```bash
docker compose --env-file .env.test -p troc-postgres-test up -d
```

Attendre l'état `healthy` :

```bash
docker compose --env-file .env.test -p troc-postgres-test ps
```

Si le port `55432` est déjà utilisé, choisir un autre port libre dans `.env.test` et l'utiliser dans l'URL ci-dessous.

## 3. Installer et lancer les contrôles

```bash
npm ci
npm run check
npm test
```

Configurer ensuite l'URL de la base dédiée. Adapter le mot de passe et le port ; encoder les caractères réservés d'un mot de passe dans une URL.

```bash
# Compte propriétaire : préflight et migrations uniquement.
export TROC_TEST_DATABASE_URL='postgresql://troc_test_owner:owner-test-password@127.0.0.1:55432/troc_test'
# Compte applicatif : exécution des 15 tests d'intégration live.
export TROC_RUNTIME_TEST_DATABASE_URL='postgresql://troc_runtime:runtime-test-password@127.0.0.1:55432/troc_test'
export PGSSL=false
npm run test:postgres
```

Le script `test:postgres` refuse de continuer si l'URL propriétaire ou l'URL runtime est invalide, si la base ne contient pas clairement `test`, ou si les deux URL ne ciblent pas le même nom de base. Il utilise le compte propriétaire pour le préflight et les migrations, puis `TROC_RUNTIME_TEST_DATABASE_URL` pour lancer `tests/postgres-live.integration.test.mjs`. Si l'URL runtime n'est pas fournie, il retombe sur l'URL propriétaire pour compatibilité, mais cette exécution ne valide pas le principe du moindre privilège.

**Attention :** cette commande modifie le schéma de la base ciblée et crée/supprime des données de test. Ne jamais lui fournir l'URL d'une base de production, de préproduction avec données utiles ou d'une base personnelle.

## 4. Scénarios live actuellement présents

Le fichier `tests/postgres-live.integration.test.mjs` contient quinze scénarios :

1. le registre indique les 35 migrations (001 à 035) ;
2. deux échanges concurrents ne peuvent pas revendiquer la même annonce ;
3. une réservation invalide annule toutes les écritures de réservation de la transaction ;
4. la messagerie persiste les messages et refuse la lecture par un non-participant ;
5. `LISTEN/NOTIFY`, l'outbox durable et les accusés de lecture sont cohérents ;
6. le changement de mot de passe met à jour le hash attendu et révoque les sessions dans la même transaction ;
7. l'inscription et le cycle de vie des sessions persistent via le dépôt PostgreSQL ;
8. le dépôt d'annonces applique les règles de propriété et de visibilité publique ;
9. une chaîne circulaire à trois participants réserve toutes les annonces atomiquement ;
10. une chaîne circulaire à quatre participants exige le consentement unanime et réserve chaque annonce ;
11. deux créations concurrentes ne peuvent pas revendiquer deux fois la même annonce ;
12. des échanges concurrents avec un ordre inversé d'annonces acquièrent les réservations sans interblocage ;
13. un don suit les étapes acceptation, remise et confirmation de réception ;
14. un prêt gratuit suit la remise et la restitution du même bien, sans service ni paiement ;
15. un prêt contre service suit séparément la restitution du bien et la confirmation du service convenu.

Les tests 13 à 15 viennent d'être ajoutés mais doivent encore être exécutés sur une base PostgreSQL jetable. La livraison vers un fournisseur externe de notifications, le frontend navigateur et la compilation Android restent hors de cette suite.

## 5. Accès applicatif

Le modèle de rôles et le script de droits minimaux sont décrits dans `docs/POSTGRESQL_RUNTIME_ACCESS.md` et `database/operations/postgres-runtime-role.sql`. Le compte runtime ne doit pas être propriétaire de la base ni pouvoir modifier les migrations.

## 6. Preuves à conserver

Pour une validation reproductible, consigner dans `docs/VALIDATION_LEDGER.md` :

- date et version du code ;
- version serveur PostgreSQL (`SELECT version();`) ;
- nom de la base de test (jamais les identifiants) ;
- résultat de `npm run check`, `npm test` et `npm run test:postgres` ;
- nombre de tests passés/échoués/ignorés ;
- résultat du contrôle de migration (`npm run db:status`) ;
- anomalies, corrections et tests relancés.

Ne pas consigner de mot de passe, URL complète contenant des identifiants, données personnelles, jeton ou secret.

## 7. Arrêt et suppression de l'environnement jetable

Après avoir conservé les journaux nécessaires :

```bash
docker compose --env-file .env.test -p troc-postgres-test down -v
```

L'option `-v` supprime le volume de données de cette instance de test. Vérifier le nom du projet avant cette commande : elle est destructive pour le volume associé.

## 8. Validation d'une base existante

Ne pas lancer `npm run test:postgres` sur une base existante qui contient des données utiles. Pour un environnement de préproduction ou de production, établir une sauvegarde vérifiée, tester la restauration sur une copie isolée, examiner `npm run db:status` et organiser une procédure de migration séparée avec retour arrière documenté. Le runner de migrations ne remplace ni une sauvegarde ni une stratégie de restauration.
