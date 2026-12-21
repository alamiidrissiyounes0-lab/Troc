# TROC — cycle de prêt contre service (3.100)

Le prêt contre service est un engagement distinct du don et de l'échange. Le propriétaire prête temporairement un bien matériel ; l'emprunteur s'engage à effectuer le service décrit et accepté avant la remise. Aucun paiement, jeton ou crédit TROC n'intervient.

## Cycle prévu

1. `REQUESTED` — l'emprunteur demande le prêt ; le service et les deux échéances sont définis.
2. `ACCEPTED` — le propriétaire accepte explicitement les conditions.
3. `ITEM_HANDED_OVER` — le propriétaire confirme la remise du bien.
4. `ITEM_RETURNED_PENDING_CONFIRMATION` — l'emprunteur signale avoir rendu le bien.
5. `ITEM_RETURNED` — le propriétaire confirme la restitution.
6. `SERVICE_REPORTED` — l'emprunteur indique avoir effectué le service convenu.
7. `COMPLETED` — le propriétaire confirme que le service a été effectué.

À tout moment pendant un état actif, chaque partie peut ouvrir un litige avec un motif circonstancié ; le dossier passe en `DISPUTED`. Le propriétaire peut annuler une demande avant la remise du bien. Les états terminaux ne peuvent pas être modifiés.

## Règles de sécurité métier

- Le propriétaire seul accepte et remet le bien.
- L'emprunteur seul signale la restitution et l'exécution du service.
- Le propriétaire confirme la restitution et l'exécution du service.
- Le prêt ne peut pas être déclaré terminé sur la seule restitution du bien.
- Un tiers ne peut effectuer aucune action sur le dossier.
- Le motif de litige doit comporter au moins 10 caractères.
- Les dates doivent être cohérentes : échéance de restitution future et échéance du service égale ou postérieure.

## Portée de la version 3.100

Le module `src/domain/loan-for-service-workflow.js` formalise et teste les règles métier ci-dessus. Il s'agit du noyau de domaine, pas encore d'un parcours API persistant ou d'une interface complète. L'intégration aux adaptateurs mémoire/PostgreSQL, aux notifications, à l'administration des litiges et aux clients web/mobile reste nécessaire avant mise en production.
