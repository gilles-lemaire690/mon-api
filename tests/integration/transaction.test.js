const request = require('supertest');
const app = require('../../src/app');

const uniqueEmail = (prefix) => `${prefix}.${Date.now()}.${Math.random().toString(16).slice(2)}@example.com`;

const createAccount = async (overrides = {}) => {
  const res = await request(app)
    .post('/api/comptes')
    .send({
      nom: overrides.nom || 'Client Transaction',
      email: overrides.email || uniqueEmail('client'),
      motDePasse: overrides.motDePasse || 'Client123',
      role: overrides.role || 'user',
    });

  expect(res.statusCode).toBe(201);
  return res.body.données.compte;
};

describe('Transactions API - integration', () => {
  test('effectue depot, retrait et historique filtre', async () => {
    const compte = await createAccount({ nom: 'Depot Retrait' });

    const depot = await request(app)
      .post(`/api/comptes/${compte.id}/depot`)
      .send({ montant: 500, description: 'Depot agence' });
    expect(depot.statusCode).toBe(200);
    expect(depot.body.données.compte.solde).toBe(500);
    expect(depot.body.données.transaction.statut).toBe('effectue');

    const retrait = await request(app)
      .post(`/api/comptes/${compte.id}/retrait`)
      .send({ montant: 120.25, description: 'Retrait guichet' });
    expect(retrait.statusCode).toBe(200);
    expect(retrait.body.données.compte.solde).toBe(379.75);

    const historique = await request(app)
      .get(`/api/comptes/${compte.id}/transactions?type=retrait`);
    expect(historique.statusCode).toBe(200);
    expect(historique.body.données.transactions).toHaveLength(1);
    expect(historique.body.données.transactions[0].type).toBe('retrait');
  });

  test('effectue un virement interne entre deux comptes', async () => {
    const source = await createAccount({ nom: 'Source Interne' });
    const destination = await createAccount({ nom: 'Destination Interne' });

    await request(app)
      .post(`/api/comptes/${source.id}/depot`)
      .send({ montant: 300 });

    const transfer = await request(app)
      .post(`/api/comptes/${source.id}/virement`)
      .send({
        montant: 75,
        compteDestinationId: destination.id,
        description: 'Paiement fournisseur',
      });

    expect(transfer.statusCode).toBe(200);
    expect(transfer.body.données.transaction.type).toBe('virement_interne');
    expect(transfer.body.données.compteSource.solde).toBe(225);
    expect(transfer.body.données.compteDestination.solde).toBe(75);
  });

  test('effectue un virement externe avec donnees bancaires', async () => {
    const source = await createAccount({ nom: 'Source Externe' });

    await request(app)
      .post(`/api/comptes/${source.id}/depot`)
      .send({ montant: 250 });

    const transfer = await request(app)
      .post(`/api/comptes/${source.id}/virement`)
      .send({
        montant: 90,
        description: 'Facture prestataire',
        banqueDestination: {
          nom: 'Banque Partenaire',
          code: 'PARTCMCX',
          iban: 'FR7630006000011234567890189',
          beneficiaire: 'Prestataire SARL',
        },
      });

    expect(transfer.statusCode).toBe(200);
    expect(transfer.body.données.transaction.type).toBe('virement_externe');
    expect(transfer.body.données.compteSource.solde).toBe(160);
  });

  test('retourne les erreurs transactionnelles attendues', async () => {
    const compte = await createAccount({ nom: 'Erreurs Transaction' });

    const insufficient = await request(app)
      .post(`/api/comptes/${compte.id}/retrait`)
      .send({ montant: 10 });
    expect(insufficient.statusCode).toBe(422);

    await request(app)
      .post(`/api/comptes/${compte.id}/depot`)
      .send({ montant: 50 });

    const selfTransfer = await request(app)
      .post(`/api/comptes/${compte.id}/virement`)
      .send({ montant: 10, compteDestinationId: compte.id });
    expect(selfTransfer.statusCode).toBe(400);

    const missingDestination = await request(app)
      .post(`/api/comptes/${compte.id}/virement`)
      .send({ montant: 10 });
    expect(missingDestination.statusCode).toBe(400);

    const incompleteBank = await request(app)
      .post(`/api/comptes/${compte.id}/virement`)
      .send({
        montant: 10,
        banqueDestination: { nom: 'Banque Partenaire', beneficiaire: 'Client' },
      });
    expect(incompleteBank.statusCode).toBe(400);

    const unknownHistory = await request(app)
      .get('/api/comptes/id-inconnu/transactions');
    expect(unknownHistory.statusCode).toBe(404);
  });
});
