// ── Gestionnaire d'erreurs global ────────────────────────────
const gestionnaireErreurs = (err, req, res, next) => {
  console.error(`[ERREUR] ${err.message}`);

  // Erreurs métier connues
  const erreursConnues = {
    EMAIL_DEJA_UTILISE: { status: 409, message: 'Cet email est déjà utilisé' },
    NON_AUTORISE:       { status: 401, message: 'Non autorisé' },
    NON_TROUVE:         { status: 404, message: 'Ressource introuvable' },
  };

  if (err.code && erreursConnues[err.code]) {
    const { status, message } = erreursConnues[err.code];
    return res.status(status).json({ succès: false, message });
  }

  // Erreur JWT
  if (err.name === 'JsonWebTokenError') {
    return res.status(401).json({ succès: false, message: 'Token invalide' });
  }
  if (err.name === 'TokenExpiredError') {
    return res.status(401).json({ succès: false, message: 'Token expiré' });
  }

  // Erreur générique (500)
  const estProd = process.env.NODE_ENV === 'production';
  res.status(500).json({
    succès: false,
    message: 'Erreur interne du serveur',
    ...(estProd ? {} : { détail: err.message }),
  });
};

// ── Route 404 ─────────────────────────────────────────────────
const route404 = (req, res) => {
  res.status(404).json({
    succès: false,
    message: `Route introuvable : ${req.method} ${req.originalUrl}`,
  });
};

module.exports = { gestionnaireErreurs, route404 };