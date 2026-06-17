# Commandes du projet

## Installation

```bash
npm install
```

## Compilation / verification syntaxique

Ce projet Node.js ne necessite pas de transpilation. La commande de compilation verifie la syntaxe des fichiers JavaScript de l'application.

```bash
npm run compile
```

Alias disponible:

```bash
npm run build
```

## Lancement

Demarrer l'API:

```bash
npm start
```

Demarrer en developpement avec rechargement Nodemon:

```bash
npm run dev
```

URLs locales:

- API: `http://localhost:3000`
- Interface bancaire: `http://localhost:3000/interface/`
- Swagger: `http://localhost:3000/api-docs`

## Tests

Suite complete:

```bash
npm test
```

Tests unitaires:

```bash
npm run test:unit
```

Tests d'integration:

```bash
npm run test:integration
```

Tests systeme:

```bash
npm run test:system
```

Tests en mode watch:

```bash
npm run test:watch
```

Toutes les suites puis couverture:

```bash
npm run test:all
```

## Couverture

Generer les rapports de couverture, dont la couverture branches:

```bash
npm run test:coverage
```

Rapport HTML:

```text
coverage/index.html
```

## Exemples API rapides

Health check:

```bash
curl http://localhost:3000/
```

Creer un compte:

```bash
curl -X POST http://localhost:3000/api/comptes \
  -H "Content-Type: application/json" \
  -d "{\"nom\":\"Jean Dupont\",\"email\":\"jean@example.com\",\"motDePasse\":\"MotDePasse1\"}"
```

Lister les comptes:

```bash
curl http://localhost:3000/api/comptes
```

Faire un depot:

```bash
curl -X POST http://localhost:3000/api/comptes/<ID_COMPTE>/depot \
  -H "Content-Type: application/json" \
  -d "{\"montant\":50000,\"description\":\"Depot initial\"}"
```

Faire un retrait:

```bash
curl -X POST http://localhost:3000/api/comptes/<ID_COMPTE>/retrait \
  -H "Content-Type: application/json" \
  -d "{\"montant\":10000,\"description\":\"Retrait guichet\"}"
```

Faire un virement interne:

```bash
curl -X POST http://localhost:3000/api/comptes/<ID_SOURCE>/virement \
  -H "Content-Type: application/json" \
  -d "{\"montant\":25000,\"compteDestinationId\":\"<ID_DESTINATION>\",\"description\":\"Virement interne\"}"
```

Faire un virement externe:

```bash
curl -X POST http://localhost:3000/api/comptes/<ID_SOURCE>/virement \
  -H "Content-Type: application/json" \
  -d "{\"montant\":25000,\"description\":\"Virement externe\",\"banqueDestination\":{\"nom\":\"Banque Partenaire\",\"code\":\"PARTCMCX\",\"iban\":\"FR7630006000011234567890189\",\"beneficiaire\":\"Client Beneficiaire\"}}"
```

Historique des transactions:

```bash
curl http://localhost:3000/api/comptes/<ID_COMPTE>/transactions
```
