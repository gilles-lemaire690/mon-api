const { v4: uuidv4 } = require('uuid');

// -----------------------------------------------------------
// BASE DE DONNÉES EN MÉMOIRE DES TRANSACTIONS
// -----------------------------------------------------------
const dbTransactions = [];

// Types de transactions supportés
const TYPES = Object.freeze({
  DEPOT: 'depot',
  RETRAIT: 'retrait',
  VIREMENT_INTERNE: 'virement_interne',   // entre deux comptes de la même banque
  VIREMENT_EXTERNE: 'virement_externe',   // vers une banque externe
});

// Statuts possibles
const STATUTS = Object.freeze({
  EN_COURS: 'en_cours',
  EFFECTUE: 'effectue',
  ECHEC: 'echec',
  ANNULE: 'annule',
});

class Transaction {
  // ── Créer une transaction ────────────────────────────────
  static async créer({
    type,
    montant,
    compteSourceId,
    compteDestinationId = null,
    banqueDestination = null,   // { nom, code, iban, beneficiaire }
    description = '',
    statut = STATUTS.EN_COURS,
  }) {
    const transaction = {
      id: uuidv4(),
      type,
      montant: parseFloat(montant.toFixed(2)),
      compteSourceId,
      compteDestinationId,
      banqueDestination,
      description: description.trim(),
      statut,
      creeLe: new Date().toISOString(),
      misAJourLe: new Date().toISOString(),
    };

    dbTransactions.push(transaction);
    return transaction;
  }

  // ── Mettre à jour le statut ──────────────────────────────
  static async mettreAJourStatut(id, statut) {
    const tx = dbTransactions.find(t => t.id === id);
    if (!tx) return null;
    tx.statut = statut;
    tx.misAJourLe = new Date().toISOString();
    return tx;
  }

  // ── Lister les transactions d'un compte ──────────────────
  static async listerParCompte(compteId, { page = 1, limite = 10, type } = {}) {
    let resultats = dbTransactions.filter(
      t => t.compteSourceId === compteId || t.compteDestinationId === compteId
    );

    if (type) resultats = resultats.filter(t => t.type === type);

    // Tri : plus récentes en premier
    resultats.sort((a, b) => new Date(b.creeLe) - new Date(a.creeLe));

    const total = resultats.length;
    const debut = (page - 1) * limite;
    const transactions = resultats.slice(debut, debut + limite);

    return {
      transactions,
      pagination: {
        total,
        page: parseInt(page),
        limite: parseInt(limite),
        totalPages: Math.ceil(total / limite),
        suivante: page * limite < total ? parseInt(page) + 1 : null,
        precedente: page > 1 ? parseInt(page) - 1 : null,
      },
    };
  }

  // ── Trouver une transaction par ID ───────────────────────
  static async trouverParId(id) {
    return dbTransactions.find(t => t.id === id) || null;
  }

  // ── Statistiques globales des transactions ───────────────
  static stats() {
    const totalDepots = dbTransactions
      .filter(t => t.type === TYPES.DEPOT && t.statut === STATUTS.EFFECTUE)
      .reduce((acc, t) => acc + t.montant, 0);

    const totalRetraits = dbTransactions
      .filter(t => t.type === TYPES.RETRAIT && t.statut === STATUTS.EFFECTUE)
      .reduce((acc, t) => acc + t.montant, 0);

    const totalVirements = dbTransactions
      .filter(t =>
        (t.type === TYPES.VIREMENT_INTERNE || t.type === TYPES.VIREMENT_EXTERNE) &&
        t.statut === STATUTS.EFFECTUE
      )
      .reduce((acc, t) => acc + t.montant, 0);

    return {
      totalTransactions: dbTransactions.length,
      totalDepots: parseFloat(totalDepots.toFixed(2)),
      totalRetraits: parseFloat(totalRetraits.toFixed(2)),
      totalVirements: parseFloat(totalVirements.toFixed(2)),
      parType: {
        depot: dbTransactions.filter(t => t.type === TYPES.DEPOT).length,
        retrait: dbTransactions.filter(t => t.type === TYPES.RETRAIT).length,
        virementInterne: dbTransactions.filter(t => t.type === TYPES.VIREMENT_INTERNE).length,
        virementExterne: dbTransactions.filter(t => t.type === TYPES.VIREMENT_EXTERNE).length,
      },
    };
  }
}

module.exports = { Transaction, TYPES, STATUTS };