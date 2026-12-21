# Interface web TROC — jalon 3.22.0

## Contenu livré
- Première interface web responsive dans `web/` (HTML, CSS et JavaScript natif, sans dépendance de compilation).
- Accueil, présentation des principes TROC, exploration et filtres d'annonces (ville, catégorie, biens/services).
- Dialogues d'inscription et de connexion reliés à `/api/v1/auth/register` et `/api/v1/auth/login`.
- Formulaire de publication relié à `POST /api/v1/listings`.
- Affichage des annonces via `GET /api/v1/listings`.
- Rendu des données distantes via `textContent` et création de nœuds DOM ; pas d'injection `innerHTML`.
- Session attendue dans le cookie HTTP-only `troc_session`, avec `credentials: same-origin`.

## Déploiement et limites
- Cette interface est un premier client web, pas une application web complète ni un déploiement public.
- Servir le contenu de `web/` sur la même origine HTTPS que l'API, ou configurer un reverse proxy qui expose `/api/` sur cette même origine. Le cookie de session actuel est `Secure`; le parcours de connexion doit donc être testé sur HTTPS.
- Le serveur Node actuel n'héberge pas automatiquement le dossier `web/`. Le déploiement statique/reverse proxy est à configurer.
- Les échanges, la messagerie, les photos côté navigateur, les paramètres du compte, les outils de modération visuels, la gestion des erreurs avancée et l'accessibilité auditée restent à construire.
- Le client utilise les endpoints existants ; il ne crée pas de nouvelles garanties serveur. La sécurité et les validations restent du ressort de l'API.
- L'inscription crée le compte mais ne connecte pas automatiquement l'utilisateur ; il doit ensuite se connecter.


## Complément 3.23.0 — espace personnel
- Ajout d'un espace « Mon profil » dans le client web.
- Lecture et mise à jour du profil via `GET /api/v1/profile` et `PUT /api/v1/profile`.
- Champs : nom affiché, ville, biographie et visibilité PUBLIC/PRIVATE.
- Ajout de la déconnexion via `POST /api/v1/auth/logout`.
- Restauration de l'état de session au chargement en interrogeant le profil authentifié.
- La publication demande désormais une connexion côté interface ; l'API demeure l'autorité de sécurité.
- Pas de gestion des coordonnées personnelles, ni d'écran de profil public dans ce jalon.
