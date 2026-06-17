const swaggerUi   = require('swagger-ui-express');
const swaggerSpecs = require('./swagger');

require('dotenv').config();

const path    = require('path');
const express = require('express');
const cors    = require('cors');
const morgan  = require('morgan');

const accountRoutes = require('./routes/accountRoutes');
const { gestionnaireErreurs, route404 } = require('./middleware/errorHandler');

// ─────────────────────────────────────────────────────────────
// INITIALISATION
// ─────────────────────────────────────────────────────────────
const app  = express();
const PORT = process.env.PORT || 3000;

// ─────────────────────────────────────────────────────────────
// MIDDLEWARES GLOBAUX
// ─────────────────────────────────────────────────────────────
app.use(cors());                          // Autoriser les requêtes cross-origin
app.use(express.json());                  // Parser le corps JSON
app.use(express.urlencoded({ extended: true })); // Parser les formulaires
app.use(morgan('dev'));     
app.use('/interface', express.static(path.join(__dirname, '..', 'public')));
// ── Documentation Swagger ──────────────────────────────────
app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerSpecs));              // Logger les requêtes HTTP

// ─────────────────────────────────────────────────────────────
// ROUTE DE SANTÉ (Health Check)
// ─────────────────────────────────────────────────────────────
app.get('/', (req, res) => {
  res.json({
    succès: true,
    message: '🟢 API opérationnelle',
    version: '1.0.0',
    documentation: {
      'POST /api/comptes':        'Créer un compte',
      'GET  /api/comptes':        'Lister tous les comptes',
      'GET  /api/comptes/stats':  'Statistiques des comptes',
      'GET  /api/comptes/:id':    'Obtenir un compte par ID',
    },
  });
});

// ─────────────────────────────────────────────────────────────
// ROUTES PRINCIPALES
// ─────────────────────────────────────────────────────────────
app.use('/api/comptes', accountRoutes);

// ─────────────────────────────────────────────────────────────
// GESTION DES ERREURS (toujours en dernier)
// ─────────────────────────────────────────────────────────────
app.use(route404);
app.use(gestionnaireErreurs);

// ─────────────────────────────────────────────────────────────
// DÉMARRAGE DU SERVEUR
// ─────────────────────────────────────────────────────────────
// On exporte app AVANT listen pour pouvoir l'utiliser dans les tests
if (require.main === module) {
  app.listen(PORT, () => {
    console.log(`\n🚀 Serveur démarré sur http://localhost:${PORT}`);
    console.log(`📋 Environnement : ${process.env.NODE_ENV}`);
    console.log(`🔑 JWT activé    : oui\n`);
  });
}

module.exports = app;
