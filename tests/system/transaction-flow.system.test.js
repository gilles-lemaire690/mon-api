const request = require('supertest');
const app = require('../../src/app');

const uniqueEmail = (prefix) => `${prefix}.${Date.now()}.${Math.random().toString(16).slice(2)}@example.com`;

describe('System tests - Banking transaction flow', () => {
  test('cree deux comptes puis execute depot, virement et retrait bout en bout', async () => {
    const sourceRes = await request(app).post('/api/comptes').send({
      nom: 'Client Source',
      email: uniqueEmail('system.source'),
      motDePasse: 'Source123',
    });
    const destinationRes = await request(app).post('/api/comptes').send({
      nom: 'Client Destination',
      email: uniqueEmail('system.destination'),
      motDePasse: 'Destination123',
    });

    expect(sourceRes.statusCode).toBe(201);
    expect(destinationRes.statusCode).toBe(201);

    const sourceId = sourceRes.body.données.compte.id;
    const destinationId = destinationRes.body.données.compte.id;

    const depot = await request(app)
      .post(`/api/comptes/${sourceId}/depot`)
      .send({ montant: 1000, description: 'Alimentation initiale' });
    expect(depot.statusCode).toBe(200);

    const virement = await request(app)
      .post(`/api/comptes/${sourceId}/virement`)
      .send({
        montant: 275,
        compteDestinationId: destinationId,
        description: 'Paiement interne',
      });
    expect(virement.statusCode).toBe(200);

    const retrait = await request(app)
      .post(`/api/comptes/${sourceId}/retrait`)
      .send({ montant: 125, description: 'Retrait carte' });
    expect(retrait.statusCode).toBe(200);

    const sourceFinal = await request(app).get(`/api/comptes/${sourceId}`);
    const destinationFinal = await request(app).get(`/api/comptes/${destinationId}`);
    expect(sourceFinal.body.données.compte.solde).toBe(600);
    expect(destinationFinal.body.données.compte.solde).toBe(275);

    const historique = await request(app).get(`/api/comptes/${sourceId}/transactions`);
    expect(historique.statusCode).toBe(200);
    expect(historique.body.données.transactions).toHaveLength(3);
    expect(historique.body.données.transactions.every((tx) => tx.statut === 'effectue')).toBe(true);
  }, 10000);
});
