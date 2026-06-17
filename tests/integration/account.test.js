const request = require('supertest');
const app     = require('../../src/app');

// ─────────────────────────────────────────────────────────────
// DONNÉES DE TEST
// ─────────────────────────────────────────────────────────────
const compteValide = {
  nom: 'Jean Dupont',
  email: 'jean.dupont@example.com',
  motDePasse: 'MotDePasse1',
  role: 'user',
};

const compteAdmin = {
  nom: 'Admin Principal',
  email: 'admin@example.com',
  motDePasse: 'Admin1234',
  role: 'admin',
};

// ─────────────────────────────────────────────────────────────
// SUITE 1 : Health check
// ─────────────────────────────────────────────────────────────
describe('🟢 Health Check', () => {
  test('GET / → retourne 200 et API opérationnelle', async () => {
    const res = await request(app).get('/');
    expect(res.statusCode).toBe(200);
    expect(res.body.succès).toBe(true);
    expect(res.body.message).toMatch(/opérationnelle/i);
  });

  test('Route inexistante → retourne 404', async () => {
    const res = await request(app).get('/route-qui-nexiste-pas');
    expect(res.statusCode).toBe(404);
    expect(res.body.succès).toBe(false);
  });
});

// ─────────────────────────────────────────────────────────────
// SUITE 2 : Création de compte  POST /api/comptes
// ─────────────────────────────────────────────────────────────
describe('📝 POST /api/comptes — Création de compte', () => {

  test('✅ Créer un compte valide → 201', async () => {
    const res = await request(app).post('/api/comptes').send(compteValide);

    expect(res.statusCode).toBe(201);
    expect(res.body.succès).toBe(true);
    expect(res.body.données.compte).toHaveProperty('id');
    expect(res.body.données.compte.email).toBe(compteValide.email);
    expect(res.body.données.compte).not.toHaveProperty('motDePasse'); // jamais exposé !
    expect(res.body.données).toHaveProperty('token');
  });

  test('✅ Créer un compte admin → 201', async () => {
    const res = await request(app).post('/api/comptes').send(compteAdmin);
    expect(res.statusCode).toBe(201);
    expect(res.body.données.compte.role).toBe('admin');
  });

  test('❌ Email déjà utilisé → 409', async () => {
    // Créer une 2ème fois avec le même email
    const res = await request(app).post('/api/comptes').send(compteValide);
    expect(res.statusCode).toBe(409);
    expect(res.body.succès).toBe(false);
    expect(res.body.message).toMatch(/email/i);
  });

  test('❌ Nom manquant → 400', async () => {
    const res = await request(app).post('/api/comptes').send({
      email: 'test2@example.com',
      motDePasse: 'MotDePasse1',
    });
    expect(res.statusCode).toBe(400);
    expect(res.body.erreurs.some(e => e.champ === 'nom')).toBe(true);
  });

  test('❌ Email invalide → 400', async () => {
    const res = await request(app).post('/api/comptes').send({
      nom: 'Test User',
      email: 'pas-un-email',
      motDePasse: 'MotDePasse1',
    });
    expect(res.statusCode).toBe(400);
    expect(res.body.erreurs.some(e => e.champ === 'email')).toBe(true);
  });

  test('❌ Mot de passe trop court → 400', async () => {
    const res = await request(app).post('/api/comptes').send({
      nom: 'Test User',
      email: 'test3@example.com',
      motDePasse: 'abc',
    });
    expect(res.statusCode).toBe(400);
    expect(res.body.erreurs.some(e => e.champ === 'motDePasse')).toBe(true);
  });

  test('❌ Mot de passe sans majuscule → 400', async () => {
    const res = await request(app).post('/api/comptes').send({
      nom: 'Test User',
      email: 'test4@example.com',
      motDePasse: 'motdepasse1', // pas de majuscule
    });
    expect(res.statusCode).toBe(400);
  });

  test('❌ Rôle invalide → 400', async () => {
    const res = await request(app).post('/api/comptes').send({
      nom: 'Test User',
      email: 'test5@example.com',
      motDePasse: 'MotDePasse1',
      role: 'superadmin', // invalide
    });
    expect(res.statusCode).toBe(400);
  });

  test('❌ Corps vide → 400', async () => {
    const res = await request(app).post('/api/comptes').send({});
    expect(res.statusCode).toBe(400);
    expect(res.body.erreurs.length).toBeGreaterThan(0);
  });
});

// ─────────────────────────────────────────────────────────────
// SUITE 3 : Liste des comptes  GET /api/comptes
// ─────────────────────────────────────────────────────────────
describe('📋 GET /api/comptes — Liste des comptes', () => {

  test('✅ Lister les comptes → 200 avec pagination', async () => {
    const res = await request(app).get('/api/comptes');
    expect(res.statusCode).toBe(200);
    expect(res.body.succès).toBe(true);
    expect(res.body.données).toHaveProperty('comptes');
    expect(res.body.données).toHaveProperty('pagination');
    expect(Array.isArray(res.body.données.comptes)).toBe(true);
  });

  test('✅ Aucun compte n\'expose son mot de passe', async () => {
    const res = await request(app).get('/api/comptes');
    res.body.données.comptes.forEach(c => {
      expect(c).not.toHaveProperty('motDePasse');
    });
  });

  test('✅ Pagination fonctionne', async () => {
    const res = await request(app).get('/api/comptes?page=1&limite=1');
    expect(res.statusCode).toBe(200);
    expect(res.body.données.comptes.length).toBeLessThanOrEqual(1);
    expect(res.body.données.pagination.limite).toBe(1);
  });

  test('✅ Filtre par rôle admin', async () => {
    const res = await request(app).get('/api/comptes?role=admin');
    expect(res.statusCode).toBe(200);
    res.body.données.comptes.forEach(c => {
      expect(c.role).toBe('admin');
    });
  });

  test('✅ Filtre par rôle user', async () => {
    const res = await request(app).get('/api/comptes?role=user');
    expect(res.statusCode).toBe(200);
    res.body.données.comptes.forEach(c => {
      expect(c.role).toBe('user');
    });
  });

  test('❌ Page invalide → 400', async () => {
    const res = await request(app).get('/api/comptes?page=abc');
    expect(res.statusCode).toBe(400);
  });

  test('❌ Limite invalide → 400', async () => {
    const res = await request(app).get('/api/comptes?limite=200');
    expect(res.statusCode).toBe(400);
  });
});

// ─────────────────────────────────────────────────────────────
// SUITE 4 : Obtenir un compte par ID  GET /api/comptes/:id
// ─────────────────────────────────────────────────────────────
describe('🔍 GET /api/comptes/:id — Compte par ID', () => {
  let idCompte;

  // Créer un compte frais pour ce bloc
  beforeAll(async () => {
    const res = await request(app).post('/api/comptes').send({
      nom: 'Marie Curie',
      email: 'marie.curie@example.com',
      motDePasse: 'Science123',
    });
    idCompte = res.body.données.compte.id;
  });

  test('✅ Trouver un compte existant → 200', async () => {
    const res = await request(app).get(`/api/comptes/${idCompte}`);
    expect(res.statusCode).toBe(200);
    expect(res.body.données.compte.id).toBe(idCompte);
    expect(res.body.données.compte.nom).toBe('Marie Curie');
  });

  test('❌ ID inexistant → 404', async () => {
    const res = await request(app).get('/api/comptes/id-qui-nexiste-vraiment-pas');
    expect(res.statusCode).toBe(404);
    expect(res.body.succès).toBe(false);
  });
});

// ─────────────────────────────────────────────────────────────
// SUITE 5 : Statistiques  GET /api/comptes/stats
// ─────────────────────────────────────────────────────────────
describe('📊 GET /api/comptes/stats — Statistiques', () => {
  test('✅ Retourner les statistiques → 200', async () => {
    const res = await request(app).get('/api/comptes/stats');
    expect(res.statusCode).toBe(200);
    expect(res.body.données.stats).toHaveProperty('total');
    expect(res.body.données.stats).toHaveProperty('actifs');
    expect(res.body.données.stats).toHaveProperty('admins');
    expect(res.body.données.stats.total).toBeGreaterThan(0);
  });
});