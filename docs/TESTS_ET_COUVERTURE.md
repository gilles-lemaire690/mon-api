# Rapport tests et couverture

Date de verification: 17 juin 2026

## Configuration

Le projet utilise Vitest avec Supertest pour l'API Express.

Fichier de configuration principal:

- `vitest.config.js`

Points couverts par la configuration:

- environnement de test Node.js;
- chargement de `tests/setup.js` pour `NODE_ENV`, `JWT_SECRET`, `JWT_EXPIRES_IN` et `BCRYPT_ROUNDS`;
- inclusion des suites `tests/unit`, `tests/integration` et `tests/system`;
- couverture V8 avec rapports `text`, `json-summary`, `lcov` et `html`;
- seuils minimaux: lignes 70 %, fonctions 65 %, branches 60 %, statements 70 %.

## Suites de tests

| Type | Fichiers | Objectif |
| --- | --- | --- |
| Unitaires | `tests/unit/account.test.js`, `tests/unit/transaction.test.js` | Valider les modeles `Account` et `Transaction` sans serveur HTTP. |
| Integration | `tests/integration/account.test.js`, `tests/integration/transaction.test.js` | Valider les routes Express, validations, erreurs et flux transactionnels. |
| Systeme | `tests/system/account.system.test.js`, `tests/system/transaction-flow.system.test.js` | Valider des scenarios bout en bout proches d'un usage bancaire. |

## Resultats verifies

| Commande | Resultat |
| --- | --- |
| `npm run compile` | OK, 12 fichiers JavaScript verifies. |
| `npm run test:unit` | OK, 2 fichiers, 9 tests. |
| `npm run test:integration` | OK, 2 fichiers, 25 tests. |
| `npm run test:system` | OK, 2 fichiers, 2 tests. |
| `npm test` | OK, 6 fichiers, 36 tests. |
| `npm run test:coverage` | OK, 6 fichiers, 36 tests avec couverture. |

## Couverture

Dernier resume Vitest/V8:

| Metrique | Couverture |
| --- | ---: |
| Statements | 87,71 % |
| Branches | 73,63 % |
| Functions | 93,33 % |
| Lines | 88,27 % |

La couverture branches est fonctionnelle et controlee par le seuil `branches: 60` dans `vitest.config.js`.

Rapports generes:

- `coverage/index.html`
- `coverage/lcov.info`
- `coverage/coverage-summary.json`

## Points de vigilance

- La base de donnees actuelle est en memoire; les tests rechargent ou isolent les modules lorsque c'est necessaire.
- `npm install` signale des vulnerabilites dans l'arbre de dependances. Une passe dediee `npm audit` puis correction controlee est recommandee avant production.
