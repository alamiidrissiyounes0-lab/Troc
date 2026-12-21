# TROC — checklist de lancement pilote

## Conditions bloquantes avant toute ouverture publique

- [ ] Entité responsable, mentions légales, conditions d'utilisation et politique de confidentialité validées par un juriste compétent.
- [ ] Analyse des traitements de données et formalités applicables auprès de l'autorité compétente validées ; collecte limitée au strict nécessaire.
- [ ] Politique de modération, signalement, suspension, recours et conservation des preuves approuvée.
- [ ] Hébergement en HTTPS, secrets hors dépôt, comptes d'administration nominatifs et MFA disponible côté infrastructure.
- [ ] Sauvegarde PostgreSQL automatisée, restauration testée sur une instance distincte et procédure de retour arrière documentée.
- [ ] Migrations examinées avec `npm run db:plan`, puis appliquées sur préproduction avant production.
- [ ] Tests automatisés et tests PostgreSQL réels réussis ; tests navigateur réels et compilation Android validés.
- [ ] Aucun compte de démonstration, mot de passe par défaut ou donnée réelle dans les environnements de test.

## Déroulement recommandé du pilote

1. Ouvrir sur invitation à un groupe restreint dans une seule zone urbaine.
2. Commencer avec les annonces d'échange, de don, de prêt contre service et de prêt gratuit avec restitution. Présenter clairement les différences et les responsabilités physiques des membres.
3. Assurer une permanence de modération et de support pendant les premières semaines.
4. Examiner chaque semaine les incidents, demandes abandonnées, délais de mise en relation et retours des membres.
5. Élargir progressivement la zone uniquement si la qualité des échanges et la capacité de modération le permettent.

## Indicateurs à suivre

- Membres actifs hebdomadaires et annonces publiées par catégorie.
- Délai médian entre publication et première demande pertinente.
- Part des annonces recevant au moins une demande.
- Taux de demandes acceptées, remises confirmées et parcours achevés.
- Taux d'annulation, de non-présentation et de litige, ventilé par mode.
- Temps médian de première réponse de la modération et délai de résolution.
- Rétention à 7 et 30 jours, désabonnements et retours qualitatifs.

## Principes non négociables

TROC ne collecte, ne conserve et ne transfère pas d'argent entre membres. Aucun jeton ou crédit interne ne mesure une dette d'échange. Les différences de valeur éventuelles sont négociées directement entre les personnes, hors plateforme. Un don ne crée aucune contrepartie ; un prêt contre service doit décrire le bien, le service et les échéances avant acceptation ; un prêt gratuit n’exige que la restitution du même bien.

## Décision d'élargissement

Ne pas élargir le pilote sur la seule base du nombre d'inscriptions. Exiger une liquidité suffisante, un taux d'achèvement acceptable, des incidents maîtrisés, une modération capable de répondre et une restauration de sauvegarde démontrée.

## Exploitation technique — supervision des instances

- Utiliser `GET /health/live` pour la sonde de vie du processus : cette route ne dépend pas de PostgreSQL.
- Utiliser `GET /health/ready` pour la sonde de disponibilité : elle doit répondre 503 si le dépôt ne peut pas effectuer son contrôle de santé.
- Ne jamais exposer les détails de connexion, noms d'hôtes, identifiants, requêtes SQL ou messages d'erreur internes dans les réponses de santé.
- Configurer l'orchestrateur pour retirer du trafic une instance non prête, sans redémarrer en boucle un processus simplement parce que PostgreSQL est momentanément indisponible.
- En déploiement multi-instance, remplacer le limiteur de connexion local au processus par un limiteur partagé, atomique et centralisé. Le limiteur actuel est une protection de défense en profondeur, pas une protection globale distribuée.
- Définir des alertes sur les erreurs 5xx, les refus d'authentification, les délais de réponse, l'épuisement du pool PostgreSQL, les échecs de sauvegarde et le retard de la file de notifications.
- Ne conserver dans les journaux ni mots de passe, ni jetons de session, ni cookies, ni données privées des annonces.

## Parcours de refus d'un prêt

Le prêteur peut accepter ou refuser explicitement une demande en attente. Un refus termine la demande sans remise du bien et sans réservation durable de l'annonce. Le refus est distinct de l'annulation d'un prêt déjà accepté ; les deux restent visibles dans l'historique d'événements.


## Seuils de revue hebdomadaire — proposition à confirmer pendant le pilote

Ces seuils sont des repères de gestion initiaux, pas des garanties de qualité ni des critères automatiques de sanction. Les réviser après les premières cohortes :

- 100 % des litiges signalés doivent avoir un responsable de traitement identifié et un statut visible.
- Toute alerte de sécurité critique doit être prise en charge immédiatement ; suspendre les inscriptions si les comptes ou données semblent exposés.
- Viser une première réponse de modération en moins de 24 heures ouvrées ; publier les délais réels si la capacité est inférieure.
- Examiner manuellement toute hausse hebdomadaire marquée des annulations, absences ou litiges avant d'élargir la zone.
- Ne pas augmenter le nombre d'invitations tant que les sauvegardes/restaurations, la disponibilité et la capacité de modération ne sont pas démontrées.

## Contrôles de cohérence des dates de prêt

- La date de retour prévue doit être strictement postérieure à la date de création de la demande.
- L'échéance du service ne peut pas précéder l'échéance de retour du bien.
- Toute date système invalide doit être rejetée par une erreur métier explicite ; elle ne doit pas provoquer une exception technique générique.
- Un retard n'entraîne pas à lui seul une clôture ou une annulation automatique : les membres doivent pouvoir signaler un problème et utiliser le parcours de litige.

## Contrôle de cohérence de version — 3.116.0

- Les routes `/health`, `/health/live` et `/health/ready` doivent annoncer la même version que `package.json`.
- `mobile/pubspec.yaml` doit annoncer la même version sémantique que l'API ; le numéro de build Android reste indépendant.
- Vérifier ces trois routes sur l'instance déployée après chaque livraison, puis comparer la version affichée à celle du paquet livré.
- Une réponse de santé correcte ne prouve ni la qualité fonctionnelle de l'application ni la disponibilité des services externes de notification.

### En-têtes HTTP de sécurité (3.116.0)
- [ ] Vérifier en préproduction `Cross-Origin-Opener-Policy: same-origin`.
- [ ] Vérifier `X-Permitted-Cross-Domain-Policies: none` et `Permissions-Policy: camera=(), microphone=()`.
- [ ] Vérifier `Cache-Control: no-store` sur les réponses contenant des données de compte.
- [ ] Définir et tester une CSP adaptée aux scripts/styles réellement utilisés avant activation en production ; ne pas appliquer une politique restrictive à l'aveugle, car elle pourrait casser l'interface.
- [ ] Vérifier HTTPS et HSTS au niveau du proxy d'entrée, avec une configuration adaptée au domaine de production.
