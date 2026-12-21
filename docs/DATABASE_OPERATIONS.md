# TROC 3.3 — installation et opérations PostgreSQL

## Prérequis
- Node.js 20 ou supérieur.
- PostgreSQL 16 recommandé.
- `pg_dump`, `pg_restore` et `psql` pour sauvegarde/restauration et diagnostic.
- Docker Compose facultatif pour l'environnement local.

## Démarrage PostgreSQL local
1. Copier `.env.example` vers `.env` et remplacer le mot de passe par un secret aléatoire long.
2. `docker compose up -d postgres`.
3. Exporter `DATABASE_URL` et `PGSSL=false` dans le shell, ou charger les variables de `.env` avec un outil adapté.
4. `npm install` puis `npm run migrate`.
5. `npm test` puis `npm start`.

Le port PostgreSQL est lié à `127.0.0.1` uniquement dans le compose local. Ne pas exposer directement PostgreSQL à Internet. En production, utiliser un service managé ou un réseau privé, TLS et des secrets gérés hors du dépôt.

## Migrations
- Les fichiers `database/migrations/NNN_*.sql` sont exécutés dans l'ordre. Chaque fichier et sa ligne de suivi sont validés dans une seule transaction (les enveloppes `BEGIN`/`COMMIT` des fichiers sont retirées par le runner).
- `troc_schema_migrations` conserve le nom et le SHA-256 de chaque migration appliquée.
- Un verrou consultatif PostgreSQL empêche deux exécutions simultanées du runner.
- Une migration déjà appliquée dont le contenu change provoque `MIGRATION_CHECKSUM_MISMATCH`. Ne jamais modifier une migration déjà déployée : créer une migration suivante.
- Les migrations ne sont pas lancées automatiquement au démarrage du serveur.
- Les migrations existantes doivent conserver une enveloppe `BEGIN`/`COMMIT` simple ; le runner la retire puis pilote la transaction atomique avec le journal.

## Sauvegarde
Avec `DATABASE_URL` défini : `./scripts/backup.sh`. Le script crée un dump PostgreSQL custom, vérifie qu'il est lisible et écrit un fichier SHA-256. Copier ensuite les deux fichiers vers un stockage distinct, chiffré et à accès restreint. Une sauvegarde restée sur le même disque que la base ne protège pas contre la perte de ce disque.

## Restauration
La restauration remplace les objets correspondants dans la base cible. Vérifier soigneusement `DATABASE_URL`, puis lancer :

`BACKUP_FILE=./backups/troc-YYYYMMDDTHHMMSSZ.dump CONFIRM_RESTORE=YES_REPLACE_DATABASE ./scripts/restore.sh`

Effectuer d'abord un exercice de restauration dans une base isolée. Contrôler ensuite le schéma, les migrations, les comptes, les annonces et les échanges. Ne jamais tester la restauration directement sur la base de production.

## Limites de validation de cette livraison
L'environnement de génération ne dispose ni de Docker ni de client/serveur PostgreSQL. Les scripts et le contrat des migrations sont testés localement, mais aucune migration n'a été appliquée à PostgreSQL réel, aucun dump réel n'a été restauré et aucune mesure de temps de reprise n'est revendiquée.
