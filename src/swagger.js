const swaggerJsdoc = require('swagger-jsdoc');

const options = {
  definition: {
    openapi: '3.0.0',
    info: {
      title: 'API Gestion des Comptes',
      version: '1.0.0',
      description: 'API REST pour la création et la liste des comptes utilisateurs',
    },
    servers: [
      {
        url: 'https://onrender.com',
        description: 'Serveur de Production (Render)',
      },
      {
        url: 'http://localhost:3000',
        description: 'Serveur de développement local',
      },
    ],
    components: {
      schemas: {
        CompteInput: {
          type: 'object',
          required: ['nom', 'email', 'motDePasse'],
          properties: {
            nom: {
              type: 'string',
              example: 'Jean Dupont',
              description: 'Nom complet (2 à 50 caractères)',
            },
            email: {
              type: 'string',
              format: 'email',
              example: 'jean@example.com',
            },
            motDePasse: {
              type: 'string',
              example: 'MotDePasse1',
              description: 'Min. 8 caractères, 1 majuscule, 1 minuscule, 1 chiffre',
            },
            role: {
              type: 'string',
              enum: ['user', 'admin'],
              default: 'user',
              example: 'user',
            },
          },
        },
        CompteReponse: {
          type: 'object',
          properties: {
            id:         { type: 'string', example: 'abc-123-uuid' },
            nom:        { type: 'string', example: 'Jean Dupont' },
            email:      { type: 'string', example: 'jean@example.com' },
            role:       { type: 'string', example: 'user' },
            actif:      { type: 'boolean', example: true },
            creeLe:     { type: 'string', example: '2026-04-11T10:00:00.000Z' },
          },
        },
        Erreur: {
          type: 'object',
          properties: {
            succès:  { type: 'boolean', example: false },
            message: { type: 'string', example: 'Données invalides' },
          },
        },
      },
    },
  },
  // On pointe vers './routes/*.js' car votre app.js utilise require('./routes/...')
  apis: ['./routes/*.js'], 
};

const specs = swaggerJsdoc(options);
module.exports = specs;
