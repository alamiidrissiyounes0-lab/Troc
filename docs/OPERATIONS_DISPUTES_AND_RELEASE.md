# TROC — procédure opérationnelle : litiges et préparation de version

## Traitement d'un litige de don

1. Vérifier que le compte administrateur est actif et que le rôle `ADMIN` est attribué par la procédure de bootstrap sécurisée. Ne jamais promouvoir un compte depuis l'interface publique.
2. Ouvrir « Administration · litiges » et consulter les deux identifiants de membres, l'annonce, le motif et l'état précédent.
3. Examiner les éléments disponibles hors de l'interface si nécessaire. Ne pas demander de données personnelles superflues et ne pas publier le motif interne de décision.
4. Choisir `RESUME` si le parcours peut reprendre, ou `CANCEL` uniquement si la remise physique n'a pas été déclarée. La raison administrative doit comporter au moins 10 caractères.
5. Vérifier que le litige a quitté la file. Les deux membres reçoivent une notification sans le motif confidentiel de l'administration.
6. Si l'objet a déjà été remis, ne pas annuler artificiellement le don. Le litige doit être traité sans falsifier l'historique matériel.

## Préparation technique avant déploiement

- Faire une sauvegarde PostgreSQL et tester sa restauration sur une instance distincte.
- Exécuter `npm run postgres:preflight` avec une `DATABASE_URL` de test dédiée.
- Examiner `npm run db:plan` ; toute dérive de checksum ou migration inconnue bloque la mise en production.
- Appliquer les migrations uniquement après validation du plan et dans une fenêtre contrôlée avec sauvegarde vérifiée.
- Exécuter `npm run test:postgres` sur une base jetable, puis `npm test`, `npm run check` et `npm run release:verify`.
- Vérifier les parcours avec deux comptes membres et un compte admin, y compris les refus d'accès, les doubles résolutions, l'annulation après remise et l'isolation des notifications.
- Compiler et tester Flutter sur appareils Android/iOS pris en charge ; exécuter des tests navigateur réels pour le tableau de bord web.
- Vérifier HTTPS, secrets, sauvegardes, journaux, limitation de débit, politique de conservation et procédure d'incident avant ouverture publique.

## Limites fonctionnelles

TROC facilite la mise en relation et la traçabilité des décisions ; il ne garantit ni l'état physique d'un objet, ni la réalisation d'un service, ni l'exécution d'une rencontre. L'administration ne doit jamais prétendre arbitrer matériellement un échange qu'elle n'a pas observé.


## Critères Go/No-Go du pilote

Le pilote reste fermé tant que les contrôles bloquants suivants ne sont pas tous documentés comme réussis :

- **Base** : migrations 001–033 appliquées sur une base de préproduction jetable ; `db:plan` sans dérive ; tests PostgreSQL live réussis (aucun test live ignoré).
- **Restauration** : sauvegarde restaurée sur une instance distincte, avec vérification du nombre de migrations et de l'intégrité des données restaurées.
- **Sécurité** : HTTPS actif, secrets hors dépôt, compte administrateur initial créé par bootstrap, révocation de session vérifiée, limitation de débit vérifiée derrière le proxy réel.
- **Clients** : application Flutter compilée en mode release et testée sur au moins un appareil Android physique ; parcours web testés dans un navigateur réel sur mobile et ordinateur.
- **Parcours métier** : scénarios d'échange direct et circulaire, don, prêt contre service, refus, expiration, litige et reprise après litige testés avec plusieurs comptes.
- **Exploitation** : canal de support opérationnel, procédure de signalement et de suspension connue, responsable de modération désigné, surveillance et alertes vérifiées.
- **Vie privée** : politique de confidentialité, durée de conservation, droits des membres et obligations CNDP validés avant collecte réelle de données de membres du pilote.

Les tests contractuels et mémoire ne remplacent aucun de ces essais de préproduction. Un statut « non exécuté » est un blocage, pas une réussite implicite.
