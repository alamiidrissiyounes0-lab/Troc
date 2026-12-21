# TROC — séparation des accès PostgreSQL

## Modèle de rôles

- `neondb_owner` : administration et exécution des migrations uniquement. Ne jamais l'utiliser dans `DATABASE_URL` du serveur TROC.
- `troc_app` : rôle de groupe `NOLOGIN`, limité à la base et au schéma `public`. Il porte les droits DML minimaux nécessaires aux dépôts de l'application.
- `troc_runtime` : rôle de connexion `LOGIN` créé avec Neon en accès `read_only`, puis membre de `troc_app`. Son mot de passe est géré par Neon et doit être stocké dans le gestionnaire de secrets de l'hébergeur, jamais dans Git.

## Installation

1. Appliquer les migrations de schéma sur une base cible dédiée.
2. Exécuter `database/operations/postgres-runtime-role.sql` en tant que propriétaire de la base.
3. Dans Neon, créer le rôle `troc_runtime` avec accès `read_only`, limité à la base TROC et au schéma `public`.
4. Le script SQL rattache automatiquement `troc_runtime` à `troc_app` s'il existe déjà. Sinon, exécuter `GRANT troc_app TO troc_runtime;` après sa création. Le rôle Neon `read_only` peut avoir reçu un droit de lecture direct sur toutes les tables : le script retire explicitement aussi ce droit sur `troc_schema_migrations`.
5. Récupérer la chaîne de connexion de `troc_runtime`, la placer dans le secret `DATABASE_URL` de l'hébergement et activer `PGSSL=true`.
6. Conserver les migrations sur un compte propriétaire séparé. Ne jamais donner à `troc_runtime` le droit `CREATE` sur le schéma ou des droits sur `troc_schema_migrations`.

## Droits accordés

Le rôle applicatif reçoit `SELECT`, `INSERT`, `UPDATE`, `DELETE` sur les tables fonctionnelles TROC et `USAGE`, `SELECT` sur les séquences. Il reçoit `SELECT` sur la vue `admin_audit_journal`. La table `troc_schema_migrations` reste réservée au propriétaire.

La fonction `reserve_exchange_listings(uuid)` est exécutable par le runtime, car le dépôt PostgreSQL l'appelle explicitement. Les fonctions déclencheurs TROC ne sont pas directement exécutables par le runtime ni par `PUBLIC`; PostgreSQL peut toujours les appeler depuis leurs déclencheurs.

Les privilèges par défaut sont configurés pour les futurs objets créés par `neondb_owner`. Le script de migration révoque explicitement les droits de `troc_app` et de `troc_runtime` sur `troc_schema_migrations`, même si les privilèges par défaut ou le profil Neon `read_only` viennent de s'appliquer.

## Limite de sécurité actuelle

Le backend utilise un pool PostgreSQL commun aux parcours membres et aux opérations d'administration. Le rôle `troc_app` a donc accès aux tables d'audit et de décision dont ces opérations ont besoin. Les contrôles d'autorisation restent dans le serveur HTTP. Une séparation stricte des accès membre/admin demanderait un pool et des dépôts distincts, ce qui n'est pas encore implémenté.

Aucune politique RLS n'est activée : le backend ne définit pas encore d'identité utilisateur PostgreSQL par transaction. Activer RLS maintenant risquerait de bloquer des parcours légitimes ou de créer une fausse isolation.

## Vérifications à refaire après chaque migration

- `troc_runtime` n'est ni superutilisateur, ni créateur de rôles/bases, ni `BYPASSRLS`.
- `troc_runtime` n'a pas `CREATE` sur `public` et aucun droit sur `troc_schema_migrations`.
- Le préflight et les migrations utilisent le compte propriétaire ; les tests d'intégration utilisent `TROC_RUNTIME_TEST_DATABASE_URL` pour vérifier les vrais droits runtime.
- `troc_runtime` peut créer un compte de test, une annonce, une chaîne circulaire, un message, une notification, un don, un prêt gratuit et un prêt contre service.
- Les déclencheurs de réservation, de libération, de notification et de modération photo fonctionnent sans `EXECUTE` public.
- Les tests d'intégration sont exécutés uniquement sur une base dont le nom contient `test`.
