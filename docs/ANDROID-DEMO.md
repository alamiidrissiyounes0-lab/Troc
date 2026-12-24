# Démonstration Android hors ligne — TROC

Cette démonstration est destinée à présenter l'expérience produit à un associé ou à un partenaire sans compte utilisateur et sans serveur déployé.

## Limites de la démonstration

- Toutes les annonces, personnes, correspondances, étapes et scores sont fictifs.
- Aucun compte n'est créé, aucune annonce n'est publiée et aucun échange, prêt, don ou paiement réel n'est déclenché.
- La démonstration reste accessible depuis l'écran de démarrage si l'URL officielle de l'API n'est pas encore intégrée.
- Elle ne remplace pas l'APK de production connecté à une API HTTPS permanente.

## Règles produit à préserver

- Échange direct : deux participants.
- Échange circulaire SWAP : trois ou quatre participants au maximum, initiateur compris.
- Aucun argent, crédit ou jeton ne circule entre les participants dans le troc lui-même.
- Une chaîne n'est validée qu'après le consentement explicite de tous les participants.
- Les annonces ne sont réservées qu'après tous les accords requis.
- Toute modification d'une proposition réinitialise les consentements et les préparations concernés.
- Un retrait ou un litige bloque la clôture normale et doit suivre le parcours de résolution prévu.
- Les prêts restent distincts du troc : prêt contre service et prêt gratuit sont tous deux possibles.
- Les dons gratuits restent une possibilité distincte des échanges et des prêts.

## Frais de service de la plateforme

La découverte et le téléchargement restent gratuits. Le modèle discuté prévoit des frais pour une opération acceptée, réglés individuellement par chaque participant. Ces frais sont dus à la plateforme et ne constituent pas une somme échangée entre les participants.

Les exemples tarifaires évoqués précédemment (50 DH pour une opération à deux participants et 75 DH pour une opération à trois participants) restent indicatifs. Le tarif individuel définitif, le cas à quatre participants, les remboursements et les annulations doivent être confirmés avant activation du paiement. Aucun paiement n'est simulé comme réel dans cette démonstration.

## Serveur et publication

L'APK final devra embarquer automatiquement l'adresse HTTPS officielle et permanente de l'API. Aucune URL temporaire et aucune saisie manuelle durable ne sont acceptables. L'hébergement payant, la configuration de production, les migrations de production et les paiements restent en attente de la présence et de l'accord de l'utilisateur et de son associé.


## Parcours SWAP de démonstration

Le parcours hors ligne est présenté en cinq étapes distinctes : proposition, consentement individuel, préparation coordonnée, remise des biens, confirmation finale. Il existe pour l'échange direct à deux et les chaînes circulaires à trois ou quatre participants. La dernière étape rappelle que la réalisation n'est acquise qu'après confirmation individuelle de tous les participants. Ce parcours reste fictif : aucune réservation, transaction ou confirmation serveur n'est créée.

## Récupérer un APK de démonstration

1. Ouvrir le dépôt GitHub privé puis l'onglet **Actions**.
2. Ouvrir la dernière exécution réussie de **TROC Android platform** (artefact `troc-android-debug-apk`) ou de **TROC quality checks** (artefact `troc-android-demo-apk`).
3. Dans **Artifacts**, télécharger l'archive et en extraire l'APK.
4. Vérifier son empreinte SHA-256 avant installation.
5. Les artefacts sont conservés 30 jours puis expirent. Pour une conservation durable, enregistrer une copie dans un espace privé contrôlé par le propriétaire. Les URL GitHub d'artefacts ne sont pas permanentes.

L'APK est une démonstration debug hors ligne. Il ne s'agit ni d'une version signée de publication ni d'une application connectée à un serveur de production.
