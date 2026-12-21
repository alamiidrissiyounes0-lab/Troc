# Comptes, profils et annonces — TROC 2.3

## Périmètre
Cette version ajoute un dépôt PostgreSQL pour les profils et annonces, une validation métier des annonces et des contrôles de propriété. Les annonces publiées sont recherchables par ville, catégorie et type. La pagination est bornée à 50 résultats par page.

## Confidentialité
Un profil `PRIVATE` n'est renvoyé qu'à son propriétaire. Les coordonnées privées, l'adresse précise et les moyens de contact ne sont pas ajoutés aux résultats de recherche. La valeur estimative est facultative et indicative ; elle n'est ni une garantie ni un mécanisme d'équivalence.

## Sécurité et limites
Les méthodes du dépôt reçoivent un `ownerUserId` / `viewerUserId` provenant d'une identité authentifiée par une couche d'authentification de confiance. **Cette version ne fournit pas encore cette couche** : ne jamais accepter directement un identifiant d'utilisateur fourni librement par un client HTTP. Le raccordement HTTP sera fait après l'authentification et l'autorisation serveur.

Les annonces réservées, échangées ou retirées sont verrouillées contre les changements ordinaires de statut. La réservation réelle reste gérée par le mécanisme transactionnel d'échange ; cette version ne remplace pas ce mécanisme.

## Migration
`003_listing_profile_constraints.sql` ajoute des index de recherche. Elle doit être examinée puis appliquée manuellement sur une base de développement dédiée. Aucune migration n'est lancée automatiquement.
