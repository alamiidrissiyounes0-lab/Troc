# TROC 3.2 — protection des annonces engagées

## Problème traité
Avant 3.2, le dépôt PostgreSQL verrouillait les annonces pendant la création d'une proposition, mais ne conservait pas de réservation durable tant que tous les participants n'avaient pas consenti. Deux propositions concurrentes pouvaient donc référencer la même annonce pendant la négociation.

## Garantie ajoutée
La migration `009_active_listing_claims.sql` ajoute `listing_active_claims`, dont `listing_id` est la clé primaire. Un déclencheur crée la revendication au moment de l'insertion d'une ligne `exchange_listings`. La contrainte unique PostgreSQL arbitre les transactions concurrentes : une seule peut revendiquer l'annonce. L'autre échoue avec `LISTING_ALREADY_CLAIMED`.

Les revendications sont libérées lors de la suppression d'une affectation et lors du passage d'un échange à `COMPLETED`, `CANCELLED` ou `REJECTED`. Les états `IN_PROGRESS` et `DISPUTED` conservent la revendication.

## Déploiement prudent
1. Sauvegarder la base.
2. Vérifier les échanges actifs qui partagent déjà une annonce. La migration de reprise échoue volontairement en cas de conflit ; elle ne choisit pas arbitrairement un échange.
3. Appliquer les migrations 001 à 009 dans l'ordre sur une base de test dédiée.
4. Vérifier les revendications et les libérations avec deux connexions PostgreSQL concurrentes avant toute mise en production.

La migration 009 n'a pas été appliquée à une instance PostgreSQL réelle dans cet environnement. Les tests automatisés de cette version contrôlent le contrat SQL, pas le comportement d'un serveur PostgreSQL vivant.
