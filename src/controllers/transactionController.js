const Account = require('../models/account');
const { Transaction, TYPES, STATUTS } = require('../models/transaction');

const répondre = (res, status, données) => res.status(status).json(données);

// ─────────────────────────────────────────────────────────────
// POST /api/comptes/:id/depot  →  Effectuer un dépôt
// ─────────────────────────────────────────────────────────────
const effectuerDepot = async (req, res, next) => {
  let transaction = null;
  try {
    const { id } = req.params;
    const { montant, description = '' } = req.body;

    // Vérifier que le compte existe
    const compte = await Account.trouverParId(id);
    if (!compte) {
      return répondre(res, 404, {
        succès: false,
        message: `Aucun compte trouvé avec l'ID : ${id}`,
      });
    }

    // Créer la transaction en attente
    transaction = await Transaction.créer({
      type: TYPES.DEPOT,
      montant,
      compteSourceId: id,
      description,
    });

    // Créditer le compte
    const compteMAJ = await Account.mettreAJourSolde(id, montant);

    // Marquer la transaction comme effectuée
    await Transaction.mettreAJourStatut(transaction.id, STATUTS.EFFECTUE);
    transaction.statut = STATUTS.EFFECTUE;

    répondre(res, 200, {
      succès: true,
      message: `Dépôt de ${montant} effectué avec succès`,
      données: {
        transaction,
        compte: compteMAJ,
      },
    });
  } catch (err) {
    // En cas d'erreur, marquer la transaction comme échouée
    if (transaction) {
      await Transaction.mettreAJourStatut(transaction.id, STATUTS.ECHEC);
    }
    next(err);
  }
};

// ─────────────────────────────────────────────────────────────
// POST /api/comptes/:id/retrait  →  Effectuer un retrait
// ─────────────────────────────────────────────────────────────
const effectuerRetrait = async (req, res, next) => {
  let transaction = null;
  try {
    const { id } = req.params;
    const { montant, description = '' } = req.body;

    // Vérifier que le compte existe
    const compte = await Account.trouverParId(id);
    if (!compte) {
      return répondre(res, 404, {
        succès: false,
        message: `Aucun compte trouvé avec l'ID : ${id}`,
      });
    }

    // Vérifier le solde avant tout
    await Account.verifierSolde(id, montant);

    // Créer la transaction en attente
    transaction = await Transaction.créer({
      type: TYPES.RETRAIT,
      montant,
      compteSourceId: id,
      description,
    });

    // Débiter le compte (montant négatif)
    const compteMAJ = await Account.mettreAJourSolde(id, -montant);

    // Marquer la transaction comme effectuée
    await Transaction.mettreAJourStatut(transaction.id, STATUTS.EFFECTUE);
    transaction.statut = STATUTS.EFFECTUE;

    répondre(res, 200, {
      succès: true,
      message: `Retrait de ${montant} effectué avec succès`,
      données: {
        transaction,
        compte: compteMAJ,
      },
    });
  } catch (err) {
    if (transaction) {
      await Transaction.mettreAJourStatut(transaction.id, STATUTS.ECHEC);
    }
    next(err);
  }
};

// ─────────────────────────────────────────────────────────────
// POST /api/comptes/:id/virement  →  Virement interne ou externe
// ─────────────────────────────────────────────────────────────
const effectuerVirement = async (req, res, next) => {
  let transaction = null;
  try {
    const { id } = req.params;
    const {
      montant,
      description = '',
      compteDestinationId,      // présent si virement interne
      banqueDestination,        // présent si virement externe : { nom, code, iban, beneficiaire }
    } = req.body;

    // Vérifier que le compte source existe
    const compteSource = await Account.trouverParId(id);
    if (!compteSource) {
      return répondre(res, 404, {
        succès: false,
        message: `Compte source introuvable : ${id}`,
      });
    }

    // Vérifier le solde
    await Account.verifierSolde(id, montant);

    // ── Virement INTERNE (même banque) ────────────────────
    if (compteDestinationId) {
      if (compteDestinationId === id) {
        return répondre(res, 400, {
          succès: false,
          message: 'Le compte source et destination ne peuvent pas être identiques',
        });
      }

      const compteDestination = await Account.trouverParId(compteDestinationId);
      if (!compteDestination) {
        return répondre(res, 404, {
          succès: false,
          message: `Compte destination introuvable : ${compteDestinationId}`,
        });
      }

      transaction = await Transaction.créer({
        type: TYPES.VIREMENT_INTERNE,
        montant,
        compteSourceId: id,
        compteDestinationId,
        description,
      });

      // Opérations atomiques : débit source + crédit destination
      const [sourceMAJ, destinationMAJ] = await Promise.all([
        Account.mettreAJourSolde(id, -montant),
        Account.mettreAJourSolde(compteDestinationId, montant),
      ]);

      await Transaction.mettreAJourStatut(transaction.id, STATUTS.EFFECTUE);
      transaction.statut = STATUTS.EFFECTUE;

      return répondre(res, 200, {
        succès: true,
        message: `Virement interne de ${montant} effectué avec succès`,
        données: {
          transaction,
          compteSource: sourceMAJ,
          compteDestination: destinationMAJ,
        },
      });
    }

    // ── Virement EXTERNE (autre banque) ───────────────────
    if (banqueDestination) {
      const { nom, code, iban, beneficiaire } = banqueDestination;

      if (!nom || !iban || !beneficiaire) {
        return répondre(res, 400, {
          succès: false,
          message: 'Informations banque externe incomplètes (nom, iban, beneficiaire requis)',
        });
      }

      transaction = await Transaction.créer({
        type: TYPES.VIREMENT_EXTERNE,
        montant,
        compteSourceId: id,
        banqueDestination: { nom, code, iban, beneficiaire },
        description,
      });

      // Débiter le compte source
      const sourceMAJ = await Account.mettreAJourSolde(id, -montant);

      // Ici vous intégreriez un vrai appel vers l'API de la banque partenaire
      // ex: await BanqueExterneService.envoyerVirement({ iban, montant, beneficiaire });

      await Transaction.mettreAJourStatut(transaction.id, STATUTS.EFFECTUE);
      transaction.statut = STATUTS.EFFECTUE;

      return répondre(res, 200, {
        succès: true,
        message: `Virement externe de ${montant} vers ${nom} effectué avec succès`,
        données: {
          transaction,
          compteSource: sourceMAJ,
        },
      });
    }

    // Ni interne ni externe → erreur
    return répondre(res, 400, {
      succès: false,
      message: 'Précisez compteDestinationId (virement interne) ou banqueDestination (virement externe)',
    });

  } catch (err) {
    if (transaction) {
      await Transaction.mettreAJourStatut(transaction.id, STATUTS.ECHEC);
    }
    next(err);
  }
};

// ─────────────────────────────────────────────────────────────
// GET /api/comptes/:id/transactions  →  Historique des transactions
// ─────────────────────────────────────────────────────────────
const listerTransactions = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { page = 1, limite = 10, type } = req.query;

    const compte = await Account.trouverParId(id);
    if (!compte) {
      return répondre(res, 404, {
        succès: false,
        message: `Aucun compte trouvé avec l'ID : ${id}`,
      });
    }

    const résultat = await Transaction.listerParCompte(id, {
      page: parseInt(page),
      limite: parseInt(limite),
      type,
    });

    répondre(res, 200, {
      succès: true,
      message: 'Historique des transactions récupéré avec succès',
      données: résultat,
    });
  } catch (err) {
    next(err);
  }
};

// ─────────────────────────────────────────────────────────────
// GET /api/transactions/stats  →  Statistiques globales
// ─────────────────────────────────────────────────────────────
const statsTransactions = async (req, res, next) => {
  try {
    const stats = Transaction.stats();
    répondre(res, 200, {
      succès: true,
      données: { stats },
    });
  } catch (err) {
    next(err);
  }
};

module.exports = {
  effectuerDepot,
  effectuerRetrait,
  effectuerVirement,
  listerTransactions,
  statsTransactions,
}