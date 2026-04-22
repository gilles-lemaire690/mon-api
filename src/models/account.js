const { v4: uuidv4 } = require('uuid');
const bcrypt = require('bcryptjs');

// -----------------------------------------------------------
// BASE DE DONNÉES EN MÉMOIRE (remplaçable par MongoDB/PostgreSQL)
// -----------------------------------------------------------
const db = [];

class Account {
  // ── Créer un compte ──────────────────────────────────────
  static async create({ nom, email, motDePasse, role = 'user' }) {
    const existe = db.find(c => c.email.toLowerCase() === email.toLowerCase());
    if (existe) {
      const err = new Error('Cet email est déjà utilisé');
      err.code = 'EMAIL_DEJA_UTILISE';
      throw err;
    }

    const rounds = parseInt(process.env.BCRYPT_ROUNDS) || 12;
    const motDePasseHash = await bcrypt.hash(motDePasse, rounds);

    const compte = {
      id: uuidv4(),
      nom: nom.trim(),
      email: email.toLowerCase().trim(),
      motDePasse: motDePasseHash,
      role,
      solde: 0,           // ← NOUVEAU : solde initial à 0
      actif: true,
      creeLe: new Date().toISOString(),
      misAJourLe: new Date().toISOString(),
    };

    db.push(compte);
    return Account._sanitize(compte);
  }

  // ── Lister tous les comptes ──────────────────────────────
  static async listerTous({ page = 1, limite = 10, role, actif } = {}) {
    let resultats = [...db];

    if (role) resultats = resultats.filter(c => c.role === role);
    if (actif !== undefined) resultats = resultats.filter(c => c.actif === actif);

    const total = resultats.length;
    const debut = (page - 1) * limite;
    const comptes = resultats
      .slice(debut, debut + limite)
      .map(Account._sanitize);

    return {
      comptes,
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

  // ── Trouver par ID ───────────────────────────────────────
  static async trouverParId(id) {
    const compte = db.find(c => c.id === id);
    if (!compte) return null;
    return Account._sanitize(compte);
  }

  // ── Trouver par ID (avec mot de passe — usage interne) ───
  static async trouverParIdComplet(id) {
    return db.find(c => c.id === id) || null;
  }

  // ── Trouver par email (inclut le mot de passe) ───────────
  static async trouverParEmail(email) {
    return db.find(c => c.email === email.toLowerCase().trim()) || null;
  }

  // ── Vérifier mot de passe ────────────────────────────────
  static async verifierMotDePasse(motDePasse, hash) {
    return bcrypt.compare(motDePasse, hash);
  }

  // ── Mettre à jour le solde ───────────────────────────────
  static async mettreAJourSolde(id, montant) {
    const compte = db.find(c => c.id === id);
    if (!compte) {
      const err = new Error('Compte introuvable');
      err.code = 'NON_TROUVE';
      throw err;
    }
    compte.solde = parseFloat((compte.solde + montant).toFixed(2));
    compte.misAJourLe = new Date().toISOString();
    return Account._sanitize(compte);
  }

  // ── Vérifier si le solde est suffisant ───────────────────
  static async verifierSolde(id, montant) {
    const compte = db.find(c => c.id === id);
    if (!compte) {
      const err = new Error('Compte introuvable');
      err.code = 'NON_TROUVE';
      throw err;
    }
    if (compte.solde < montant) {
      const err = new Error('Solde insuffisant');
      err.code = 'SOLDE_INSUFFISANT';
      throw err;
    }
    return true;
  }

  // ── Supprimer le mot de passe avant d'envoyer au client ──
  static _sanitize(compte) {
    const { motDePasse, ...propres } = compte;
    return propres;
  }

  // ── Statistiques ─────────────────────────────────────────
  static stats() {
    const soldeTotalRaw = db.reduce((acc, c) => acc + c.solde, 0);
    return {
      total: db.length,
      actifs: db.filter(c => c.actif).length,
      inactifs: db.filter(c => !c.actif).length,
      admins: db.filter(c => c.role === 'admin').length,
      users: db.filter(c => c.role === 'user').length,
      soldeTotal: parseFloat(soldeTotalRaw.toFixed(2)),  // ← NOUVEAU
    };
  }
}

module.exports = Account;