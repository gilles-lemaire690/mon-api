import { beforeEach, describe, it, expect, vi } from 'vitest';

// Hooks de test
beforeEach(() => {
  // Recharger le module entre chaque test pour réinitialiser la "DB" en mémoire
  vi.resetModules();
  process.env.BCRYPT_ROUNDS = '1'; // accélère le hashage en tests
});

describe('Account model', () => {
  it('crée et sanitize un compte', async () => {
    const Account = require('../../src/models/account');
    const compte = await Account.create({ nom: 'Alice', email: 'ALICE@example.com', motDePasse: 'secret' });
    expect(compte).toHaveProperty('id');
    expect(compte).toHaveProperty('nom', 'Alice');
    expect(compte).toHaveProperty('email', 'alice@example.com');
    expect(compte).not.toHaveProperty('motDePasse');
    expect(compte.solde).toBe(0);
    expect(compte.actif).toBe(true);
  });

  it('rejette un email déjà utilisé', async () => {
    const Account = require('../../src/models/account');
    await Account.create({ nom: 'Bob', email: 'bob@example.com', motDePasse: 'x' });
    await expect(Account.create({ nom: 'Bob2', email: 'BOB@example.com', motDePasse: 'y' }))
      .rejects.toMatchObject({ code: 'EMAIL_DEJA_UTILISE' });
  });

  it('vérifie le mot de passe', async () => {
    const Account = require('../../src/models/account');
    const acc = await Account.create({ nom: 'C', email: 'c@example.com', motDePasse: 'mypw' });
    const full = await Account.trouverParIdComplet(acc.id);
    const ok = await Account.verifierMotDePasse('mypw', full.motDePasse);
    expect(ok).toBe(true);
  });

  it('met à jour le solde et détecte solde insuffisant', async () => {
    const Account = require('../../src/models/account');
    const acc = await Account.create({ nom: 'D', email: 'd@example.com', motDePasse: 'p' });
    const updated = await Account.mettreAJourSolde(acc.id, 100.123);
    expect(updated.solde).toBe(100.12);
    await expect(Account.verifierSolde(acc.id, 200)).rejects.toMatchObject({ code: 'SOLDE_INSUFFISANT' });
    const ok = await Account.verifierSolde(acc.id, 50);
    expect(ok).toBe(true);
  });

  it('liste tous les comptes et fournit des stats', async () => {
    const Account = require('../../src/models/account');
    await Account.create({ nom: 'E1', email: 'e1@example.com', motDePasse: '1', role: 'admin' });
    await Account.create({ nom: 'E2', email: 'e2@example.com', motDePasse: '2', role: 'user' });
    const list = await Account.listerTous({ page: 1, limite: 10 });
    expect(list.comptes.length).toBeGreaterThanOrEqual(2);
    const stats = Account.stats();
    expect(stats.total).toBeGreaterThanOrEqual(2);
    expect(stats.admins).toBeGreaterThanOrEqual(1);
  });
});