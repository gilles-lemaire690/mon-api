const swaggerJsdoc = require('swagger-jsdoc');

const options = {
  definition: {
    openapi: '3.0.0',
    info: {
      title: 'API Gestion des Comptes Bancaires',
      version: '2.0.0',
      description: 'API REST : comptes utilisateurs, dépôts, retraits et virements',
    },
    servers: [
      {
        url: 'http://localhost:3000',
        description: 'Serveur de développement',
      },
    ],
    components: {
      schemas: {
        // ── Comptes ──────────────────────────────────────
        CompteInput: {
          type: 'object',
          required: ['nom', 'email', 'motDePasse'],
          properties: {
            nom:        { type: 'string', example: 'Jean Dupont' },
            email:      { type: 'string', format: 'email', example: 'jean@example.com' },
            motDePasse: { type: 'string', example: 'MotDePasse1' },
            role:       { type: 'string', enum: ['user', 'admin'], default: 'user' },
          },
        },
        CompteReponse: {
          type: 'object',
          properties: {
            id:         { type: 'string', example: 'abc-123-uuid' },
            nom:        { type: 'string', example: 'Jean Dupont' },
            email:      { type: 'string', example: 'jean@example.com' },
            role:       { type: 'string', example: 'user' },
            solde:      { type: 'number', example: 1500.00 },
            actif:      { type: 'boolean', example: true },
            creeLe:     { type: 'string', example: '2026-04-22T10:00:00.000Z' },
          },
        },
        // ── Transactions ─────────────────────────────────
        MontantInput: {
          type: 'object',
          required: ['montant'],
          properties: {
            montant:     { type: 'number', example: 500.00, description: 'Montant > 0' },
            description: { type: 'string', example: 'Salaire du mois', maxLength: 200 },
          },
        },
        VirementInput: {
          type: 'object',
          required: ['montant'],
          properties: {
            montant:               { type: 'number', example: 250.00 },
            description:           { type: 'string', example: 'Remboursement loyer' },
            compteDestinationId:   { type: 'string', example: 'uuid-du-compte-destination', description: 'Pour virement interne' },
            banqueDestination: {
              type: 'object',
              description: 'Pour virement externe (autre banque)',
              properties: {
                nom:          { type: 'string', example: 'BNP Paribas' },
                code:         { type: 'string', example: 'BNPAFRPP' },
                iban:         { type: 'string', example: 'FR7630006000011234567890189' },
                beneficiaire: { type: 'string', example: 'Marie Martin' },
              },
            },
          },
        },
        TransactionReponse: {
          type: 'object',
          properties: {
            id:                   { type: 'string' },
            type:                 { type: 'string', enum: ['depot', 'retrait', 'virement_interne', 'virement_externe'] },
            montant:              { type: 'number', example: 500.00 },
            compteSourceId:       { type: 'string' },
            compteDestinationId:  { type: 'string', nullable: true },
            banqueDestination:    { type: 'object', nullable: true },
            description:          { type: 'string' },
            statut:               { type: 'string', enum: ['en_cours', 'effectue', 'echec', 'annule'] },
            creeLe:               { type: 'string' },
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
    tags: [
      { name: 'Comptes',      description: 'Gestion des comptes utilisateurs' },
      { name: 'Transactions', description: 'Dépôts, retraits et virements' },
    ],
  },
  apis: ['./routes/*.js', './src/routes/*.js'],
};

const specs = swaggerJsdoc(options);
module.exports = specs;