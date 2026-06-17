const request = require('supertest');
const path = require('path');

// For system tests we spawn the actual server process or use the app require.
// Here we'll require the app and run high-level scenarios.
const app = require('../../src/app');

describe('System tests - End-to-end', () => {
  test('Create account then perform deposit and stats reflect it', async () => {
    const compte = {
      nom: 'System User',
      email: `sys${Date.now()}@example.com`,
      motDePasse: 'SysPass1',
    };

    // Create
    const resCreate = await request(app).post('/api/comptes').send(compte);
    expect(resCreate.statusCode).toBe(201);
    const id = resCreate.body.données.compte.id;

    // Deposit
    const resDepot = await request(app).post(`/api/comptes/${id}/depot`).send({ montant: 100 });
    expect(resDepot.statusCode).toBe(200);

    // Stats
    const resStats = await request(app).get('/api/comptes/stats');
    expect(resStats.statusCode).toBe(200);
    expect(resStats.body.données.stats.soldeTotal).toBeGreaterThanOrEqual(100);
  }, 10000);
});
