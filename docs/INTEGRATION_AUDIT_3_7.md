# Audit d'intégration TROC 3.7

## Parcours effectivement présent dans le noyau API
1. Inscription : `POST /api/v1/auth/register`.
2. Connexion : `POST /api/v1/auth/login` (cookie de session HttpOnly).
3. Publication : `POST /api/v1/listings` (authentification requise ; propriétaire attribué côté serveur).
4. Recherche : `GET /api/v1/listings` (annonces publiées seulement).
5. Proposition : `POST /api/v1/exchanges` (authentification requise).
6. Révision : `PUT /api/v1/exchanges/:id/revision`.
7. Consentement : `POST /api/v1/exchanges/:id/consent`.
8. Démarrage : `POST /api/v1/exchanges/:id/start`.
9. Confirmation de fin : `POST /api/v1/exchanges/:id/confirm-completion`.
10. Déconnexion : `POST /api/v1/auth/logout`.

## Écart corrigé
L'adaptateur PostgreSQL s'appuie sur les revendications SQL de la migration 009. L'adaptateur mémoire n'appliquait pas la même règle. La 3.7 ajoute cette parité afin que les tests locaux ne donnent pas un comportement moins strict que la règle métier PostgreSQL.

## Fonctions encore non intégrées ou non démontrées de bout en bout
- Messagerie et conversations : modules antérieurs documentés mais non assemblés dans ce noyau API.
- Photos : stockage privé et autorisations documentés dans les livraisons précédentes, non raccordés aux routes du noyau actuel.
- Profils complets, avis/réputation, signalements, blocages et interface d'administration : ne sont pas démontrés dans le serveur unifié actuel.
- Notifications : outbox et worker existent ; aucun fournisseur FCM/APNs/Web Push/SMS n'est raccordé.
- Interface web et applications Flutter : non présentes dans ce paquet 3.6.
- PostgreSQL réel : aucune migration ni transaction n'a été exécutée sur un serveur réel dans cet environnement.

## Conclusion
Le paquet constitue un noyau API Node.js testable avec adaptateur mémoire ou PostgreSQL. Il ne constitue pas encore une application complète prête au pilote ou à la commercialisation. La prochaine priorité est une validation sur PostgreSQL réel, puis l'intégration des modules manquants au même contrat API.
