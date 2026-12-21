# TROC mobile — fondation 3.66.0

## Ce qui est livré
- Projet Flutter initial sous `mobile/`, cible Android/iOS via Flutter.
- Écran de connexion avec adresse HTTPS d'API configurable.
- Client HTTP commun qui ajoute le jeton Bearer aux requêtes authentifiées.
- Stockage du jeton dans `flutter_secure_storage` (Keychain iOS / stockage sécurisé Android selon le plugin).
- Écran d'accueil initial et lecture de `GET /api/v1/my/exchanges`.
- Déconnexion serveur puis suppression locale du jeton.
- Endpoint natif `POST /api/v1/auth/token` : authentifie comme le login web, renvoie un jeton Bearer et les métadonnées du compte sans modifier le flux cookie du navigateur.

## Configuration
Remplacer l'adresse d'exemple `https://api.example.com` par l'URL HTTPS du serveur TROC déployé. Ne pas utiliser HTTP en production. Les identifiants et jetons ne doivent jamais être journalisés.

## Limites explicites
- Flutter et Dart n'étaient pas installés dans l'environnement de cette livraison : `flutter pub get`, analyse Dart, tests Flutter et builds Android/iOS n'ont pas été exécutés.
- Le client mobile est une fondation de connexion et de lecture des échanges, pas une application fonctionnelle complète.
- Inscription UI, annonces, recherche, photos, création/négociation d'échanges, messagerie, notifications push, liens profonds et gestion des sessions par appareil restent à intégrer.
- Le déploiement HTTPS, CORS éventuel, App Links/Universal Links, certificats, signatures et publication stores ne sont pas configurés.
- La validation PostgreSQL réelle reste séparée des tests mémoire/contrats.
