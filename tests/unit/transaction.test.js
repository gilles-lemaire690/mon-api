describe('Transaction model', () => {
  const transactionModulePath = '../../src/models/transaction';

  beforeEach(() => {
    delete require.cache[require.resolve(transactionModulePath)];
  });

  it('cree une transaction avec statut en cours par defaut', async () => {
    const { Transaction, TYPES, STATUTS } = require('../../src/models/transaction');

    const tx = await Transaction.créer({
      type: TYPES.DEPOT,
      montant: 125.456,
      compteSourceId: 'compte-source',
      description: '  depot initial  ',
    });

    expect(tx).toHaveProperty('id');
    expect(tx.type).toBe(TYPES.DEPOT);
    expect(tx.montant).toBe(125.46);
    expect(tx.description).toBe('depot initial');
    expect(tx.statut).toBe(STATUTS.EN_COURS);
  });

  it('met a jour le statut et retourne null pour une transaction inconnue', async () => {
    const { Transaction, TYPES, STATUTS } = require('../../src/models/transaction');

    const tx = await Transaction.créer({
      type: TYPES.RETRAIT,
      montant: 20,
      compteSourceId: 'compte-source',
    });

    const updated = await Transaction.mettreAJourStatut(tx.id, STATUTS.EFFECTUE);
    expect(updated.statut).toBe(STATUTS.EFFECTUE);

    const missing = await Transaction.mettreAJourStatut('transaction-inconnue', STATUTS.ECHEC);
    expect(missing).toBeNull();
  });

  it('liste par compte avec pagination et filtre par type', async () => {
    const { Transaction, TYPES, STATUTS } = require('../../src/models/transaction');

    await Transaction.créer({
      type: TYPES.DEPOT,
      montant: 100,
      compteSourceId: 'compte-a',
      statut: STATUTS.EFFECTUE,
    });
    await Transaction.créer({
      type: TYPES.VIREMENT_INTERNE,
      montant: 50,
      compteSourceId: 'compte-a',
      compteDestinationId: 'compte-b',
      statut: STATUTS.EFFECTUE,
    });
    await Transaction.créer({
      type: TYPES.RETRAIT,
      montant: 10,
      compteSourceId: 'compte-b',
      statut: STATUTS.EFFECTUE,
    });

    const page = await Transaction.listerParCompte('compte-a', { page: 1, limite: 1 });
    expect(page.transactions).toHaveLength(1);
    expect(page.pagination.suivante).toBe(2);
    expect(page.pagination.precedente).toBeNull();

    const virements = await Transaction.listerParCompte('compte-b', {
      type: TYPES.VIREMENT_INTERNE,
    });
    expect(virements.transactions).toHaveLength(1);
    expect(virements.transactions[0].type).toBe(TYPES.VIREMENT_INTERNE);
  });

  it('calcule les statistiques globales par type et statut', async () => {
    const { Transaction, TYPES, STATUTS } = require('../../src/models/transaction');

    await Transaction.créer({
      type: TYPES.DEPOT,
      montant: 200,
      compteSourceId: 'compte-a',
      statut: STATUTS.EFFECTUE,
    });
    await Transaction.créer({
      type: TYPES.RETRAIT,
      montant: 40,
      compteSourceId: 'compte-a',
      statut: STATUTS.EFFECTUE,
    });
    await Transaction.créer({
      type: TYPES.VIREMENT_EXTERNE,
      montant: 30,
      compteSourceId: 'compte-a',
      banqueDestination: { nom: 'Bank', iban: 'FR7630006000011234567890189', beneficiaire: 'Client' },
      statut: STATUTS.EFFECTUE,
    });
    await Transaction.créer({
      type: TYPES.DEPOT,
      montant: 999,
      compteSourceId: 'compte-a',
      statut: STATUTS.ECHEC,
    });

    const stats = Transaction.stats();
    expect(stats.totalTransactions).toBe(4);
    expect(stats.totalDepots).toBe(200);
    expect(stats.totalRetraits).toBe(40);
    expect(stats.totalVirements).toBe(30);
    expect(stats.parType.depot).toBe(2);
    expect(stats.parType.virementExterne).toBe(1);
  });
});
