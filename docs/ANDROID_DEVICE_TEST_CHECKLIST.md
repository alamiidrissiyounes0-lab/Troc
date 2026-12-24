# Checklist de validation sur appareil Android réel — TROC

**Statut : à effectuer.** Aucun test physique n'est déclaré réalisé par les contrôles CI.

## Informations à consigner
- Modèle de l'appareil :
- Version Android :
- Date du test :
- Identifiant du workflow GitHub Actions :
- Nom de l'artefact téléchargé :
- SHA-256 de l'APK :
- Résultat global : non testé / réussi / échec

## Installation et lancement
- [ ] Télécharger l'artefact debug depuis GitHub Actions (dépôt privé → Actions → exécution → Artifacts).
- [ ] Vérifier l'empreinte SHA-256 de l'APK après téléchargement.
- [ ] Installer l'APK debug sur un appareil de test autorisé.
- [ ] Lancer TROC et vérifier l'absence de fermeture inattendue.
- [ ] Vérifier l'écran d'entrée et l'accès explicite à la démonstration hors ligne.
- [ ] Confirmer que les données fictives sont clairement identifiées et qu'aucun échange réel n'est créé.

## Affichage et navigation
- [ ] Vérifier l'écran sur la taille d'écran réelle, sans texte coupé ni bouton inaccessible.
- [ ] Parcourir les onglets et revenir à l'écran précédent avec le bouton Retour Android.
- [ ] Vérifier les dialogues, leur fermeture et le retour à l'écran d'origine.
- [ ] Vérifier le comportement avec une taille de police système augmentée.
- [ ] Vérifier le comportement après mise en arrière-plan puis reprise de l'application.
- [ ] Vérifier l'affichage des images et le comportement de secours si le réseau est coupé.

## Sons
- [ ] Écouter les sons de navigation, d'accord, de réussite et d'erreur dans un environnement calme.
- [ ] Vérifier que le réglage permet de couper les sons.
- [ ] Confirmer que l'absence de sortie audio ne bloque aucune navigation.

## Parcours SWAP
- [ ] SWAP direct : parcourir les cinq étapes avec deux participants.
- [ ] SWAP circulaire : parcourir les cinq étapes avec trois participants.
- [ ] SWAP circulaire : parcourir les cinq étapes avec quatre participants, initiateur inclus.
- [ ] Vérifier que proposition, accord individuel, préparation, remise et confirmation finale sont distincts.
- [ ] Vérifier que le parcours ne prétend pas réserver des annonces ni enregistrer une opération réelle.
- [ ] Vérifier qu'aucune chaîne de cinq participants n'est proposée.

## Limites et sécurité
- [ ] Vérifier que le prêt gratuit et le prêt contre service sont tous deux visibles.
- [ ] Vérifier que les frais de plateforme sont présentés comme non finalisés et qu'aucun paiement n'est déclenché.
- [ ] Vérifier qu'aucune URL de serveur temporaire ou saisie manuelle permanente n'est proposée dans la version de démonstration.
- [ ] Vérifier que les données affichées sont fictives et ne contiennent aucune donnée personnelle réelle.

## Compte rendu
Noter chaque anomalie avec l'écran concerné, les étapes de reproduction et une capture d'écran sans donnée personnelle. Ne pas déclarer le test réussi si une étape obligatoire échoue. Rejouer la checklist après toute modification significative du parcours mobile.
