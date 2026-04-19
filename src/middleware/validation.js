const { body, query, validationResult } = require('express-validator');

// ── Vérifier les résultats de validation ─────────────────────
const valider = (req, res, next) => {
  const erreurs = validationResult(req);
  if (!erreurs.isEmpty()) {
    return res.status(400).json({
      succès: false,
      message: 'Données invalides',
      erreurs: erreurs.array().map(e => ({
        champ: e.path,
        message: e.msg,
      })),
    });
  }
  next();
};

// ── Règles pour la création de compte ───────────────────────
const reglesCréation = [
  body('nom')
    .trim()
    .notEmpty().withMessage('Le nom est obligatoire')
    .isLength({ min: 2, max: 50 }).withMessage('Le nom doit avoir entre 2 et 50 caractères')
    .matches(/^[a-zA-ZÀ-ÿ\s\-']+$/).withMessage('Le nom contient des caractères invalides'),

  body('email')
    .trim()
    .notEmpty().withMessage("L'email est obligatoire")
    .isEmail().withMessage("Format d'email invalide")
    .normalizeEmail(),

  body('motDePasse')
    .notEmpty().withMessage('Le mot de passe est obligatoire')
    .isLength({ min: 8 }).withMessage('Le mot de passe doit avoir au moins 8 caractères')
    .matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/)
    .withMessage('Le mot de passe doit contenir au moins une majuscule, une minuscule et un chiffre'),

  body('role')
    .optional()
    .isIn(['user', 'admin']).withMessage("Le rôle doit être 'user' ou 'admin'"),

  valider,
];

// ── Règles pour la liste (pagination + filtres) ──────────────
const reglesListe = [
  query('page')
    .optional()
    .isInt({ min: 1 }).withMessage('La page doit être un entier >= 1'),

  query('limite')
    .optional()
    .isInt({ min: 1, max: 100 }).withMessage('La limite doit être entre 1 et 100'),

  query('role')
    .optional()
    .isIn(['user', 'admin']).withMessage("Le rôle doit être 'user' ou 'admin'"),

  valider,
];

module.exports = { reglesCréation, reglesListe, valider };