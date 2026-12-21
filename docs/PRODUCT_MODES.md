# TROC — modes de proposition

TROC propose trois grandes familles : **échanger**, **donner** et **prêter**. Le prêt comporte deux modalités distinctes : avec service en contrepartie ou gratuit avec restitution du même bien. Aucun mode ne fait intervenir de monnaie virtuelle, de points, de portefeuille ou de paiement intégré.

## 1. ÉCHANGER (`EXCHANGE`)

Un membre propose un bien ou un service dans l'objectif de recevoir un autre bien ou service. Les membres négocient librement les conditions. La valeur estimative reste facultative et indicative.

## 2. DONNER (`DONATION`)

Un membre donne gratuitement un bien ou offre un service, sans aucune contrepartie. Le bénéficiaire ne doit rien au donneur, ni immédiatement ni ultérieurement. Aucune dette morale ou obligation de réciprocité ne doit être créée par l'interface. Le don peut être un bien ou un service.

## 3. PRÊTER (`LOAN_FOR_SERVICE` ou `LOAN_FREE`)

Le prêt est la mise à disposition temporaire d'un **bien matériel**, qui doit être restitué à son propriétaire. Le prêteur choisit explicitement l'une des deux modalités suivantes.

### 3.1 Prêt contre un service (`LOAN_FOR_SERVICE`)

Le bénéficiaire s'engage à rendre un service précisément décrit et accepté à l'avance, en contrepartie de la mise à disposition temporaire du bien.

- Le bien prêté doit être de type `GOODS`.
- La description du service attendu est obligatoire (10 à 1 000 caractères).
- Les deux membres acceptent explicitement le service, la durée du prêt et les modalités de restitution.
- Les échéances du prêt et du service figurent dans les conditions acceptées.
- Toute modification substantielle nécessite un nouvel accord des deux parties.
- Un mécanisme de signalement et de litige doit couvrir le bien, sa restitution et l'exécution du service.

### 3.2 Prêt gratuit avec restitution (`LOAN_FREE`)

Le bien est prêté sans argent, service, troc ni autre contrepartie. L'unique obligation convenue pour l'emprunteur est de restituer le même bien selon les conditions et l'échéance acceptées.

- Le bien prêté doit être de type `GOODS`.
- Aucun champ de service attendu ne doit être demandé ou accepté dans ce parcours.
- La remise, la déclaration de restitution et la confirmation du retour sont historisées.
- Un désaccord ouvre un litige ; une date d'échéance ne clôture pas automatiquement le prêt.

## Principes communs

- Aucun paiement, crédit, token ou solde interne TROC.
- Un don ne crée aucune contrepartie.
- Les deux modalités de prêt restent distinctes dans les annonces, filtres, demandes et historiques.
- Les adresses privées ne sont pas publiées ; les membres organisent les remises dans des conditions sûres.
- Les consentements et réservations doivent être atomiques lorsqu'un parcours engage plusieurs membres.

## État technique constaté dans TROC 3.165.0

- Les quatre valeurs de `listingMode` sont reconnues par la validation serveur : `EXCHANGE`, `DONATION`, `LOAN_FOR_SERVICE` et `LOAN_FREE`.
- Les workflows de prêt contre service et de prêt gratuit sont séparés côté serveur, avec adaptateurs mémoire et PostgreSQL.
- Les interfaces Web et Flutter présentent les deux modalités de prêt et leurs champs propres.
- Les tests automatisés couvrent séparément les deux workflows ; cela ne vaut pas validation PostgreSQL réelle, test navigateur réel ou compilation Android.
