(() => {
  const state = {
    accounts: [],
    transactions: [],
    stats: {},
    selectedAccountId: null,
    mode: 'depot',
    transferKind: 'interne',
  };

  const money = new Intl.NumberFormat('fr-FR', {
    style: 'currency',
    currency: 'XAF',
    maximumFractionDigits: 0,
  });

  const byId = (id) => document.getElementById(id);
  const dom = {
    apiState: byId('apiState'),
    refreshButton: byId('refreshButton'),
    activeAccount: byId('activeAccount'),
    sourceAccount: byId('sourceAccount'),
    destinationAccount: byId('destinationAccount'),
    selectedBalance: byId('selectedBalance'),
    selectedEmail: byId('selectedEmail'),
    selectedRole: byId('selectedRole'),
    selectedCreatedAt: byId('selectedCreatedAt'),
    metricAccounts: byId('metricAccounts'),
    metricActive: byId('metricActive'),
    metricAdmins: byId('metricAdmins'),
    metricBalance: byId('metricBalance'),
    operationForm: byId('operationForm'),
    accountForm: byId('accountForm'),
    amount: byId('amount'),
    description: byId('description'),
    transferFields: byId('transferFields'),
    internalDestinationField: byId('internalDestinationField'),
    externalDestinationFields: byId('externalDestinationFields'),
    bankName: byId('bankName'),
    bankCode: byId('bankCode'),
    iban: byId('iban'),
    beneficiary: byId('beneficiary'),
    submitOperation: byId('submitOperation'),
    operationStatus: byId('operationStatus'),
    riskBar: byId('riskBar'),
    riskLabel: byId('riskLabel'),
    riskValidation: byId('riskValidation'),
    operationReference: byId('operationReference'),
    accountsTable: byId('accountsTable'),
    accountsCount: byId('accountsCount'),
    transactionsTable: byId('transactionsTable'),
    transactionsCount: byId('transactionsCount'),
    toast: byId('toast'),
  };

  const getData = (payload) => (
    payload?.données ||
    payload?.donnees ||
    payload?.['données'] ||
    payload?.['donnÃ©es'] ||
    {}
  );

  const getErrors = (payload) => {
    const errors = payload?.erreurs || [];
    return errors.map((error) => error.message).join(', ');
  };

  const api = async (path, options = {}) => {
    const response = await fetch(path, {
      headers: {
        'Content-Type': 'application/json',
        ...(options.headers || {}),
      },
      ...options,
    });

    const payload = await response.json().catch(() => ({}));
    if (!response.ok) {
      throw new Error(payload.message || getErrors(payload) || `Erreur HTTP ${response.status}`);
    }

    return payload;
  };

  const showToast = (message, type = 'success') => {
    dom.toast.textContent = message;
    dom.toast.classList.toggle('is-error', type === 'error');
    dom.toast.classList.add('is-visible');
    window.clearTimeout(showToast.timer);
    showToast.timer = window.setTimeout(() => {
      dom.toast.classList.remove('is-visible');
    }, 3600);
  };

  const setApiState = (status) => {
    dom.apiState.classList.remove('is-online', 'is-offline');
    if (status === 'online') {
      dom.apiState.classList.add('is-online');
      dom.apiState.querySelector('span:last-child').textContent = 'API connectée';
      return;
    }
    if (status === 'offline') {
      dom.apiState.classList.add('is-offline');
      dom.apiState.querySelector('span:last-child').textContent = 'API indisponible';
      return;
    }
    dom.apiState.querySelector('span:last-child').textContent = 'Connexion API';
  };

  const formatMoney = (value) => money.format(Number(value || 0));

  const getSelectedAccount = () => (
    state.accounts.find((account) => account.id === state.selectedAccountId) || null
  );

  const option = (value, label) => {
    const element = document.createElement('option');
    element.value = value;
    element.textContent = label;
    return element;
  };

  const fillAccountSelect = (select, accounts, selectedId, emptyLabel = 'Aucun compte') => {
    select.innerHTML = '';
    if (!accounts.length) {
      select.appendChild(option('', emptyLabel));
      select.disabled = true;
      return;
    }

    accounts.forEach((account) => {
      select.appendChild(option(account.id, `${account.nom} - ${formatMoney(account.solde)}`));
    });
    select.disabled = false;
    select.value = accounts.some((account) => account.id === selectedId) ? selectedId : accounts[0].id;
  };

  const syncSelection = () => {
    if (!state.accounts.length) {
      state.selectedAccountId = null;
      return;
    }

    const exists = state.accounts.some((account) => account.id === state.selectedAccountId);
    if (!exists) {
      state.selectedAccountId = state.accounts[0].id;
    }
  };

  const loadTransactions = async () => {
    if (!state.selectedAccountId) {
      state.transactions = [];
      return;
    }

    const payload = await api(`/api/comptes/${state.selectedAccountId}/transactions?limite=100`);
    state.transactions = getData(payload).transactions || [];
  };

  const loadData = async () => {
    setApiState('loading');
    dom.operationStatus.textContent = 'Synchronisation';

    try {
      await api('/');
      const [accountsPayload, statsPayload] = await Promise.all([
        api('/api/comptes?limite=100'),
        api('/api/comptes/stats'),
      ]);

      state.accounts = getData(accountsPayload).comptes || [];
      state.stats = getData(statsPayload).stats || {};
      syncSelection();
      await loadTransactions();
      render();
      setApiState('online');
      dom.operationStatus.textContent = 'Prêt';
    } catch (error) {
      setApiState('offline');
      dom.operationStatus.textContent = 'Erreur';
      showToast(error.message, 'error');
    }
  };

  const renderSelects = () => {
    fillAccountSelect(dom.activeAccount, state.accounts, state.selectedAccountId);
    fillAccountSelect(dom.sourceAccount, state.accounts, state.selectedAccountId);

    const destinations = state.accounts.filter((account) => account.id !== dom.sourceAccount.value);
    fillAccountSelect(dom.destinationAccount, destinations, destinations[0]?.id, 'Aucun autre compte');
  };

  const renderSelectedAccount = () => {
    const account = getSelectedAccount();
    if (!account) {
      dom.selectedBalance.textContent = formatMoney(0);
      dom.selectedEmail.textContent = 'Aucun compte';
      dom.selectedRole.textContent = 'Rôle indisponible';
      dom.selectedCreatedAt.textContent = 'Création indisponible';
      return;
    }

    dom.selectedBalance.textContent = formatMoney(account.solde);
    dom.selectedEmail.textContent = account.email;
    dom.selectedRole.textContent = account.role === 'admin' ? 'Administrateur' : 'Utilisateur';
    dom.selectedCreatedAt.textContent = new Date(account.creeLe).toLocaleDateString('fr-FR');
  };

  const renderMetrics = () => {
    dom.metricAccounts.textContent = state.stats.total || 0;
    dom.metricActive.textContent = state.stats.actifs || 0;
    dom.metricAdmins.textContent = state.stats.admins || 0;
    dom.metricBalance.textContent = formatMoney(state.stats.soldeTotal || 0);
  };

  const tag = (text, className) => {
    const span = document.createElement('span');
    span.className = `tag ${className}`;
    span.textContent = text;
    return span;
  };

  const renderAccountsTable = () => {
    dom.accountsTable.innerHTML = '';
    dom.accountsCount.textContent = `${state.accounts.length} compte${state.accounts.length > 1 ? 's' : ''}`;

    if (!state.accounts.length) {
      const row = dom.accountsTable.insertRow();
      const cell = row.insertCell();
      cell.colSpan = 5;
      cell.textContent = 'Aucun compte disponible';
      return;
    }

    state.accounts.forEach((account) => {
      const row = dom.accountsTable.insertRow();
      row.insertCell().textContent = account.nom;
      row.insertCell().textContent = account.email;
      row.insertCell().appendChild(tag(account.role, account.role === 'admin' ? 'tag-blue' : 'tag-green'));
      row.insertCell().textContent = formatMoney(account.solde);

      const actionCell = row.insertCell();
      const button = document.createElement('button');
      button.className = 'row-action';
      button.type = 'button';
      button.textContent = 'Sélectionner';
      button.addEventListener('click', async () => {
        state.selectedAccountId = account.id;
        await loadTransactions();
        render();
      });
      actionCell.appendChild(button);
    });
  };

  const typeLabel = (type) => ({
    depot: 'Dépôt',
    retrait: 'Retrait',
    virement_interne: 'Virement interne',
    virement_externe: 'Virement externe',
  }[type] || type);

  const transactionClass = (type) => ({
    depot: 'tag-green',
    retrait: 'tag-red',
    virement_interne: 'tag-blue',
    virement_externe: 'tag-amber',
  }[type] || 'tag-blue');

  const signedAmount = (transaction) => {
    if (transaction.type === 'depot') return transaction.montant;
    if (transaction.type === 'virement_interne' && transaction.compteDestinationId === state.selectedAccountId) {
      return transaction.montant;
    }
    return -transaction.montant;
  };

  const renderTransactionsTable = () => {
    dom.transactionsTable.innerHTML = '';
    dom.transactionsCount.textContent = `${state.transactions.length} transaction${state.transactions.length > 1 ? 's' : ''}`;

    if (!state.transactions.length) {
      const row = dom.transactionsTable.insertRow();
      const cell = row.insertCell();
      cell.colSpan = 5;
      cell.textContent = 'Aucune transaction pour ce compte';
      return;
    }

    state.transactions.forEach((transaction) => {
      const row = dom.transactionsTable.insertRow();
      row.insertCell().appendChild(tag(typeLabel(transaction.type), transactionClass(transaction.type)));

      const amount = signedAmount(transaction);
      const amountCell = row.insertCell();
      amountCell.className = amount >= 0 ? 'amount-positive' : 'amount-negative';
      amountCell.textContent = `${amount >= 0 ? '+' : '-'} ${formatMoney(Math.abs(amount))}`;

      row.insertCell().appendChild(tag(transaction.statut, transaction.statut === 'effectue' ? 'tag-green' : 'tag-amber'));
      row.insertCell().textContent = transaction.description || 'Sans libellé';
      row.insertCell().textContent = new Date(transaction.creeLe).toLocaleString('fr-FR');
    });
  };

  const renderTransferVisibility = () => {
    const isTransfer = state.mode === 'virement';
    dom.transferFields.hidden = !isTransfer;
    dom.internalDestinationField.hidden = !isTransfer || state.transferKind !== 'interne';
    dom.externalDestinationFields.hidden = !isTransfer || state.transferKind !== 'externe';
  };

  const renderRisk = () => {
    const amount = Number(dom.amount.value || 0);
    let score = 18;

    if (amount > 100000) score += 18;
    if (amount > 500000) score += 22;
    if (state.mode === 'retrait') score += 8;
    if (state.mode === 'virement') score += 12;
    if (state.transferKind === 'externe') score += 18;

    score = Math.min(score, 100);
    dom.riskBar.style.width = `${score}%`;

    if (score >= 70) {
      dom.riskBar.style.background = 'var(--red)';
      dom.riskLabel.textContent = 'Élevé';
      dom.riskValidation.textContent = 'Contrôle renforcé';
    } else if (score >= 45) {
      dom.riskBar.style.background = 'var(--amber)';
      dom.riskLabel.textContent = 'Modéré';
      dom.riskValidation.textContent = 'Double lecture';
    } else {
      dom.riskBar.style.background = 'var(--green)';
      dom.riskLabel.textContent = 'Faible';
      dom.riskValidation.textContent = 'Automatique';
    }
  };

  const render = () => {
    renderSelects();
    renderSelectedAccount();
    renderMetrics();
    renderAccountsTable();
    renderTransactionsTable();
    renderTransferVisibility();
    renderRisk();
    dom.submitOperation.disabled = !state.accounts.length;
  };

  const setMode = (mode) => {
    state.mode = mode;
    document.querySelectorAll('[data-mode]').forEach((button) => {
      button.classList.toggle('is-active', button.dataset.mode === mode);
    });

    const labels = {
      depot: 'Enregistrer le dépôt',
      retrait: 'Valider le retrait',
      virement: 'Envoyer le virement',
    };
    dom.submitOperation.lastChild.textContent = labels[mode];
    renderTransferVisibility();
    renderRisk();
  };

  const setTransferKind = (kind) => {
    state.transferKind = kind;
    document.querySelectorAll('[data-transfer-kind]').forEach((button) => {
      button.classList.toggle('is-active', button.dataset.transferKind === kind);
    });
    renderTransferVisibility();
    renderRisk();
  };

  const createAccount = async (event) => {
    event.preventDefault();

    const body = {
      nom: byId('accountName').value.trim(),
      email: byId('accountEmail').value.trim(),
      motDePasse: byId('accountPassword').value,
      role: byId('accountRole').value,
    };

    try {
      const payload = await api('/api/comptes', {
        method: 'POST',
        body: JSON.stringify(body),
      });
      const account = getData(payload).compte;
      state.selectedAccountId = account?.id || state.selectedAccountId;
      dom.accountForm.reset();
      showToast(payload.message || 'Compte créé');
      await loadData();
    } catch (error) {
      showToast(error.message, 'error');
    }
  };

  const operationPayload = () => {
    const amount = Number(dom.amount.value);
    const description = dom.description.value.trim();

    if (state.mode !== 'virement') {
      return { montant: amount, description };
    }

    if (state.transferKind === 'interne') {
      return {
        montant: amount,
        description,
        compteDestinationId: dom.destinationAccount.value,
      };
    }

    return {
      montant: amount,
      description,
      banqueDestination: {
        nom: dom.bankName.value.trim(),
        code: dom.bankCode.value.trim(),
        iban: dom.iban.value.trim(),
        beneficiaire: dom.beneficiary.value.trim(),
      },
    };
  };

  const executeOperation = async (event) => {
    event.preventDefault();

    const accountId = dom.sourceAccount.value;
    if (!accountId) {
      showToast('Aucun compte source sélectionné', 'error');
      return;
    }

    const endpoints = {
      depot: `/api/comptes/${accountId}/depot`,
      retrait: `/api/comptes/${accountId}/retrait`,
      virement: `/api/comptes/${accountId}/virement`,
    };

    try {
      dom.operationStatus.textContent = 'Traitement';
      const payload = await api(endpoints[state.mode], {
        method: 'POST',
        body: JSON.stringify(operationPayload()),
      });

      const transaction = getData(payload).transaction;
      dom.operationReference.textContent = transaction?.id ? transaction.id.slice(0, 8).toUpperCase() : 'Validée';
      dom.amount.value = '';
      dom.description.value = '';
      showToast(payload.message || 'Transaction exécutée');
      state.selectedAccountId = accountId;
      await loadData();
    } catch (error) {
      dom.operationStatus.textContent = 'Erreur';
      showToast(error.message, 'error');
    }
  };

  const bindEvents = () => {
    dom.refreshButton.addEventListener('click', loadData);
    dom.activeAccount.addEventListener('change', async (event) => {
      state.selectedAccountId = event.target.value;
      await loadTransactions();
      render();
    });
    dom.sourceAccount.addEventListener('change', async (event) => {
      state.selectedAccountId = event.target.value;
      await loadTransactions();
      render();
    });
    dom.amount.addEventListener('input', renderRisk);
    dom.accountForm.addEventListener('submit', createAccount);
    dom.operationForm.addEventListener('submit', executeOperation);

    document.querySelectorAll('[data-mode]').forEach((button) => {
      button.addEventListener('click', () => setMode(button.dataset.mode));
    });
    document.querySelectorAll('[data-transfer-kind]').forEach((button) => {
      button.addEventListener('click', () => setTransferKind(button.dataset.transferKind));
    });
  };

  bindEvents();
  loadData();
})();
