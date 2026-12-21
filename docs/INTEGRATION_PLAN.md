# TROC 2.0 — contrat d'assemblage

## But
Créer un point d'entrée API commun et fixer le premier contrat métier partagé. Cette version est un noyau d'intégration démonstratif, pas encore l'application complète.

## Contrat d'échange
Les états canoniques sont `PROPOSED`, `NEGOTIATING`, `ACCEPTED`, `IN_PROGRESS`, `COMPLETED`, `CANCELLED`, `REJECTED`, `DISPUTED`. L'acceptation exige le consentement enregistré de chaque participant. La clôture exige une confirmation individuelle de chaque participant. Un acteur extérieur ne peut pas modifier l'échange. Les états terminaux ne peuvent pas être rouverts.

## Endpoints présents
- `GET /health` : contrôle de disponibilité du processus.
- `GET /api/v1/meta` : version et capacités effectivement présentes.
- `POST /api/v1/exchanges/:id/transition` : contrôle et enregistrement d'une transition dans l'adaptateur mémoire.

## Adaptateur de données
Le dépôt inclus est volontairement en mémoire et réservé au développement. Il ne fournit ni persistance durable, ni transactions atomiques inter-annonces, ni authentification. Ne pas exposer ce serveur sur Internet et ne pas y placer de données personnelles réelles.

## Assemblage restant
1. Réunir les modules antérieurs dans un dépôt unique après récupération de leurs archives sources.
2. Définir le schéma PostgreSQL canonique et les migrations ordonnées.
3. Implémenter transactions SQL pour réservation simultanée de toutes les annonces ou aucune.
4. Ajouter authentification, sessions, rôles et autorisation serveur.
5. Brancher messagerie, outbox, modération, médias privés et administration sur les mêmes identifiants et événements.
6. Ajouter tests d'intégration PostgreSQL, tests de concurrence, sécurité et parcours web/mobile.

## Traçabilité
Les archives 1.1 à 1.8 ne sont pas présentes dans l'espace de travail de cette exécution. Le présent livrable ne prétend donc pas les avoir fusionnées. Les résultats de tests antérieurs sont conservés comme validations rapportées dans l'historique, sans être déclarés retestés ici.


## Étape 3.0 — unification du stockage mémoire
Le dépôt mémoire expose maintenant un magasin d’échanges partagé par `getExchange` / `saveExchange` et par les méthodes spécialisées du workflow. La route générique `/transition` refuse explicitement les échanges workflow-managed afin d’éviter de contourner les invariants de consentement, réservation, démarrage et clôture. Les validations 3.0 sont ciblées sur ces deux corrections.

## Étapes suivantes
1. Établir un contrat unique de dépôt partagé par PostgreSQL et mémoire.
2. Exécuter les migrations 001–007 sur une base PostgreSQL jetable et tester chaque parcours réel.
3. Ajouter des tests de concurrence pour réservation et expiration.
4. Raccorder un fournisseur de notifications après choix et vérification de ses conditions.
5. Intégrer les interfaces web/mobile au même contrat API, puis effectuer les contrôles de sécurité et de conformité avant pilote.
