const express = require('express');
const router  = express.Router();

const {
  créerCompte,
  listerComptes,
  obtenirCompte,
  statsComptes,
} = require('../controllers/accountController');

const {
  effectuerDepot,
  effectuerRetrait,
  effectuerVirement,
  listerTransactions,
} = require('../controllers/transactionController');

const {
  reglesCréation,
  reglesListe,
  reglesMontant,
  reglesVirement,
  reglesListeTransactions,
} = require('../middleware/validation');

// ─────────────────────────────────────────────────────────────
// COMPTES
// ─────────────────────────────────────────────────────────────

/**
 * @swagger
 * /api/comptes:
 *   post:
 *     summary: Créer un nouveau compte
 *     tags: [Comptes]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/CompteInput'
 *     responses:
 *       201:
 *         description: Compte créé avec succès
 *       400:
 *         description: Données invalides
 *       409:
 *         description: Email déjà utilisé
 */
router.post('/', reglesCréation, créerCompte);

/**
 * @swagger
 * /api/comptes:
 *   get:
 *     summary: Lister tous les comptes
 *     tags: [Comptes]
 *     parameters:
 *       - in: query
 *         name: page
 *         schema: { type: integer, default: 1 }
 *       - in: query
 *         name: limite
 *         schema: { type: integer, default: 10 }
 *       - in: query
 *         name: role
 *         schema: { type: string, enum: [user, admin] }
 *       - in: query
 *         name: actif
 *         schema: { type: boolean }
 *     responses:
 *       200:
 *         description: Liste récupérée avec succès
 */
router.get('/', reglesListe, listerComptes);

/**
 * @swagger
 * /api/comptes/stats:
 *   get:
 *     summary: Statistiques des comptes
 *     tags: [Comptes]
 *     responses:
 *       200:
 *         description: Statistiques retournées
 */
router.get('/stats', statsComptes);

/**
 * @swagger
 * /api/comptes/{id}:
 *   get:
 *     summary: Obtenir un compte par son ID
 *     tags: [Comptes]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200:
 *         description: Compte trouvé
 *       404:
 *         description: Compte introuvable
 */
router.get('/:id', obtenirCompte);

// ─────────────────────────────────────────────────────────────
// TRANSACTIONS (dépôt, retrait, virement, historique)
// ─────────────────────────────────────────────────────────────

/**
 * @swagger
 * /api/comptes/{id}/depot:
 *   post:
 *     summary: Effectuer un dépôt sur un compte
 *     tags: [Transactions]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *         description: ID du compte à créditer
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/MontantInput'
 *     responses:
 *       200:
 *         description: Dépôt effectué avec succès
 *       404:
 *         description: Compte introuvable
 */
router.post('/:id/depot', reglesMontant, effectuerDepot);

/**
 * @swagger
 * /api/comptes/{id}/retrait:
 *   post:
 *     summary: Effectuer un retrait sur un compte
 *     tags: [Transactions]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *         description: ID du compte à débiter
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/MontantInput'
 *     responses:
 *       200:
 *         description: Retrait effectué avec succès
 *       404:
 *         description: Compte introuvable
 *       422:
 *         description: Solde insuffisant
 */
router.post('/:id/retrait', reglesMontant, effectuerRetrait);

/**
 * @swagger
 * /api/comptes/{id}/virement:
 *   post:
 *     summary: Effectuer un virement interne ou vers une banque externe
 *     tags: [Transactions]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *         description: ID du compte source
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/VirementInput'
 *     responses:
 *       200:
 *         description: Virement effectué avec succès
 *       400:
 *         description: Données invalides
 *       404:
 *         description: Compte source ou destination introuvable
 *       422:
 *         description: Solde insuffisant
 */
router.post('/:id/virement', reglesVirement, effectuerVirement);

/**
 * @swagger
 * /api/comptes/{id}/transactions:
 *   get:
 *     summary: Historique des transactions d'un compte
 *     tags: [Transactions]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *       - in: query
 *         name: page
 *         schema: { type: integer, default: 1 }
 *       - in: query
 *         name: limite
 *         schema: { type: integer, default: 10 }
 *       - in: query
 *         name: type
 *         schema:
 *           type: string
 *           enum: [depot, retrait, virement_interne, virement_externe]
 *     responses:
 *       200:
 *         description: Historique récupéré avec succès
 *       404:
 *         description: Compte introuvable
 */
router.get('/:id/transactions', reglesListeTransactions, listerTransactions);

module.exports = router;