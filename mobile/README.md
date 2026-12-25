# Client mobile TROC — configuration et compilation

Le client Flutter lit l'adresse de l'API depuis la variable de compilation `TROC_API_URL`. Il ne faut pas inscrire une adresse provisoire ou un secret dans le code source.

## Compilation Android de production

Depuis le dossier `mobile/`, avec Flutter installé :

```sh
flutter pub get
flutter analyze
flutter test
flutter build apk --release --dart-define=TROC_API_URL=https://ADRESSE-HTTPS-REELLE-DE-L-API
```

Remplacer uniquement la valeur d'exemple par l'origine HTTPS réelle du serveur, sans chemin d'API, identifiant, mot de passe ni jeton.

Pour un paquet Android à publier sur Google Play :

```sh
flutter build appbundle --release --dart-define=TROC_API_URL=https://ADRESSE-HTTPS-REELLE-DE-L-API
```

## Contrôle avant diffusion

- L'API doit être déployée en HTTPS et répondre sur `/health/ready`.
- La base PostgreSQL doit être configurée côté serveur ; ne jamais intégrer `DATABASE_URL` dans l'application mobile.
- Tester inscription, connexion, annonces, propositions, échanges, prêts gratuits, prêts contre service, dons, photos et notifications sur un environnement de test.
- Vérifier les permissions Android et la conservation sécurisée du jeton de session.
- Le build Flutter doit être réalisé avec la version Flutter/Dart compatible avec les contraintes de `pubspec.yaml`.

## État actuel

Ce document décrit la procédure de compilation ; il ne signifie pas qu'un APK de production a déjà été construit ou testé. L'URL de production n'est pas encore disponible et doit être ajoutée seulement après le déploiement réel de l'API.

## Démonstration Android ARM64

Le workflow `TROC Android ARM64 demo` produit un APK de démonstration optimisé pour les téléphones Android ARM64, au lieu de regrouper les bibliothèques ARM64, ARMv7 et x86_64 dans un seul paquet de développement. La signature de ce paquet est temporaire et ne doit pas être utilisée comme clé de publication ni comme identité de mise à jour durable.
