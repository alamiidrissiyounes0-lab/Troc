# Décision produit — prêt gratuit avec restitution (`LOAN_FREE`)

## Place dans TROC

Le prêt gratuit est l'une des deux modalités de la famille **PRÊTER**. Il coexiste avec le prêt contre service (`LOAN_FOR_SERVICE`) ; aucune des deux modalités ne remplace ni ne supprime l'autre.

## Règle du prêt gratuit

Un membre peut prêter temporairement un bien sans demander d'argent, de service, de troc ou de contrepartie. Le bénéficiaire s'engage uniquement à restituer le même bien dans les conditions et au terme convenus.

## Parcours

1. Le prêteur publie le bien, son état, les conditions d'usage et l'échéance de restitution.
2. L'emprunteur formule une demande et accepte explicitement les conditions.
3. Le prêteur accepte ou refuse.
4. La remise physique est déclarée et la réception confirmée.
5. À l'échéance, l'emprunteur déclare la restitution ; le prêteur confirme la récupération du bien.
6. Un désaccord ouvre un litige et bloque la clôture normale.

## Protections indispensables

- Aucun champ « service attendu » ou « contrepartie » dans ce parcours.
- Aucune clôture automatique fondée uniquement sur une date.
- Une déclaration unilatérale ne vaut pas confirmation de remise ou de restitution.
- Après remise physique, aucune annulation automatique ni republication de l'annonce.
- Historique horodaté des déclarations, confirmations, refus et litiges.
- Les coordonnées privées ne sont communiquées qu'aux personnes concernées selon les règles de confidentialité.

## État dans TROC 3.165.0

Le mode `LOAN_FREE` possède une validation d'annonce, un workflow métier, des adaptateurs mémoire et PostgreSQL, des routes API et des parcours Web/Flutter. Le prêt contre service `LOAN_FOR_SERVICE` conserve son propre workflow et ses propres conditions. Les tests automatisés ne remplacent pas une exécution PostgreSQL réelle ni une validation sur appareils et navigateurs réels.
