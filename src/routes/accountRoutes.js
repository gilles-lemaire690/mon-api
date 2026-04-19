const express = require('express');
const router  = express.Router();

const {
  créerCompte,
  listerComptes,
  obtenirCompte,
  statsComptes,
} = require('../controllers/accountController');

const { reglesCréation, reglesListe } = require('../middleware/validation');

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
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 succès:  { type: boolean, example: true }
 *                 message: { type: string, example: Compte créé avec succès }
 *                 données:
 *                   type: object
 *                   properties:
 *                     compte: { $ref: '#/components/schemas/CompteReponse' }
 *                     token:  { type: string, example: eyJhbGci... }
 *       400:
 *         description: Données invalides
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Erreur'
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
 *         schema:
 *           type: integer
 *           default: 1
 *         description: Numéro de page
 *       - in: query
 *         name: limite
 *         schema:
 *           type: integer
 *           default: 10
 *         description: Nombre de comptes par page (max 100)
 *       - in: query
 *         name: role
 *         schema:
 *           type: string
 *           enum: [user, admin]
 *         description: Filtrer par rôle
 *       - in: query
 *         name: actif
 *         schema:
 *           type: boolean
 *         description: Filtrer par statut actif
 *     responses:
 *       200:
 *         description: Liste des comptes récupérée avec succès
 *       400:
 *         description: Paramètres invalides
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
 *         description: Statistiques retournées avec succès
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 données:
 *                   type: object
 *                   properties:
 *                     stats:
 *                       type: object
 *                       properties:
 *                         total:    { type: integer, example: 10 }
 *                         actifs:   { type: integer, example: 8  }
 *                         admins:   { type: integer, example: 2  }
 *                         users:    { type: integer, example: 8  }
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
 *         schema:
 *           type: string
 *         description: ID unique du compte
 *     responses:
 *       200:
 *         description: Compte trouvé
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/CompteReponse'
 *       404:
 *         description: Compte introuvable
 */
router.get('/:id', obtenirCompte);

module.exports = router;