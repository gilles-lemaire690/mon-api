const Account = require('../models/account');
const jwt = require('jsonwebtoken');

// ── Réponse standardisée ─────────────────────────────────────
const répondre = (res, status, données) => res.status(status).json(données);

// ─────────────────────────────────────────────────────────────
// POST /api/comptes  →  Créer un compte
// ─────────────────────────────────────────────────────────────
const créerCompte = async (req, res, next) => {
  try {
    const { nom, email, motDePasse, role } = req.body;

    const compte = await Account.create({ nom, email, motDePasse, role });

    // Générer un token JWT à la création
    const token = jwt.sign(
      { id: compte.id, email: compte.email, role: compte.role },
      process.env.JWT_SECRET,
      { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
    );

    répondre(res, 201, {
      succès: true,
      message: 'Compte créé avec succès',
      données: { compte, token },
    });
  } catch (err) {
    next(err);
  }
};

// ─────────────────────────────────────────────────────────────
// GET /api/comptes  →  Lister tous les comptes
// ─────────────────────────────────────────────────────────────
const listerComptes = async (req, res, next) => {
  try {
    const { page = 1, limite = 10, role, actif } = req.query;

    const résultat = await Account.listerTous({
      page: parseInt(page),
      limite: parseInt(limite),
      role,
      actif: actif !== undefined ? actif === 'true' : undefined,
    });

    répondre(res, 200, {
      succès: true,
      message: 'Liste des comptes récupérée avec succès',
      données: résultat,
    });
  } catch (err) {
    next(err);
  }
};

// ─────────────────────────────────────────────────────────────
// GET /api/comptes/:id  →  Obtenir un compte par son ID
// ─────────────────────────────────────────────────────────────
const obtenirCompte = async (req, res, next) => {
  try {
    const compte = await Account.trouverParId(req.params.id);

    if (!compte) {
      return répondre(res, 404, {
        succès: false,
        message: `Aucun compte trouvé avec l'ID : ${req.params.id}`,
      });
    }

    répondre(res, 200, {
      succès: true,
      données: { compte },
    });
  } catch (err) {
    next(err);
  }
};

// ─────────────────────────────────────────────────────────────
// GET /api/comptes/stats  →  Statistiques (bonus)
// ─────────────────────────────────────────────────────────────
const statsComptes = async (req, res, next) => {
  try {
    const stats = Account.stats();
    répondre(res, 200, {
      succès: true,
      données: { stats },
    });
  } catch (err) {
    next(err);
  }
};

module.exports = { créerCompte, listerComptes, obtenirCompte, statsComptes };