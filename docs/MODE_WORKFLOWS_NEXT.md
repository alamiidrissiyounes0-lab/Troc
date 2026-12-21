# TROC — parcours à finaliser pour DONNER et PRÊTER CONTRE SERVICE

Ce document fixe les règles produit avant toute implémentation transactionnelle. Il ne prétend pas que ces parcours sont déjà opérationnels.

## DONNER — remise gratuite sans contrepartie

1. Le bénéficiaire authentifié envoie une demande de réception à l'auteur de l'annonce.
2. La demande ne contient aucun champ « service en retour », aucune valeur à compenser et aucune obligation de réciprocité.
3. Le donneur accepte ou refuse. Tant qu'il n'a pas accepté, l'annonce reste disponible et plusieurs demandes peuvent être reçues.
4. À l'acceptation, une transaction réserve l'annonce et refuse/ferme les autres demandes encore en attente.
5. Les deux personnes conviennent d'un rendez-vous sûr sans publier d'adresse privée.
6. Le donneur confirme la remise ; le bénéficiaire confirme la réception. En cas de désaccord, le parcours passe en signalement, sans marquer automatiquement le don comme terminé.
7. Après confirmation bilatérale, l'annonce passe à l'état terminé et ne peut plus être réclamée.

Principes : aucune dette, aucun service, aucun paiement, aucun crédit, aucun token et aucune demande de retour au bénéficiaire.

## PRÊTER CONTRE SERVICE — deux engagements liés

1. L'annonce porte obligatoirement sur un bien physique et décrit précisément le service attendu.
2. Le bénéficiaire propose une durée, une date/échéance de restitution et les modalités pratiques du service.
3. Le prêteur accepte explicitement les conditions : bien, état déclaré, durée, service attendu, échéance et modalités de remise/restitution.
4. Toute modification substantielle invalide l'accord précédent et exige un nouvel accord des deux personnes.
5. Le bien est remis ; chaque partie confirme la remise/réception.
6. Le service est réalisé et confirmé par le prêteur ; le bien est restitué et confirmé par son propriétaire.
7. Le prêt n'est terminé que lorsque les deux obligations — service convenu et restitution du bien — sont confirmées. Un désaccord ouvre un signalement et bloque la clôture normale.

Le prêt contre service n'est ni un don, ni un prêt gratuit, ni un échange classique. TROC facilite l'accord et conserve son historique ; il ne garantit pas matériellement le bien ou l'exécution du service.

## Exigences techniques avant ouverture

- États dédiés, historiques immuables et journal d'événements.
- Consentement bilatéral et réservation atomique du bien.
- Contrôles d'accès stricts : seul le propriétaire accepte les demandes ; seuls les deux participants confirment leurs obligations.
- Idempotence des actions, prévention des doubles acceptations et gestion des expirations.
- Annulation et libération de réservation définies sans créer d'obligation fictive.
- Signalement/litige, suspension des actions sensibles et audit de modération.
- Notifications privées, tests de concurrence PostgreSQL et parcours web/mobile.

## Non inclus à ce stade

Les demandes de don, contrats de prêt contre service, confirmations de restitution et résolution dédiée des litiges ne sont pas encore des workflows opérationnels complets dans la version 3.99. La version actuelle ne doit donc pas être présentée comme une application prête à gérer ces engagements de bout en bout.

## 3.101.0 — prêt contre service (première intégration API)
- Routes HTTP : `POST /api/v1/listings/:id/loan-requests`, `GET /api/v1/my/loans`, `POST /api/v1/loans/:id/actions`.
- L'adaptateur mémoire relie les demandes aux annonces `LOAN_FOR_SERVICE`, vérifie que le service demandé correspond à celui publié, réserve l'annonce à l'acceptation et la republie si le prêteur annule avant remise.
- Le parcours métier exige remise, restitution déclarée puis confirmée, service déclaré puis confirmé; les litiges bloquent la clôture.
- Limite majeure : cette intégration est disponible dans l'adaptateur mémoire de développement uniquement. Le dépôt PostgreSQL, les transactions/contraintes SQL, notifications et interfaces web/mobile restent à intégrer avant tout usage réel ou production.
