# TROC Android — direction artistique v3

## Intention
Faire passer l'application d'une maquette fonctionnelle à une expérience mobile éditoriale, claire et crédible. La qualité visuelle doit venir de la hiérarchie, du rythme, de la typographie et de la cohérence des composants — pas d'une accumulation de cartes, d'icônes ou de grands aplats décoratifs.

## Palette
- Encre : #20272B
- Ardoise profonde : #263E49
- Fond ivoire : #F5F1E9
- Surface : #FFFCF7
- Terre cuite : #C65D47
- Ocre : #D19A57
- Texte secondaire : #77736C
- Traits : #E7E1D7

L'identité marocaine doit rester subtile et contemporaine : chaleur des matières et des couleurs, sans zellige ni iconographie de mosquée.

## Principes d'interface
1. Une seule zone dominante par écran ; limiter les grands blocs colorés.
2. Des titres courts et expressifs, une typographie fortement hiérarchisée.
3. Des annonces lisibles en un coup d'œil : objet, catégorie, ville et besoin recherché.
4. Des surfaces claires, des contours fins, des rayons cohérents et des espacements réguliers.
5. La navigation doit rester stable et compréhensible.
6. Les données fictives sont clairement identifiées comme telles.
7. Les écrans de SWAP expliquent la circulation des biens et les accords sans ambiguïté.

## Invariants produit
- Échange direct : 2 participants.
- Échange circulaire : 3 ou 4 participants maximum, initiateur compris.
- Aucun argent, jeton ou crédit entre les participants au sein du troc.
- Les prêts gratuits et les prêts contre service restent deux possibilités distinctes.
- Cette itération ne modifie ni l'API, ni le schéma PostgreSQL, ni les paiements, ni la production.

## Validation avant nouvelle APK
- flutter analyze sans erreur.
- flutter test réussi.
- Build APK Android réussi.
- Vérification de l'artefact et de son empreinte SHA-256.
- Contrôle réel sur appareil Android, notamment lisibilité, navigation et parcours SWAP.
