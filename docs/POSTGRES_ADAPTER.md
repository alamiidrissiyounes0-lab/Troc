# Adaptateur PostgreSQL — TROC 2.2

L'API choisit l'adaptateur PostgreSQL lorsque `DATABASE_URL` est défini. Sans cette variable, elle conserve l'adaptateur mémoire de développement. Le paquet `pg` est une dépendance déclarée.

## Démarrage local

1. Installer Node.js 20+ et PostgreSQL.
2. Créer une base dédiée au développement.
3. Installer les dépendances avec `npm install`.
4. Examiner puis appliquer manuellement, dans l'ordre, `database/migrations/001_core_schema.sql` et `002_atomic_listing_reservation.sql` sur cette base dédiée.
5. Définir `DATABASE_URL` et lancer `npm start`.

Aucune migration n'est exécutée automatiquement. Ne pas utiliser une base de production pour les premiers essais.

## Limites connues

- Les tests de cette version utilisent un pool simulé ; aucune instance PostgreSQL réelle n'est disponible dans cet environnement de construction.
- Le contrat HTTP existant et la politique d'échange ne couvrent pas encore l'ensemble des commandes utilisateurs.
- La création d'échanges, les consentements, les réservations et la gestion complète des annonces doivent encore être raccordés à des transactions SQL dédiées.
- L'authentification et l'autorisation des routes restent à intégrer avant toute exposition publique.
