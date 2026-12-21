# TROC 2.4 — Authentification

## Principes
- Mots de passe hachés avec scrypt (sel aléatoire par compte) ; aucun mot de passe en clair n'est stocké.
- Politique minimale : 12 caractères, au moins une minuscule, une majuscule et un chiffre.
- Jeton de session opaque généré avec le générateur cryptographique du système ; seul son SHA-256 est stocké.
- Expiration par défaut après 7 jours et révocation côté serveur.
- Réponses de connexion génériques pour éviter de révéler si un compte existe.
- Les réponses publiques ne renvoient jamais le hachage du mot de passe.

## Dépôt PostgreSQL
`src/repositories/postgres-auth-repository.js` fournit les opérations paramétrées sur `users` et `user_sessions`. La migration `004_auth_sessions.sql` est destinée à une base de développement dédiée. Elle exige que les comptes existants aient déjà un `password_hash` non nul ; contrôler les données avant application.

## Limites
Le service d'authentification et le dépôt sont fournis mais ne sont pas encore raccordés aux routes HTTP de l'application. Le parcours de vérification d'e-mail/téléphone, la récupération de compte, la limitation de débit persistante, la protection CSRF pour les cookies navigateur, la configuration TLS et l'audit de sécurité restent à intégrer avant production. Les tests utilisent un dépôt mémoire simulé ; aucun serveur PostgreSQL réel n'a été testé.


## Limitation des tentatives de connexion — TROC 3.36.0
- Les échecs de connexion sont comptés par combinaison d'adresse e-mail normalisée et d'adresse réseau vue par le serveur.
- Seuil par défaut : 8 échecs sur une fenêtre glissante fixe de 15 minutes ; au dépassement, l'API répond HTTP 429 avec `Retry-After`. Une connexion réussie réinitialise le compteur de cette combinaison.
- Les comptes inconnus et les mots de passe incorrects conservent la même réponse publique avant déclenchement de la limite.
- Le limiteur actuel est en mémoire et propre à un processus : il est une protection de base pour une instance, pas une défense distribuée. En production multi-instance, il doit être remplacé par un mécanisme partagé atomique et dimensionné ; les proxys doivent transmettre l'adresse client via une configuration de confiance, jamais via un en-tête arbitraire accepté directement par l'application.
- Les tests vérifient le seuil, la fenêtre, l'isolation par source, la remise à zéro et la réponse HTTP 429. Aucune attaque de charge ni validation de déploiement n'est revendiquée.
