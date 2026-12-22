# TROC — contrôle bloquant avant pilote

La commande `npm run pilot:preflight` est un contrôle de configuration et de base de données avant le déploiement pilote. Elle ne déploie rien et ne modifie pas la base.

## Conditions vérifiées

- `NODE_ENV=production` ;
- `DATABASE_URL` PostgreSQL valide ;
- `PGSSL=true` (certificat TLS vérifié par le client) ;
- `TROC_PUBLIC_BASE_URL` est une origine HTTPS, sans identifiants, chemin, paramètres ni fragment ;
- connexion à la base réussie ;
- base primaire (pas une instance en recovery) ;
- exactement 35 migrations enregistrées (001 à 035).

Exemple de configuration (valeurs fictives) :

```sh
NODE_ENV=production
DATABASE_URL=postgresql://troc_app:...@db.example/troc_prod
PGSSL=true
TROC_PUBLIC_BASE_URL=https://troc.example
npm run pilot:preflight
```

Le contrôle n'affiche jamais l'URL de connexion ni ses identifiants. En cas d'échec, il renvoie des codes génériques. Il ne remplace pas l'audit des droits SQL, le test de restauration, les tests de charge, l'audit de sécurité, la validation CNDP/Loi 09-08, ni les essais Android et navigateur.

## Règle de lancement

Un résultat `READY` est nécessaire mais pas suffisant. Aucun pilote public ne doit être ouvert tant que les validations manuelles de la checklist principale ne sont pas signées.
