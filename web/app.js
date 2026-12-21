const API_BASE = window.TROC_API_BASE || '';
const $ = (selector) => document.querySelector(selector);
const listingGrid = $('#listing-grid');
const listingStatus = $('#listings-status');
const authDialog = $('#auth-dialog');
const listingDialog = $('#listing-dialog');
const profileDialog = $('#profile-dialog');
const detailDialog = $('#detail-dialog');
const publicProfileDialog = $('#public-profile-dialog');
const exchangeDialog = $('#exchange-dialog');
const exchangesDialog = $('#exchanges-dialog');
const loansDialog = $('#loans-dialog');
const freeLoansDialog = $('#free-loans-dialog');
const donationsDialog = $('#donations-dialog');
const notificationsDialog = $('#notifications-dialog');
const adminDisputesDialog = $('#admin-disputes-dialog');
const adminFreeLoanDisputesDialog = $('#admin-free-loan-disputes-dialog');
const adminServiceLoanDisputesDialog = $('#admin-service-loan-disputes-dialog');
const myListingsDialog = $('#my-listings-dialog');
const swapMatchesDialog = $('#swap-matches-dialog');
let notificationOffset = 0;
let notificationUnreadOnly = false;
let notificationCategory = 'ALL';
let notificationLoading = false;
let notificationRefreshTimer = null;
let selectedListingForExchange = null;
let currentUser = null;
let authMode = 'login';

async function api(path, options = {}) {
  const response = await fetch(`${API_BASE}${path}`, {
    credentials: 'same-origin',
    ...options,
    headers: { ...(options.body ? { 'Content-Type': 'application/json' } : {}), ...(options.headers || {}) }
  });
  if (response.status === 204) return null;
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.error || `HTTP_${response.status}`);
  return data;
}

function make(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

function renderListings(items) {
  listingGrid.replaceChildren();
  if (!items.length) {
    listingGrid.append(make('div', 'empty-state', 'Aucune annonce ne correspond à ces critères pour le moment. Revenez bientôt ou publiez la première proposition.'));
    return;
  }
  for (const item of items) {
    const card = make('article', 'listing-card');
    const modeLabel = ({ DONATION: 'DON GRATUIT', LOAN_FOR_SERVICE: 'PRÊT CONTRE SERVICE', LOAN_FREE: 'PRÊT GRATUIT', EXCHANGE: 'ÉCHANGE' })[item.listingMode || 'EXCHANGE'];
    card.append(make('span', 'listing-type', `${modeLabel} · ${item.listingType === 'SERVICE' ? 'SERVICE' : 'BIEN'}`));
    card.append(make('h3', '', item.title || 'Annonce TROC'));
    card.append(make('p', '', item.description || 'Découvrez cette proposition de la communauté.'));
    const meta = make('div', 'listing-meta');
    meta.append(make('span', '', `${item.category || 'Autre'} · ${item.city || 'Maroc'}`));
    meta.append(make('span', '', item.estimatedValue == null ? 'Échange libre' : `Indicatif · ${item.estimatedValue} MAD`));
    card.append(meta);
    const action = make('button', 'listing-open', 'Voir l’annonce');
    action.type = 'button';
    action.addEventListener('click', () => openListing(item.id));
    card.append(action);
    listingGrid.append(card);
  }
}

async function loadListings(filters = {}) {
  listingStatus.textContent = 'Chargement des annonces…';
  const params = new URLSearchParams({ limit: '30' });
  for (const [key, value] of Object.entries(filters)) if (value) params.set(key, value);
  try {
    const data = await api(`/api/v1/listings?${params.toString()}`);
    renderListings(Array.isArray(data.listings) ? data.listings : []);
    listingStatus.textContent = `${data.listings?.length || 0} annonce(s) affichée(s).`;
  } catch {
    renderListings([]);
    listingStatus.textContent = 'Les annonces ne sont pas accessibles pour le moment. Vérifiez que le serveur TROC est connecté.';
  }
}


async function openListing(listingId) {
  const content = $('#detail-content');
  content.replaceChildren(make('p', 'notice', 'Chargement de l’annonce…'));
  detailDialog.showModal();
  try {
    const data = await api(`/api/v1/listings/${encodeURIComponent(listingId)}`);
    const listing = data.listing;
    content.replaceChildren();
    const modeLabel = ({ DONATION: 'DON GRATUIT — SANS CONTREPARTIE', LOAN_FOR_SERVICE: 'PRÊT TEMPORAIRE CONTRE SERVICE', LOAN_FREE: 'PRÊT GRATUIT — RETOUR DU BIEN UNIQUEMENT', EXCHANGE: 'ÉCHANGE' })[listing.listingMode || 'EXCHANGE'];
    content.append(make('p', 'eyebrow', `${modeLabel} · ${listing.listingType === 'SERVICE' ? 'SERVICE' : 'BIEN'}`));
    content.append(make('h2', '', listing.title));
    content.append(make('p', 'detail-description', listing.description));
    if (listing.listingMode === 'LOAN_FOR_SERVICE' && listing.loanServiceDescription) content.append(make('p', 'detail-meta', `Service attendu en contrepartie : ${listing.loanServiceDescription}`));
    if (listing.listingMode === 'DONATION') content.append(make('p', 'fine-print', 'Don gratuit : aucune contrepartie ne peut être demandée au bénéficiaire.'));
    if (listing.listingMode === 'LOAN_FREE') content.append(make('p', 'fine-print', 'Prêt gratuit : aucun service, paiement ou échange n’est demandé. Seul le retour du même bien est attendu.'));
    const meta = make('p', 'detail-meta', `${listing.category || 'Autre'} · ${listing.city || 'Maroc'} · ${listing.estimatedValue == null ? 'Échange libre' : `Valeur indicative : ${listing.estimatedValue} ${listing.currency || 'MAD'}`}`);
    content.append(meta);
    if (data.ownerProfile) {
      const owner = make('section', 'owner-summary');
      owner.append(make('h3', '', 'Proposé par'));
      owner.append(make('strong', '', data.ownerProfile.displayName));
      if (data.ownerProfile.city) owner.append(make('p', '', data.ownerProfile.city));
      const profileButton = make('button', 'button button-dark', 'Voir le profil public');
      profileButton.type = 'button';
      profileButton.addEventListener('click', () => openPublicProfile(data.ownerProfile.userId));
      owner.append(profileButton);
      content.append(owner);
      if ((listing.listingMode || 'EXCHANGE') === 'EXCHANGE' && currentUser?.id && currentUser.id !== listing.ownerUserId) {
        const propose = make('button', 'button button-dark', 'Proposer un échange');
        propose.type = 'button';
        propose.addEventListener('click', () => openExchangeProposal(listing));
        content.append(propose);
      }
      if (listing.listingMode === 'DONATION' && currentUser?.id && currentUser.id !== listing.ownerUserId && listing.status === 'PUBLISHED') {
        const request = make('button', 'button button-dark', 'Demander ce don gratuit'); request.type = 'button';
        request.addEventListener('click', async () => { request.disabled = true; try { await api(`/api/v1/listings/${encodeURIComponent(listing.id)}/donation-requests`, { method: 'POST', body: JSON.stringify({}) }); request.textContent = 'Demande envoyée'; } catch { request.disabled = false; request.textContent = 'Demander ce don gratuit'; content.append(make('p', 'form-status', 'Demande impossible : cette annonce n’est peut-être plus disponible.')); } });
        content.append(request);
      }
      if (listing.listingMode === 'LOAN_FOR_SERVICE' && currentUser?.id && currentUser.id !== listing.ownerUserId && listing.status === 'PUBLISHED') {
        const request = make('button', 'button button-dark', 'Demander ce prêt contre service');
        request.type = 'button';
        request.addEventListener('click', () => showLoanRequestForm(listing, content));
        content.append(request);
      }
      if (listing.listingMode === 'LOAN_FREE' && currentUser?.id && currentUser.id !== listing.ownerUserId && listing.status === 'PUBLISHED') {
        const request = make('button', 'button button-dark', 'Demander ce prêt gratuit');
        request.type = 'button';
        request.addEventListener('click', () => showFreeLoanRequestForm(listing, content));
        content.append(request);
      }
    } else {
      content.append(make('p', 'fine-print', 'Le propriétaire n’a pas de profil public consultable.'));
    }
    content.append(make('p', 'fine-print', 'Les valeurs affichées sont indicatives. Les modalités d’échange restent à convenir entre les membres.'));
  } catch (error) {
    content.replaceChildren(make('p', 'form-status', error.message === 'LISTING_NOT_FOUND' ? 'Cette annonce n’est plus disponible.' : 'Impossible de charger cette annonce pour le moment.'));
  }
}

async function openPublicProfile(userId) {
  const content = $('#public-profile-content');
  content.replaceChildren(make('p', 'notice', 'Chargement du profil…'));
  publicProfileDialog.showModal();
  try {
    const [profileData, listingsData] = await Promise.all([
      api(`/api/v1/profiles/${encodeURIComponent(userId)}`),
      api(`/api/v1/profiles/${encodeURIComponent(userId)}/listings?limit=20`)
    ]);
    const profile = profileData.profile;
    content.replaceChildren();
    content.append(make('p', 'eyebrow', 'PROFIL PUBLIC'));
    content.append(make('h2', '', profile.displayName));
    if (profile.city) content.append(make('p', 'detail-meta', profile.city));
    if (profile.bio) content.append(make('p', 'detail-description', profile.bio));
    content.append(make('h3', 'profile-listings-title', 'Annonces publiées'));
    const items = Array.isArray(listingsData.listings) ? listingsData.listings : [];
    if (!items.length) content.append(make('p', 'fine-print', 'Aucune annonce publiée pour le moment.'));
    for (const item of items) {
      const row = make('article', 'profile-listing-row');
      row.append(make('strong', '', item.title));
      row.append(make('span', '', `${item.category} · ${item.city}`));
      const button = make('button', 'listing-open', 'Voir l’annonce');
      button.type = 'button';
      button.addEventListener('click', () => openListing(item.id));
      row.append(button);
      content.append(row);
    }
  } catch (error) {
    content.replaceChildren(make('p', 'form-status', error.message === 'PROFILE_NOT_FOUND' ? 'Ce profil est privé ou n’est plus disponible.' : 'Impossible de charger ce profil pour le moment.'));
  }
}

async function openExchangeProposal(targetListing) {
  if (!currentUser?.id) { setAuthMode('login'); authDialog.showModal(); return; }
  selectedListingForExchange = targetListing;
  const select = $('#exchange-form').elements.ownListingId;
  select.replaceChildren(new Option('Chargement…', ''));
  $('#exchange-status').textContent = '';
  exchangeDialog.showModal();
  try {
    const data = await api('/api/v1/my/listings?limit=50');
    const ownListings = (data.listings || []).filter(item => item.id !== targetListing.id);
    select.replaceChildren(new Option('Choisissez une de vos annonces', ''));
    for (const item of ownListings) select.add(new Option(`${item.title} · ${item.city}`, item.id));
    if (!ownListings.length) {
      select.replaceChildren(new Option('Aucune annonce publiée disponible', ''));
      $('#exchange-status').textContent = 'Publiez d’abord une annonce pour pouvoir proposer un échange.';
    }
  } catch (error) {
    select.replaceChildren(new Option('Connexion requise', ''));
    $('#exchange-status').textContent = error.message === 'AUTHENTICATION_REQUIRED' ? 'Votre session a expiré. Reconnectez-vous.' : 'Impossible de charger vos annonces.';
  }
}

$('#exchange-form').addEventListener('submit', async (event) => {
  event.preventDefault();
  if (!selectedListingForExchange || !currentUser?.id) return;
  const form = new FormData(event.currentTarget);
  const ownListingId = String(form.get('ownListingId') || '');
  if (!ownListingId) { $('#exchange-status').textContent = 'Choisissez une annonce à proposer.'; return; }
  const body = {
    participantIds: [currentUser.id, selectedListingForExchange.ownerUserId],
    listings: [
      { listingId: selectedListingForExchange.id, offeredByUserId: selectedListingForExchange.ownerUserId },
      { listingId: ownListingId, offeredByUserId: currentUser.id }
    ],
    terms: String(form.get('terms') || '').trim() || null
  };
  const status = $('#exchange-status');
  status.textContent = 'Envoi de la proposition…';
  try {
    const result = await api('/api/v1/exchanges', { method: 'POST', body: JSON.stringify(body) });
    status.textContent = `Proposition créée (${result.exchange.id}). L’autre membre devra donner son consentement.`;
    event.currentTarget.reset();
  } catch (error) {
    const messages = {
      AUTHENTICATION_REQUIRED: 'Votre session a expiré. Reconnectez-vous.',
      LISTING_ALREADY_CLAIMED: 'Une des annonces est déjà engagée dans un autre échange.',
      LISTING_NOT_AVAILABLE_OR_NOT_OWNED: 'Une annonce n’est plus disponible ou ne vous appartient pas.',
      PARTICIPANTS_BLOCKED: 'Cette proposition ne peut pas être créée entre ces comptes.',
      EVERY_PARTICIPANT_MUST_OFFER_LISTING: 'Chaque membre doit proposer au moins une annonce.'
    };
    status.textContent = messages[error.message] || 'La proposition n’a pas pu être créée. Vérifiez vos annonces et réessayez.';
  }
});

const exchangeStateLabels = { PROPOSED: 'Proposition envoyée', NEGOTIATING: 'En négociation', ACCEPTED: 'Accepté par tous', IN_PROGRESS: 'Échange en cours', COMPLETED: 'Terminé', CANCELLED: 'Annulé', REJECTED: 'Refusé', DISPUTED: 'En litige' };
async function loadMyExchanges() {
  const content = $('#exchanges-content');
  content.replaceChildren(make('p', 'notice', 'Chargement de vos échanges…'));
  try {
    const data = await api('/api/v1/my/exchanges');
    content.replaceChildren();
    if (!data.exchanges?.length) { content.append(make('p', 'empty-state', 'Vous n’avez pas encore de proposition d’échange.')); return; }
    for (const exchange of data.exchanges) {
      const card = make('article', 'exchange-card');
      card.dataset.exchangeId = String(exchange.id);
      const heading = make('h3', '', `Échange ${String(exchange.id).slice(0, 12)}`);
      const state = make('p', 'notice', exchangeStateLabels[exchange.state] || exchange.state);
      const terms = make('p', '', exchange.terms || 'Aucun message ajouté.');
      const consentCount = Object.values(exchange.consents || {}).filter(Boolean).length;
      const participants = make('p', 'fine-print', `${exchange.participantIds?.length || 0} participant(s) · ${consentCount}/${exchange.participantIds?.length || 0} consentement(s) · version ${exchange.termsVersion || 1}`);
      card.append(heading, state, terms, participants);
      const consentList = make('ul', 'exchange-consents');
      for (const participantId of exchange.participantIds || []) {
        const item = make('li', '', `${participantId === currentUser.id ? 'Vous' : `Participant ${String(participantId).slice(0, 8)}`} : ${exchange.consents?.[participantId] === true ? 'a accepté cette version' : 'en attente de son accord'}`);
        consentList.append(item);
      }
      card.append(consentList);
      const assignments = Array.isArray(exchange.listingAssignments) ? exchange.listingAssignments : [];
      if (assignments.length) {
        const routing = make('section', 'exchange-routing');
        routing.append(make('h4', '', 'Qui remet quoi à qui ?'));
        const transfers = Array.isArray(exchange.transfers) ? exchange.transfers : [];
        for (const assignment of assignments) {
          const transfer = transfers.find(item => item.listingId === assignment.listingId) || {};
          const ownerId = assignment.offeredByUserId;
          const recipientId = assignment.recipientUserId;
          const owner = ownerId === currentUser.id ? 'Vous' : `Participant ${String(ownerId || '').slice(0, 8)}`;
          const recipient = recipientId === currentUser.id ? 'vous' : `participant ${String(recipientId || '').slice(0, 8)}`;
          const title = String(assignment.title || 'Annonce sans titre');
          const line = make('div', 'exchange-transfer-item');
          line.append(make('p', 'fine-print', `${owner} remet « ${title} » ${recipientId ? `à ${recipient}` : 'destinataire non renseigné — vérification nécessaire'}.`));
          const statusText = { PENDING: 'Remise non déclarée', HANDED_OVER: 'Remise déclarée — réception à confirmer', RECEIVED: 'Réception confirmée', DISPUTED: 'Remise contestée' }[transfer.status] || 'Statut de remise indisponible';
          line.append(make('p', 'fine-print', statusText));
          if (exchange.state === 'IN_PROGRESS' && transfer.status === 'PENDING' && ownerId === currentUser.id) {
            const hand = make('button', 'button button-quiet', 'Déclarer la remise'); hand.type = 'button';
            hand.addEventListener('click', () => runTransferAction(exchange.id, assignment.listingId, 'hand-over'));
            line.append(hand);
          }
          if (exchange.state === 'IN_PROGRESS' && transfer.status === 'HANDED_OVER' && recipientId === currentUser.id) {
            const receive = make('button', 'button button-dark', 'Confirmer la réception'); receive.type = 'button';
            receive.addEventListener('click', () => runTransferAction(exchange.id, assignment.listingId, 'receipt', { received: true }));
            const dispute = make('button', 'button button-quiet', 'Contester'); dispute.type = 'button';
            dispute.addEventListener('click', () => { const reason = window.prompt('Expliquez brièvement pourquoi vous contestez cette remise :'); if (reason && reason.trim()) runTransferAction(exchange.id, assignment.listingId, 'receipt', { received: false, reason: reason.trim() }); });
            line.append(receive, dispute);
          }
          routing.append(line);
        }
        card.append(routing);
      }
      const messaging = make('section', 'exchange-messaging');
      const messageToggle = make('button', 'button button-quiet', 'Ouvrir la messagerie'); messageToggle.type = 'button';
      messageToggle.addEventListener('click', () => loadExchangeMessages(exchange, messaging, messageToggle));
      messaging.append(messageToggle);
      card.append(messaging);
      const actions = make('div', 'form-row');
      const historyButton = make('button', 'button button-quiet', 'Voir l’historique'); historyButton.type = 'button';
      historyButton.addEventListener('click', () => loadExchangeHistory(exchange.id, card)); actions.append(historyButton);
      const meConsented = exchange.consents?.[currentUser.id] === true;
      if (['PROPOSED', 'NEGOTIATING'].includes(exchange.state) && !meConsented) {
        const accept = make('button', 'button button-dark', 'J’accepte cette proposition'); accept.type = 'button';
        accept.addEventListener('click', () => runExchangeAction(exchange.id, 'consent', { consent: true })); actions.append(accept);
      }
      if (['PROPOSED', 'NEGOTIATING', 'ACCEPTED'].includes(exchange.state)) {
        const revise = make('button', 'button button-quiet', 'Modifier les conditions'); revise.type = 'button';
        revise.addEventListener('click', () => showRevisionEditor(exchange, card)); actions.append(revise);
      }
      if (['PROPOSED', 'NEGOTIATING', 'ACCEPTED', 'IN_PROGRESS', 'DISPUTED'].includes(exchange.state)) {
        const cancel = make('button', 'button button-quiet', 'Annuler'); cancel.type = 'button';
        cancel.addEventListener('click', () => runExchangeAction(exchange.id, 'cancel')); actions.append(cancel);
      }
      if (exchange.state === 'ACCEPTED') {
        const start = make('button', 'button button-dark', 'Démarrer l’échange'); start.type = 'button'; start.addEventListener('click', () => runExchangeAction(exchange.id, 'start')); actions.append(start);
      }
      if (exchange.state === 'IN_PROGRESS') {
        const done = make('button', 'button button-dark', 'Confirmer ma réalisation'); done.type = 'button'; done.addEventListener('click', () => runExchangeAction(exchange.id, 'confirm-completion')); actions.append(done);
      }
      if (actions.childNodes.length) card.append(actions);
      content.append(card);
    }
  } catch (error) { content.replaceChildren(make('p', 'form-status', error.message === 'AUTHENTICATION_REQUIRED' ? 'Reconnectez-vous pour consulter vos échanges.' : 'Impossible de charger vos échanges.')); }
}
async function loadExchangeMessages(exchange, panel, toggle) {
  if (panel.querySelector('.exchange-message-thread')) {
    const existingThread = panel.querySelector('.exchange-message-thread');
    existingThread?._eventSource?.close();
    existingThread?._abortRefresh?.abort();
    existingThread?.remove();
    toggle.textContent = 'Ouvrir la messagerie';
    return;
  }
  toggle.disabled = true;
  toggle.textContent = 'Chargement…';
  const thread = make('div', 'exchange-message-thread');
  panel.append(thread);
  const heading = make('h4', '', 'Conversation privée de cet échange');
  const messageList = make('div', 'exchange-message-list');
  thread.append(heading, messageList);
  let refreshInFlight = false;
  let refreshQueued = false;
  let disposed = false;

  const refreshMessages = async () => {
    if (disposed || !thread.isConnected) return;
    if (refreshInFlight) { refreshQueued = true; return; }
    refreshInFlight = true;
    try {
      const data = await api(`/api/v1/exchanges/${encodeURIComponent(exchange.id)}/messages?limit=50`);
      if (disposed || !thread.isConnected) return;
      const messages = data.messages || [];
      messageList.replaceChildren();
      if (!messages.length) messageList.append(make('p', 'fine-print', 'Aucun message pour le moment.'));
      for (const item of messages) {
        const entry = make('article', 'exchange-message');
        const sender = item.senderUserId === currentUser.id ? 'Vous' : `Participant ${String(item.senderUserId).slice(0, 8)}`;
        entry.append(make('p', 'fine-print', `${sender} · ${item.createdAt ? new Date(item.createdAt).toLocaleString() : ''}`));
        entry.append(make('p', 'exchange-message-body', item.body));
        messageList.append(entry);
      }
      const unreadIncoming = messages.filter(item => item.senderUserId !== currentUser.id).map(item => String(item.id));
      if (unreadIncoming.length) {
        await api(`/api/v1/exchanges/${encodeURIComponent(exchange.id)}/messages/read`, { method: 'POST', body: JSON.stringify({ messageIds: unreadIncoming }) });
      }
    } catch {
      if (thread.isConnected) {
        const notice = make('p', 'form-status', 'Actualisation momentanément indisponible. La conversation sera resynchronisée à la reconnexion.');
        messageList.append(notice);
      }
    } finally {
      refreshInFlight = false;
      if (refreshQueued && !disposed) {
        refreshQueued = false;
        void refreshMessages();
      }
    }
  };

  // EventSource reconnects automatically after a transient network failure.
  // Refresh on every open to recover messages missed while disconnected, and on
  // every event to reconcile from the durable message list (not event payloads).
  const eventSource = typeof EventSource === 'function'
    ? new EventSource(`/api/v1/exchanges/${encodeURIComponent(exchange.id)}/messages/events`)
    : null;
  if (eventSource) {
    eventSource.addEventListener('open', () => { void refreshMessages(); });
    eventSource.addEventListener('message', () => { void refreshMessages(); });
    eventSource.addEventListener('error', () => {
      if (thread.isConnected) toggle.title = 'Connexion temps réel interrompue : reconnexion automatique en cours.';
    });
  }
  thread._eventSource = eventSource;
  thread._abortRefresh = { abort() { disposed = true; } };

  try {
    await refreshMessages();
    if (['PROPOSED', 'NEGOTIATING', 'ACCEPTED', 'IN_PROGRESS', 'DISPUTED'].includes(exchange.state)) {
      const form = make('form', 'exchange-message-form');
      const input = make('textarea', ''); input.maxLength = 4000; input.rows = 3; input.required = true; input.placeholder = 'Écrivez un message aux participants…';
      const send = make('button', 'button button-dark', 'Envoyer'); send.type = 'submit';
      const status = make('p', 'form-status'); status.setAttribute('role', 'status');
      form.append(input, send, status);
      form.addEventListener('submit', async event => {
        event.preventDefault(); send.disabled = true; status.textContent = 'Envoi…';
        try {
          await api(`/api/v1/exchanges/${encodeURIComponent(exchange.id)}/messages`, { method: 'POST', body: JSON.stringify({ body: input.value }) });
          input.value = '';
          status.textContent = 'Message envoyé.';
          await refreshMessages();
        } catch (error) {
          const labels = { PARTICIPANTS_BLOCKED: 'La messagerie est bloquée entre certains participants.', MESSAGING_CLOSED: 'Cette conversation est désormais en lecture seule.', INVALID_MESSAGE: 'Le message doit contenir entre 1 et 4 000 caractères.' };
          status.textContent = labels[error.message] || 'Message non envoyé. Réessayez.';
        } finally { send.disabled = false; }
      });
      thread.append(form);
    } else {
      thread.append(make('p', 'fine-print', 'Échange clôturé : conversation consultable en lecture seule.'));
    }
    toggle.textContent = 'Fermer la messagerie';
  } catch (error) {
    eventSource?.close();
    thread._abortRefresh.abort();
    thread.replaceChildren(make('p', 'form-status', error.message === 'NOT_A_PARTICIPANT' ? 'Vous ne participez pas à cet échange.' : 'Messagerie indisponible.'));
    toggle.textContent = 'Réessayer';
  } finally { toggle.disabled = false; }
}

async function loadExchangeHistory(id, card) {
  const existing = card.querySelector('.exchange-history');
  if (existing) { existing.remove(); return; }
  const panel = make('section', 'exchange-history');
  panel.append(make('h4', '', 'Historique des conditions'));
  panel.append(make('p', 'fine-print', 'Chargement…'));
  card.append(panel);
  try {
    const data = await api(`/api/v1/exchanges/${encodeURIComponent(id)}/terms-history`);
    panel.replaceChildren(make('h4', '', 'Historique des conditions'));
    for (const version of data.versions || []) {
      const entry = make('article', 'exchange-history-version');
      entry.append(make('strong', '', `Version ${version.version}`));
      entry.append(make('p', '', version.terms || 'Aucune condition textuelle.'));
      entry.append(make('p', 'fine-print', `Proposée par ${version.proposerUserId === currentUser.id ? 'vous' : `un participant (${String(version.proposerUserId).slice(0, 8)})`} · ${version.createdAt ? new Date(version.createdAt).toLocaleString() : 'date non précisée'}`));
      panel.append(entry);
    }
    if (!data.versions?.length) panel.append(make('p', 'fine-print', 'Aucune version archivée.'));
  } catch { panel.replaceChildren(make('p', 'form-status', 'Historique inaccessible pour cet échange.')); }
}
async function showRevisionEditor(exchange, card) {
  card.querySelector('.exchange-revision')?.remove();
  const form = make('form', 'exchange-revision stack-form');
  const termsLabel = make('label', '', 'Nouvelles conditions proposées');
  const textarea = make('textarea', ''); textarea.maxLength = 3000; textarea.rows = 4; textarea.value = exchange.terms || ''; termsLabel.append(textarea);

  const ownAssignments = (exchange.listingAssignments || []).filter(item => item.offeredByUserId === currentUser.id);
  const listingLabel = make('label', '', 'Votre annonce dans cet échange');
  const listingSelect = make('select', '');
  listingSelect.append(new Option('Chargement de vos annonces…', ''));
  listingLabel.append(listingSelect);

  const note = make('p', 'fine-print', 'Vous pouvez remplacer votre annonce. Les annonces des autres participants sont conservées. Toute modification crée une nouvelle version et annule les consentements précédents : chacun devra accepter à nouveau.');
  const submit = make('button', 'button button-dark', 'Envoyer la nouvelle version'); submit.type = 'submit'; submit.disabled = true;
  const status = make('p', 'form-status'); status.setAttribute('role', 'status');
  form.append(termsLabel, listingLabel, note, submit, status);
  card.append(form);

  try {
    const data = await api('/api/v1/my/listings?limit=50');
    const available = data.listings || [];
    listingSelect.replaceChildren(new Option('Conserver mon annonce actuelle', '__KEEP__'));
    for (const item of available) listingSelect.add(new Option(`${item.title} · ${item.city}`, item.id));
    const current = ownAssignments[0]?.listingId;
    listingSelect.value = current || '__KEEP__';
    submit.disabled = false;
    if (!available.length) status.textContent = 'Aucune autre annonce publiée disponible. Vous pouvez conserver votre annonce actuelle et modifier les conditions.';
  } catch {
    listingSelect.replaceChildren(new Option('Impossible de charger vos annonces', ''));
    status.textContent = 'Vos annonces n’ont pas pu être chargées. Vous pouvez réessayer en fermant puis en rouvrant la négociation.';
    submit.disabled = false;
  }

  form.addEventListener('submit', async (event) => {
    event.preventDefault(); submit.disabled = true; status.textContent = 'Enregistrement…';
    try {
      const revision = { terms: textarea.value.trim() || null };
      if (listingSelect.value && listingSelect.value !== '__KEEP__') {
        revision.listings = (exchange.listingAssignments || []).filter(item => item.offeredByUserId !== currentUser.id);
        revision.listings.push({ listingId: listingSelect.value, offeredByUserId: currentUser.id });
      }
      await api(`/api/v1/exchanges/${encodeURIComponent(exchange.id)}/revision`, { method: 'PUT', body: JSON.stringify(revision) });
      status.textContent = 'Nouvelle version envoyée. Les accords précédents ont été réinitialisés.';
      await loadMyExchanges();
    } catch (error) {
      const messages = {
        REVISION_NOT_ALLOWED: 'La négociation ne peut plus être modifiée à ce stade.',
        LISTING_ALREADY_CLAIMED: 'Cette annonce est déjà engagée dans un autre échange.',
        LISTING_NOT_AVAILABLE_OR_NOT_OWNED: 'Cette annonce n’est plus disponible ou ne vous appartient pas.',
        INVALID_LISTING_ASSIGNMENT: 'La composition des annonces ne respecte pas les règles de cet échange.',
        PARTICIPANTS_BLOCKED: 'La négociation est bloquée entre certains participants.'
      };
      status.textContent = messages[error.message] || 'Modification impossible. Vérifiez que l’échange est toujours ouvert.';
      submit.disabled = false;
    }
  });
}

async function runTransferAction(exchangeId, listingId, action, body = {}) {
  try {
    await api(`/api/v1/exchanges/${encodeURIComponent(exchangeId)}/transfers/${encodeURIComponent(listingId)}/${action}`, { method: 'POST', body: JSON.stringify(body) });
    await loadMyExchanges();
  } catch (error) {
    const content = $('#exchanges-content');
    content.prepend(make('p', 'form-status', error.message === 'NOT_TRANSFER_OWNER' ? 'Seul le propriétaire peut déclarer la remise.' : error.message === 'NOT_TRANSFER_RECIPIENT' ? 'Seul le destinataire peut confirmer ou contester la réception.' : 'Action impossible : vérifiez le statut de la remise et actualisez la page.'));
  }
}

async function runExchangeAction(id, action, body = {}) {
  try {
    await api(`/api/v1/exchanges/${encodeURIComponent(id)}/${action}`, { method: 'POST', body: JSON.stringify(body) });
    await loadMyExchanges();
  } catch (error) {
    const content = $('#exchanges-content');
    content.prepend(make('p', 'form-status', 'Action non effectuée. La proposition a peut-être changé ou nécessite une autre étape.'));
  }
}
$('#open-exchanges').addEventListener('click', async () => { exchangesDialog.showModal(); await loadMyExchanges(); });

function showLoanRequestForm(listing, content) {
  const form = make('form', 'loan-request-form');
  form.append(make('h3', '', 'Durée et engagements'));
  form.append(make('p', 'fine-print', `Service convenu : ${listing.loanServiceDescription || ''}`));
  const loanDate = make('input'); loanDate.type = 'datetime-local'; loanDate.required = true; loanDate.setAttribute('aria-label', 'Date prévue de restitution');
  const serviceDate = make('input'); serviceDate.type = 'datetime-local'; serviceDate.required = true; serviceDate.setAttribute('aria-label', 'Date prévue de réalisation du service');
  const loanLabel = make('label', '', 'Restitution prévue'); loanLabel.append(loanDate);
  const serviceLabel = make('label', '', 'Service réalisé au plus tard le'); serviceLabel.append(serviceDate);
  const submit = make('button', 'button button-dark', 'Envoyer ma demande'); submit.type = 'submit';
  const status = make('p', 'form-status', ''); status.setAttribute('role', 'status');
  form.append(loanLabel, serviceLabel, submit, status);
  form.addEventListener('submit', async event => {
    event.preventDefault(); submit.disabled = true; status.textContent = 'Envoi de la demande…';
    try {
      await api(`/api/v1/listings/${encodeURIComponent(listing.id)}/loan-requests`, { method: 'POST', body: JSON.stringify({ serviceDescription: listing.loanServiceDescription, loanDueAt: new Date(loanDate.value).toISOString(), serviceDueAt: new Date(serviceDate.value).toISOString() }) });
      status.textContent = 'Demande envoyée. Le propriétaire doit encore l’accepter.'; submit.hidden = true;
    } catch (error) { status.textContent = error.message === 'LOAN_LISTING_UNAVAILABLE' ? 'Cette annonce n’est plus disponible.' : 'Demande impossible. Vérifiez les dates et réessayez.'; submit.disabled = false; }
  });
  content.append(form);
}

function showFreeLoanRequestForm(listing, content) {
  const form = make('form', 'stack-form');
  const label = make('label', '', 'Date prévue de restitution');
  const date = make('input'); date.type = 'date'; date.required = true;
  const today = new Date(); date.min = new Date(Date.now() + 86400000).toISOString().slice(0,10);
  label.append(date);
  const note = make('p', 'fine-print', 'Vous vous engagez à restituer le même bien. Aucun service ni autre contrepartie ne peut être demandé.');
  const submit = make('button', 'button button-dark', 'Envoyer ma demande'); submit.type = 'submit';
  const status = make('p', 'form-status'); status.setAttribute('role','status');
  form.append(label, note, submit, status);
  form.addEventListener('submit', async event => {
    event.preventDefault(); submit.disabled = true; status.textContent = 'Envoi…';
    try {
      const loanDueAt = new Date(`${date.value}T12:00:00`).toISOString();
      await api(`/api/v1/listings/${encodeURIComponent(listing.id)}/free-loan-requests`, { method:'POST', body:JSON.stringify({ loanDueAt }) });
      status.textContent = 'Demande envoyée. Le propriétaire doit encore l’accepter.';
      submit.hidden = true;
    } catch { submit.disabled = false; status.textContent = 'Demande impossible : vérifiez la disponibilité de l’annonce et la date.'; }
  });
  content.append(form);
}

async function loadMyFreeLoans() {
  const content = $('#free-loans-content'); content.replaceChildren(make('p','notice','Chargement…'));
  try {
    const data = await api('/api/v1/my/free-loans'); content.replaceChildren();
    if (!data.loans?.length) { content.append(make('p','fine-print','Aucun prêt gratuit en cours ou passé.')); return; }
    for (const loan of data.loans) {
      const card = make('article','activity-card');
      const lender = loan.lenderUserId === currentUser?.id;
      card.append(make('h3','',`Prêt gratuit · ${loan.state.replaceAll('_',' ')}`));
      card.append(make('p','fine-print', lender ? 'Vous avez prêté ce bien. Aucun service ne peut être exigé.' : 'Vous avez emprunté ce bien. Seul son retour est attendu.'));
      card.append(make('p','fine-print',`Restitution prévue : ${new Date(loan.loanDueAt).toLocaleDateString()}`));
      const actions = ({ REQUESTED: lender ? [['ACCEPT','Accepter'],['REJECT','Refuser']] : [], ACCEPTED: lender ? [['HAND_OVER_ITEM','Confirmer la remise']] : [], ITEM_HANDED_OVER: lender ? [] : [['REPORT_ITEM_RETURN','Signaler la restitution']], ITEM_RETURNED_PENDING_CONFIRMATION: lender ? [['CONFIRM_ITEM_RETURN','Confirmer la restitution']] : [] })[loan.state] || [];
      for (const [action,label] of actions) {
        const button=make('button','button button-quiet',label); button.type='button';
        button.addEventListener('click',async()=>{button.disabled=true;try{await api(`/api/v1/free-loans/${encodeURIComponent(loan.id)}/actions`,{method:'POST',body:JSON.stringify({action})});await loadMyFreeLoans();}catch{button.disabled=false;card.append(make('p','form-status','Action impossible : le statut a peut-être changé.'));}}); card.append(button);
      }
      if (!['COMPLETED','CANCELLED','DISPUTED'].includes(loan.state)) {
        const dispute=make('button','button button-quiet','Signaler un litige'); dispute.type='button';
        dispute.addEventListener('click',async()=>{const reason=window.prompt('Décrivez le problème (10 caractères minimum) :');if(!reason)return;try{await api(`/api/v1/free-loans/${encodeURIComponent(loan.id)}/actions`,{method:'POST',body:JSON.stringify({action:'DISPUTE',reason})});await loadMyFreeLoans();}catch{card.append(make('p','form-status','Impossible de signaler le litige.'));}}); card.append(dispute);
      }
      content.append(card);
    }
  } catch { content.replaceChildren(make('p','form-status','Impossible de charger vos prêts gratuits.')); }
}
$('#open-free-loans').addEventListener('click',async()=>{freeLoansDialog.showModal();await loadMyFreeLoans();});

async function loadMyLoans() {
  const content = $('#loans-content'); content.replaceChildren(make('p', 'notice', 'Chargement…'));
  try {
    const data = await api('/api/v1/my/loans'); content.replaceChildren();
    if (!data.loans?.length) { content.append(make('p', 'fine-print', 'Aucun prêt contre service pour le moment.')); return; }
    for (const loan of data.loans) {
      const card = make('article', 'activity-card');
      card.append(make('h3', '', `Prêt · ${loan.state.replaceAll('_', ' ')}`));
      card.append(make('p', '', loan.serviceDescription));
      card.append(make('p', 'fine-print', `Restitution prévue : ${new Date(loan.loanDueAt).toLocaleString()} · Service prévu : ${new Date(loan.serviceDueAt).toLocaleString()}`));
      const isLender = loan.lenderUserId === currentUser?.id;
      const actions = {
        REQUESTED: isLender ? [['ACCEPT', 'Accepter'], ['REJECT', 'Refuser']] : [],
        ACCEPTED: isLender ? [['HAND_OVER_ITEM', 'Confirmer la remise']] : [],
        ITEM_HANDED_OVER: isLender ? [] : [['REPORT_ITEM_RETURN', 'Signaler la restitution']],
        ITEM_RETURNED_PENDING_CONFIRMATION: isLender ? [['CONFIRM_ITEM_RETURN', 'Confirmer la restitution']] : [],
        ITEM_RETURNED: isLender ? [] : [['REPORT_SERVICE_DONE', 'Déclarer le service effectué']],
        SERVICE_REPORTED: isLender ? [['CONFIRM_SERVICE_DONE', 'Confirmer le service']] : []
      }[loan.state] || [];
      for (const [action, label] of actions) { const button = make('button', 'button button-quiet', label); button.type = 'button'; button.addEventListener('click', async () => { button.disabled = true; try { await api(`/api/v1/loans/${encodeURIComponent(loan.id)}/actions`, { method: 'POST', body: JSON.stringify({ action }) }); await loadMyLoans(); } catch { button.disabled = false; card.append(make('p', 'form-status', 'Action impossible : le prêt a peut-être changé de statut.')); } }); card.append(button); }
      if (loan.state !== 'COMPLETED' && loan.state !== 'CANCELLED' && loan.state !== 'DISPUTED') { const dispute = make('button', 'button button-quiet', 'Signaler un litige'); dispute.type = 'button'; dispute.addEventListener('click', async () => { const reason = window.prompt('Décrivez le problème (10 caractères minimum) :'); if (!reason) return; try { await api(`/api/v1/loans/${encodeURIComponent(loan.id)}/actions`, { method: 'POST', body: JSON.stringify({ action: 'DISPUTE', reason }) }); await loadMyLoans(); } catch { card.append(make('p', 'form-status', 'Impossible de signaler le litige.')); } }); card.append(dispute); }
      content.append(card);
    }
  } catch { content.replaceChildren(make('p', 'form-status', 'Impossible de charger vos prêts.')); }
}
$('#open-loans').addEventListener('click', async () => { loansDialog.showModal(); await loadMyLoans(); });
async function loadMyDonations() {
 const content=$('#donations-content'); content.replaceChildren(make('p','notice','Chargement…'));
 try { const data=await api('/api/v1/my/donations'); content.replaceChildren(); if(!data.donations?.length){content.append(make('p','fine-print','Aucun don en cours.'));return;}
  for(const donation of data.donations){const card=make('article','activity-card');card.append(make('h3','',`Don · ${donation.state.replaceAll('_',' ')}`));const owner=donation.ownerUserId===currentUser?.id;card.append(make('p','fine-print',owner?'Vous êtes le donneur.':'Vous êtes le bénéficiaire. Aucune contrepartie n’est due.'));
   const actions=({REQUESTED:owner?[['ACCEPT','Accepter le don'],['REJECT','Refuser']]:[['CANCEL','Retirer ma demande']],ACCEPTED:owner?[['HAND_OVER','Confirmer la remise']]:[],HANDED_OVER:owner?[]:[['CONFIRM_RECEIPT','Confirmer la réception']]})[donation.state]||[];
   for(const [action,label] of actions){const b=make('button','button button-quiet',label);b.type='button';b.addEventListener('click',async()=>{b.disabled=true;try{await api(`/api/v1/donations/${encodeURIComponent(donation.id)}/actions`,{method:'POST',body:JSON.stringify({action})});await loadMyDonations()}catch{b.disabled=false;card.append(make('p','form-status','Action impossible : le statut a peut-être changé.'))}});card.append(b)}
   if(!['COMPLETED','REJECTED','CANCELLED','DISPUTED'].includes(donation.state)){const d=make('button','button button-quiet','Signaler un litige');d.type='button';d.addEventListener('click',async()=>{const reason=window.prompt('Décrivez le problème (10 caractères minimum) :');if(!reason)return;try{await api(`/api/v1/donations/${encodeURIComponent(donation.id)}/actions`,{method:'POST',body:JSON.stringify({action:'DISPUTE',reason})});await loadMyDonations()}catch{card.append(make('p','form-status','Impossible de signaler le litige.'))}});card.append(d)}content.append(card);
  }
 } catch {content.replaceChildren(make('p','form-status','Impossible de charger vos dons.'))}
}
$('#open-donations').addEventListener('click',async()=>{donationsDialog.showModal();await loadMyDonations()});




function updateNotificationBadge(count) {
  const badge = $('#notification-count');
  const value = Number(count) || 0;
  badge.textContent = value > 99 ? '99+' : String(value);
  badge.hidden = value < 1;
  $('#open-notifications').setAttribute('aria-label', value ? `Notifications, ${value} non lue(s)` : 'Notifications');
}

function notificationText(item) {
  const payload = item.payload && typeof item.payload === 'object' ? item.payload : {};
  const safe = [payload.title, payload.message, payload.summary].find(value => typeof value === 'string' && value.trim());
  return safe ? safe.trim().slice(0, 240) : `Mise à jour : ${String(item.eventType || 'notification').replaceAll('_', ' ').toLowerCase()}`;
}

async function loadNotifications({ append = false } = {}) {
  if (notificationLoading) return;
  notificationLoading = true;
  const status = $('#notifications-status');
  const list = $('#notifications-list');
  if (!append) { notificationOffset = 0; list.replaceChildren(); status.textContent = 'Chargement…'; }
  try {
    const params = new URLSearchParams({ limit: '20', offset: String(notificationOffset), unreadOnly: String(notificationUnreadOnly), category: notificationCategory });
    const data = await api(`/api/v1/notifications?${params}`);
    updateNotificationBadge(data.unreadCount);
    const items = Array.isArray(data.notifications) ? data.notifications : [];
    if (!append && !items.length) list.append(make('p', 'empty-state', 'Vous n’avez pas encore de notification.'));
    for (const item of items) {
      const card = make('article', `notification-item${item.readAt ? ' is-read' : ' is-unread'}`);
      const heading = make('div', 'notification-item-heading');
      heading.append(make('strong', '', String(item.eventType || 'Information').replaceAll('_', ' ').toLowerCase()));
      heading.append(make('time', '', item.createdAt ? new Date(item.createdAt).toLocaleString('fr-FR') : ''));
      card.append(heading, make('p', 'notification-item-message', notificationText(item)));
      const payload = item.payload && typeof item.payload === 'object' ? item.payload : {};
      if (typeof payload.exchangeId === 'string' && payload.exchangeId.length > 0) {
        const open = make('button', 'button button-dark', 'Ouvrir cet échange');
        open.type = 'button';
        open.addEventListener('click', async () => {
          open.disabled = true;
          try {
            if (!item.readAt) await api(`/api/v1/notifications/${encodeURIComponent(item.id)}/read`, { method: 'PATCH' });
            notificationsDialog.close();
  myListingsDialog.close();
            exchangesDialog.showModal();
            await loadMyExchanges();
            const target = [...$('#exchanges-content').querySelectorAll('[data-exchange-id]')]
              .find(node => node.dataset.exchangeId === payload.exchangeId);
            if (target) {
              target.classList.add('exchange-notification-target');
              target.scrollIntoView({ behavior: 'smooth', block: 'center' });
              const messageToggle = [...target.querySelectorAll('button')].find(button => button.textContent === 'Ouvrir la messagerie');
              messageToggle?.click();
            } else {
              $('#exchanges-content').prepend(make('p', 'form-status', 'Cet échange n’apparaît plus dans votre liste.'));
            }
            await loadNotifications();
          } catch {
            open.disabled = false;
            status.textContent = 'Impossible d’ouvrir cet échange. Actualisez la liste et réessayez.';
          }
        });
        card.append(open);
      } else if (!item.readAt) {
        const read = make('button', 'button button-quiet', 'Marquer comme lue');
        read.type = 'button';
        read.addEventListener('click', async () => {
          read.disabled = true;
          try { await api(`/api/v1/notifications/${encodeURIComponent(item.id)}/read`, { method: 'PATCH' }); await loadNotifications(); }
          catch { read.disabled = false; status.textContent = 'Impossible de modifier cette notification.'; }
        });
        card.append(read);
      } else card.append(make('span', 'notification-read-label', 'Lue'));
      list.append(card);
    }
    notificationOffset += items.length;
    $('#notifications-more').hidden = items.length < 20;
    status.textContent = `${data.unreadCount} notification(s) non lue(s).`;
  } catch (error) {
    status.textContent = error.message === 'AUTHENTICATION_REQUIRED' ? 'Votre session a expiré. Reconnectez-vous.' : 'Les notifications ne sont pas accessibles pour le moment.';
  } finally { notificationLoading = false; }
}

function startNotificationRefresh() {
  if (notificationRefreshTimer) return;
  notificationRefreshTimer = window.setInterval(() => {
    if (document.visibilityState !== 'visible' || !notificationsDialog.open || notificationLoading) return;
    // Reload from the durable REST inbox; SSE is not required for correctness.
    void loadNotifications();
  }, 15000);
}
function stopNotificationRefresh() {
  if (!notificationRefreshTimer) return;
  window.clearInterval(notificationRefreshTimer);
  notificationRefreshTimer = null;
}
async function loadAdminDonationDisputes() {
  const status = $('#admin-disputes-status');
  const list = $('#admin-disputes-list');
  status.textContent = 'Chargement des litiges…';
  list.replaceChildren();
  try {
    const data = await api('/api/v1/admin/donation-disputes?limit=100&offset=0');
    const disputes = Array.isArray(data.disputes) ? data.disputes : [];
    status.textContent = disputes.length ? `${disputes.length} litige(s) à examiner.` : 'Aucun litige de don en attente.';
    for (const dispute of disputes) {
      const card = make('article', 'notification-item');
      card.append(make('h3', '', `Don ${String(dispute.id).slice(0, 8)} · ${dispute.previousState || 'état antérieur inconnu'}`));
      card.append(make('p', 'notification-item-message', dispute.reason || 'Aucun motif communiqué.'));
      card.append(make('p', 'fine-print', `Annonce : ${dispute.listingId} · Donateur : ${dispute.ownerUserId} · Bénéficiaire : ${dispute.recipientUserId}`));
      const actions = make('div', 'notification-toolbar');
      for (const [decision, label] of [['RESUME', 'Reprendre le parcours'], ['CANCEL', 'Annuler le don']]) {
        const button = make('button', decision === 'RESUME' ? 'button button-dark' : 'button button-quiet', label);
        button.type = 'button';
        button.addEventListener('click', async () => {
          const reason = window.prompt('Motif de la décision administrative (10 caractères minimum) :');
          if (!reason || reason.trim().length < 10) return;
          if (decision === 'CANCEL' && dispute.previousState === 'HANDED_OVER') {
            status.textContent = 'Annulation impossible : la remise physique a déjà été déclarée.';
            return;
          }
          button.disabled = true;
          try {
            await api(`/api/v1/admin/donation-disputes/${encodeURIComponent(dispute.id)}/resolution`, { method: 'POST', body: JSON.stringify({ decision, reason: reason.trim() }) });
            await loadAdminDonationDisputes();
          } catch (error) {
            button.disabled = false;
            status.textContent = error.message === 'DONATION_ALREADY_HANDED_OVER' ? 'Annulation impossible après remise.' : 'La résolution a échoué : le litige a peut-être déjà été traité.';
          }
        });
        actions.append(button);
      }
      card.append(actions);
      list.append(card);
    }
  } catch (error) {
    status.textContent = error.message === 'ADMIN_REQUIRED' ? 'Accès réservé aux administrateurs.' : 'Impossible de charger les litiges.';
  }
}
$('#open-admin-disputes').addEventListener('click', async () => { adminDisputesDialog.showModal(); await loadAdminDonationDisputes(); });
async function loadAdminFreeLoanDisputes() {
  const status = $('#admin-free-loan-disputes-status');
  const list = $('#admin-free-loan-disputes-list');
  status.textContent = 'Chargement des litiges…'; list.replaceChildren();
  try {
    const data = await api('/api/v1/admin/free-loan-disputes?limit=100&offset=0');
    const disputes = Array.isArray(data.disputes) ? data.disputes : [];
    status.textContent = disputes.length ? `${disputes.length} litige(s) à examiner.` : 'Aucun litige de prêt gratuit en attente.';
    for (const dispute of disputes) {
      const card = make('article', 'notification-item');
      card.append(make('h3', '', `Prêt gratuit ${String(dispute.id).slice(0, 8)} · ${dispute.previousState || 'état antérieur inconnu'}`));
      card.append(make('p', 'notification-item-message', dispute.reason || 'Aucun motif communiqué.'));
      card.append(make('p', 'fine-print', `Annonce : ${dispute.listingId} · Prêteur : ${dispute.lenderUserId} · Emprunteur : ${dispute.borrowerUserId}`));
      if (Array.isArray(dispute.events) && dispute.events.length) {
        const history = make('details', 'fine-print');
        history.append(make('summary', '', `Historique (${dispute.events.length} événements)`));
        for (const event of dispute.events) history.append(make('p', '', `${event.type} · ${event.at ? new Date(event.at).toLocaleString() : 'date inconnue'}${event.reason ? ` · ${event.reason}` : ''}`));
        card.append(history);
      }
      const actions = make('div', 'notification-toolbar');
      for (const [decision, label] of [['RESUME_WORKFLOW', 'Reprendre le parcours'], ['CLOSE_NOT_HANDED_OVER', 'Clôturer sans remise']]) {
        const button = make('button', decision === 'RESUME_WORKFLOW' ? 'button button-dark' : 'button button-quiet', label);
        button.type = 'button';
        button.addEventListener('click', async () => {
          if (decision === 'CLOSE_NOT_HANDED_OVER' && !['REQUESTED', 'ACCEPTED'].includes(dispute.previousState)) {
            status.textContent = 'Clôture impossible : le bien a déjà pu être remis physiquement.'; return;
          }
          const reason = window.prompt('Motif de la décision administrative (5 caractères minimum) :');
          if (!reason || reason.trim().length < 5 || reason.trim().length > 500) return;
          button.disabled = true;
          try {
            await api(`/api/v1/admin/free-loan-disputes/${encodeURIComponent(dispute.id)}/decision`, { method: 'PATCH', body: JSON.stringify({ decision, reason: reason.trim() }) });
            await loadAdminFreeLoanDisputes();
          } catch (error) {
            button.disabled = false;
            status.textContent = error.message === 'ITEM_ALREADY_HANDED_OVER' ? 'Clôture impossible après remise physique.' : 'La décision a échoué : le litige a peut-être déjà été traité.';
          }
        });
        actions.append(button);
      }
      card.append(actions); list.append(card);
    }
  } catch (error) { status.textContent = error.message === 'ADMIN_REQUIRED' ? 'Accès réservé aux administrateurs.' : 'Impossible de charger les litiges de prêts gratuits.'; }
}
$('#open-admin-free-loan-disputes').addEventListener('click', async () => { adminFreeLoanDisputesDialog.showModal(); await loadAdminFreeLoanDisputes(); await loadAdminFreeLoanDecisionJournal(); });
async function loadAdminFreeLoanDecisionJournal() {
  const status = $('#admin-free-loan-disputes-status');
  try {
    const journal = make('section', 'admin-decision-journal'); journal.append(make('h3', '', 'Journal des décisions administratives'));
    const filters = make('form', 'notification-toolbar');
    const admin = make('input'); admin.type = 'text'; admin.placeholder = 'Identifiant administrateur'; admin.setAttribute('aria-label', 'Filtrer par administrateur');
    const decision = make('select'); decision.setAttribute('aria-label', 'Filtrer par décision');
    for (const [value,label] of [['','Toutes les décisions'],['RESUME_WORKFLOW','Reprise du parcours'],['CLOSE_NOT_HANDED_OVER','Clôture avant remise']]) { const option = make('option'); option.value = value; option.textContent = label; decision.append(option); }
    const from = make('input'); from.type = 'date'; from.setAttribute('aria-label', 'Date de début');
    const to = make('input'); to.type = 'date'; to.setAttribute('aria-label', 'Date de fin');
    const apply = make('button', 'button button-dark', 'Filtrer'); apply.type = 'submit';
    filters.append(admin, decision, from, to, apply); journal.append(filters);
    const rows = make('div', 'admin-decision-journal-rows'); journal.append(rows);
    const load = async () => {
      const params = new URLSearchParams({ limit:'50', offset:'0' });
      if (admin.value.trim()) params.set('adminUserId', admin.value.trim());
      if (decision.value) params.set('decision', decision.value);
      if (from.value) params.set('from', new Date(`${from.value}T00:00:00.000Z`).toISOString());
      if (to.value) params.set('to', new Date(`${to.value}T23:59:59.999Z`).toISOString());
      const data = await api(`/api/v1/admin/free-loan-decisions?${params}`);
      const decisions = Array.isArray(data.decisions) ? data.decisions : []; rows.replaceChildren();
      if (!decisions.length) rows.append(make('p', 'fine-print', 'Aucune décision pour ces critères.'));
      for (const item of decisions) rows.append(make('p', 'fine-print', `${item.decision} · prêt ${String(item.loanId).slice(0,8)} · administrateur ${item.adminUserId} · ${new Date(item.createdAt).toLocaleString()} · ${item.reason}`));
    };
    filters.addEventListener('submit', async event => { event.preventDefault(); try { await load(); } catch { status.textContent = 'Filtres invalides ou journal indisponible.'; } });
    await load(); $('#admin-free-loan-disputes-list').append(journal);
  } catch (error) { status.textContent = 'Le journal administratif est indisponible.'; }
}



async function loadAdminServiceLoanDisputes() {
  const status = $('#admin-service-loan-disputes-status');
  const list = $('#admin-service-loan-disputes-list');
  status.textContent = 'Chargement des litiges…';
  list.replaceChildren();
  try {
    const data = await api('/api/v1/admin/loan-for-service-disputes?limit=100&offset=0');
    const disputes = Array.isArray(data.disputes) ? data.disputes : [];
    status.textContent = disputes.length ? `${disputes.length} litige(s) à examiner.` : 'Aucun litige de prêt contre service en attente.';
    for (const dispute of disputes) {
      const card = make('article', 'notification-item');
      card.append(make('h3', '', `Prêt contre service ${String(dispute.id).slice(0, 8)} · ${dispute.previousState || 'état antérieur inconnu'}`));
      card.append(make('p', 'notification-item-message', dispute.reason || 'Aucun motif communiqué.'));
      card.append(make('p', 'fine-print', `Annonce : ${dispute.listingId} · Prêteur : ${dispute.lenderUserId} · Emprunteur : ${dispute.borrowerUserId}`));
      if (Array.isArray(dispute.events) && dispute.events.length) {
        const history = make('details', 'fine-print');
        history.append(make('summary', '', `Historique (${dispute.events.length} événements)`));
        for (const event of dispute.events) history.append(make('p', '', `${event.type} · ${event.at ? new Date(event.at).toLocaleString() : 'date inconnue'}${event.reason ? ` · ${event.reason}` : ''}`));
        card.append(history);
      }
      const actions = make('div', 'notification-toolbar');
      for (const [decision, label] of [['RESUME_WORKFLOW', 'Reprendre le parcours'], ['CLOSE_BEFORE_HANDOVER', 'Clôturer avant remise']]) {
        const button = make('button', decision === 'RESUME_WORKFLOW' ? 'button button-dark' : 'button button-quiet', label);
        button.type = 'button';
        button.addEventListener('click', async () => {
          if (decision === 'CLOSE_BEFORE_HANDOVER' && !['REQUESTED', 'ACCEPTED'].includes(dispute.previousState)) {
            status.textContent = 'Clôture impossible : le bien a déjà pu être remis physiquement.';
            return;
          }
          const reason = window.prompt('Motif de la décision administrative (5 à 500 caractères) :');
          if (!reason || reason.trim().length < 5 || reason.trim().length > 500) return;
          button.disabled = true;
          try {
            await api(`/api/v1/admin/loan-for-service-disputes/${encodeURIComponent(dispute.id)}/decision`, { method: 'PATCH', body: JSON.stringify({ decision, reason: reason.trim() }) });
            await loadAdminServiceLoanDisputes();
          } catch (error) {
            button.disabled = false;
            status.textContent = error.message === 'ITEM_ALREADY_HANDED_OVER' ? 'Clôture impossible après remise physique.' : 'La décision a échoué : le litige a peut-être déjà été traité.';
          }
        });
        actions.append(button);
      }
      card.append(actions);
      list.append(card);
    }
    const journal = make('section', 'admin-decision-journal');
    journal.append(make('h3', '', 'Journal des décisions administratives'));
    const journalStatus = make('p', 'fine-print', 'Chargement du journal…');
    journal.append(journalStatus);
    const journalRows = make('div', 'admin-decision-journal-rows');
    journal.append(journalRows);
    const journalData = await api('/api/v1/admin/loan-for-service-decisions?limit=50&offset=0');
    const decisions = Array.isArray(journalData.decisions) ? journalData.decisions : [];
    journalStatus.textContent = decisions.length ? `${decisions.length} décision(s) enregistrée(s).` : 'Aucune décision enregistrée.';
    for (const item of decisions) journalRows.append(make('p', 'fine-print', `${item.decision} · prêt ${String(item.loanId).slice(0, 8)} · administrateur ${item.adminUserId} · ${new Date(item.createdAt).toLocaleString()} · ${item.reason}`));
    list.append(journal);
  } catch (error) {
    status.textContent = error.message === 'ADMIN_REQUIRED' ? 'Accès réservé aux administrateurs.' : 'Impossible de charger les litiges ou le journal des prêts contre service.';
  }
}
$('#open-admin-service-loan-disputes').addEventListener('click', async () => {
  adminServiceLoanDisputesDialog.showModal();
  await loadAdminServiceLoanDisputes();
});



$('#open-notifications').addEventListener('click', async () => {
  notificationsDialog.showModal();
  startNotificationRefresh();
  await loadNotifications();
});
notificationsDialog.addEventListener('close', stopNotificationRefresh);
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible' && notificationsDialog.open && !notificationLoading) void loadNotifications();
});
$('#notifications-unread-only').addEventListener('change', async event => { notificationUnreadOnly = event.currentTarget.checked; await loadNotifications(); });
$('#notifications-category').addEventListener('change', async event => { notificationCategory = event.currentTarget.value; await loadNotifications(); });
$('#notifications-read-all').addEventListener('click', async () => {
  const button = $('#notifications-read-all'); button.disabled = true;
  try { await api('/api/v1/notifications/read-all', { method: 'POST' }); await loadNotifications(); }
  catch { $('#notifications-status').textContent = 'Impossible de marquer les notifications comme lues.'; }
  finally { button.disabled = false; }
});
$('#notifications-more').addEventListener('click', () => loadNotifications({ append: true }));



function setAuthMode(mode) {
  authMode = mode;
  $('#auth-title').textContent = mode === 'login' ? 'Connexion' : 'Créer un compte';
  $('#auth-submit').textContent = mode === 'login' ? 'Se connecter' : 'Créer mon compte';
  $('#switch-auth').textContent = mode === 'login' ? 'Créer un compte' : 'J’ai déjà un compte';
  $('#auth-form [name="password"]').autocomplete = mode === 'login' ? 'current-password' : 'new-password';
  $('#auth-status').textContent = '';
}

$('#open-login').addEventListener('click', () => { setAuthMode('login'); authDialog.showModal(); });
$('#open-register').addEventListener('click', () => { setAuthMode('register'); authDialog.showModal(); });
$('#switch-auth').addEventListener('click', () => setAuthMode(authMode === 'login' ? 'register' : 'login'));
$('#auth-form').addEventListener('submit', async (event) => {
  event.preventDefault();
  const form = new FormData(event.currentTarget);
  const status = $('#auth-status');
  status.textContent = 'Connexion en cours…';
  try {
    const result = await api(`/api/v1/auth/${authMode === 'login' ? 'login' : 'register'}`, { method: 'POST', body: JSON.stringify({ email: form.get('email'), password: form.get('password') }) });
    if (authMode === 'login') { currentUser = result.user; showAuthenticatedActions(); await loadOwnProfile(); }
    status.textContent = authMode === 'login' ? 'Vous êtes connecté.' : 'Compte créé. Connectez-vous pour continuer.';
    if (authMode === 'register') setAuthMode('login');
    else { authDialog.close(); $('#open-login').hidden = true; $('#open-register').hidden = true; }
  } catch (error) {
    status.textContent = error.message === 'ACCOUNT_EXISTS' ? 'Un compte existe déjà avec cet email.' : error.message === 'INVALID_EMAIL' ? 'Adresse email invalide.' : error.message === 'PASSWORD_POLICY' ? 'Choisissez un mot de passe plus robuste.' : 'Impossible de valider cette demande. Vérifiez les informations.';
  }
});

$('#search-form').addEventListener('submit', (event) => {
  event.preventDefault();
  const values = Object.fromEntries(new FormData(event.currentTarget).entries());
  loadListings(values);
});

function showAuthenticatedActions() {
  $('#open-login').hidden = true;
  $('#open-register').hidden = true;
  $('#open-profile').hidden = false;
  $('#open-my-listings').hidden = false;
  $('#open-swap-matches').hidden = false;
    $('#open-exchanges').hidden = false;
  $('#open-loans').hidden = false;
  $('#open-free-loans').hidden = false;
  $('#open-donations').hidden = false;
  $('#open-notifications').hidden = false;
  $('#open-admin-disputes').hidden = currentUser?.role !== 'ADMIN';
  $('#open-admin-free-loan-disputes').hidden = currentUser?.role !== 'ADMIN';
  $('#open-admin-service-loan-disputes').hidden = currentUser?.role !== 'ADMIN';
  $('#logout').hidden = false;
  loadNotifications();
}

async function loadOwnProfile() {
  try {
    const data = await api('/api/v1/profile');
    currentUser = currentUser || { authenticated: true };
    if (data.profile?.userId) currentUser.id = data.profile.userId;
    const profile = data.profile;
    if (!profile) return;
    const form = $('#profile-form');
    form.elements.displayName.value = profile.displayName || '';
    form.elements.city.value = profile.city || '';
    form.elements.bio.value = profile.bio || '';
    form.elements.visibility.value = profile.visibility || 'PUBLIC';
  } catch { /* Un profil peut ne pas encore avoir été créé. */ }
}

async function loadMyListings() {
  const content = $('#my-listings-content');
  const status = $('#my-listings-status');
  content.replaceChildren();
  status.textContent = 'Chargement de vos annonces…';
  try {
    const data = await api('/api/v1/my/listings?limit=50');
    const listings = Array.isArray(data.listings) ? data.listings : [];
    status.textContent = `${listings.length} annonce(s) dans votre espace.`;
    if (!listings.length) {
      content.append(make('p', 'empty-state', 'Vous n’avez pas encore publié d’annonce.'));
      return;
    }
    for (const listing of listings) {
      const card = make('article', 'my-listing-card');
      const heading = make('div', 'my-listing-heading');
      heading.append(make('strong', '', listing.title || 'Annonce sans titre'));
      const stateLabels = { PUBLISHED: 'Publiée', DRAFT: 'Brouillon', ARCHIVED: 'Archivée', RESERVED: 'Réservée', EXCHANGED: 'Échangée', REMOVED: 'Retirée' };
      heading.append(make('span', `my-listing-state state-${String(listing.status || '').toLowerCase()}`, stateLabels[listing.status] || listing.status));
      card.append(heading);
      card.append(make('p', 'fine-print', `${listing.listingType === 'SERVICE' ? 'Service' : 'Bien'} · ${listing.category || 'Autre'} · ${listing.city || 'Maroc'}`));
      const actions = make('div', 'my-listing-actions');
      const change = (label, nextStatus, variant='button-quiet') => {
        const button = make('button', `button ${variant}`, label);
        button.type = 'button';
        button.addEventListener('click', async () => {
          button.disabled = true;
          try {
            await api(`/api/v1/listings/${encodeURIComponent(listing.id)}/status`, { method: 'PATCH', body: JSON.stringify({ status: nextStatus }) });
            await loadMyListings();
            await loadListings();
          } catch (error) {
            status.textContent = error.message === 'LISTING_LOCKED' ? 'Cette annonce est engagée dans un échange et ne peut pas changer de statut.' : 'Modification impossible. Actualisez la page et réessayez.';
            button.disabled = false;
          }
        });
        actions.append(button);
      };
      if (listing.status === 'PUBLISHED') change('Archiver', 'ARCHIVED');
      if (listing.status === 'ARCHIVED') change('Republier', 'PUBLISHED', 'button-dark');
      if (listing.status === 'DRAFT') change('Publier', 'PUBLISHED', 'button-dark');
      card.append(actions);
      content.append(card);
    }
  } catch (error) {
    status.textContent = error.message === 'AUTHENTICATION_REQUIRED' ? 'Votre session a expiré. Reconnectez-vous.' : 'Impossible de charger vos annonces.';
  }
}


async function loadSwapMatches() {
  const status = $('#swap-matches-status');
  const content = $('#swap-matches-content');
  status.textContent = 'Recherche des correspondances…';
  content.replaceChildren();
  try {
    const data = await api('/api/v1/swaps/matches?limit=30&maxChainSize=4');
    const matches = [...(data.directMatches || []), ...(data.circularChains || [])];
    status.textContent = matches.length
      ? `${matches.length} piste(s) trouvée(s) parmi ${data.listingPoolSize ?? '—'} annonces. ${data.semanticStatus === 'ACTIVE' ? 'Classement sémantique IA actif.' : data.semanticStatus === 'NOT_CONFIGURED' ? 'Classement IA non configuré : suggestions classiques.' : 'Classement IA temporairement indisponible : suggestions classiques.'}${data.listingPoolTruncated ? ' Recherche limitée aux 500 annonces les plus récentes.' : ''}`
      : `Aucune correspondance suffisamment pertinente pour le moment. ${data.semanticStatus === 'ACTIVE' ? 'Analyse sémantique active.' : 'Le moteur classique est utilisé.'}`;
    const hiddenListings = data.hiddenFeedbackListings || [];
    if (hiddenListings.length) {
      const hiddenCard = make('section', 'notification-card');
      hiddenCard.append(make('h3', '', 'Annonces masquées par vous'));
      hiddenCard.append(make('p', 'fine-print', 'Ces annonces ne sont plus proposées dans vos suggestions. Vous pouvez annuler ce choix ici.'));
      for (const item of hiddenListings) {
        const row = make('div', 'swap-feedback-row');
        row.append(make('span', '', item.title || 'Annonce masquée'));
        const restore = make('button', 'button button-quiet', 'Réafficher');
        restore.type = 'button';
        restore.addEventListener('click', async () => {
          restore.disabled = true;
          try { await api(`/api/v1/swaps/feedback/${encodeURIComponent(item.id)}`, { method: 'DELETE' }); await loadSwapMatches(); }
          catch { restore.disabled = false; status.textContent = 'Impossible de réafficher cette annonce. Réessayez.'; }
        });
        row.append(restore);
        hiddenCard.append(row);
      }
      content.append(hiddenCard);
    }
    for (const match of matches) {
      const card = make('article', 'notification-card');
      const chain = match.type === 'CIRCULAR';
      card.append(make('p', 'eyebrow', chain ? `ÉCHANGE CIRCULAIRE · ${match.participantIds.length} PERSONNES` : 'ÉCHANGE DIRECT · 2 PERSONNES'));
      card.append(make('h3', '', `${match.score}/100 · ${chain ? 'Chaîne de troc' : 'Correspondance directe'}`));
      if (match.semanticScore !== undefined) card.append(make('p', 'fine-print', `Compatibilité sémantique : ${match.semanticScore}/100`));
      const reasons = make('p', 'fine-print', (match.reasons || []).join(' · '));
      card.append(reasons);
      const listingIds = [...new Set(match.listings || [])];
      const detail = make('p', 'fine-print', `${listingIds.length} annonces concernées. Chaque participant doit donner son accord.`);
      card.append(detail);
      for (const listingId of listingIds.slice(0, 4)) {
        const open = make('button', 'button button-quiet', 'Voir une annonce');
        open.type = 'button';
        open.addEventListener('click', () => openListing(listingId));
        card.append(open);
      }
      const ownId = currentUser?.id;
      const otherListings = (match.listingDetails || []).filter(item => item.ownerUserId !== ownId);
      if (ownId && otherListings.length) {
        const feedback = make('div', 'swap-feedback-actions');
        feedback.append(make('p', 'fine-print', 'Votre avis est privé et n’engage pas les autres participants.'));
        for (const item of otherListings) {
          const row = make('div', 'swap-feedback-row');
          row.append(make('span', '', item.title || 'Annonce proposée'));
          const currentFeedback = item.memberFeedback || null;
          if (currentFeedback) {
            const labels = { INTERESTED: 'Votre choix : intéressé', NOT_INTERESTED: 'Votre choix : pas intéressé', HIDE_LISTING: 'Annonce masquée pour vous' };
            row.append(make('span', 'fine-print', labels[currentFeedback] || 'Préférence enregistrée'));
            const clear = make('button', 'button button-quiet', 'Annuler mon choix');
            clear.type = 'button';
            clear.addEventListener('click', async () => {
              clear.disabled = true;
              try { await api(`/api/v1/swaps/feedback/${encodeURIComponent(item.id)}`, { method: 'DELETE' }); await loadSwapMatches(); }
              catch { clear.disabled = false; status.textContent = 'Impossible d’annuler votre préférence. Réessayez.'; }
            });
            row.append(clear);
          }
          for (const [value, label] of [['INTERESTED', 'Intéressé'], ['NOT_INTERESTED', 'Pas intéressé'], ['HIDE_LISTING', 'Masquer']]) {
            const action = make('button', 'button button-quiet', label);
            action.type = 'button';
            action.addEventListener('click', async () => {
              action.disabled = true;
              try { await api('/api/v1/swaps/feedback', { method: 'POST', body: JSON.stringify({ listingId: item.id, feedback: value }) }); await loadSwapMatches(); }
              catch { action.disabled = false; status.textContent = 'Impossible d’enregistrer votre avis. Réessayez.'; }
            });
            row.append(action);
          }
          feedback.append(row);
        }
        card.append(feedback);
      }
      content.append(card);
    }
  } catch (error) {
    status.textContent = error.message === 'AUTHENTICATION_REQUIRED' ? 'Votre session a expiré. Reconnectez-vous.' : 'Les suggestions ne sont pas accessibles pour le moment.';
  }
}

$('#open-swap-matches').addEventListener('click', async () => {
  swapMatchesDialog.showModal();
  await loadSwapMatches();
});
$('#refresh-swap-matches').addEventListener('click', loadSwapMatches);

$('#open-my-listings').addEventListener('click', async () => {
  myListingsDialog.showModal();
  await loadMyListings();
});

$('#open-profile').addEventListener('click', async () => { await loadOwnProfile(); profileDialog.showModal(); });
$('#profile-form').addEventListener('submit', async (event) => {
  event.preventDefault();
  const form = new FormData(event.currentTarget);
  const status = $('#profile-status');
  status.textContent = 'Enregistrement…';
  try {
    await api('/api/v1/profile', { method: 'PUT', body: JSON.stringify({ displayName: form.get('displayName'), city: form.get('city') || null, bio: form.get('bio') || null, visibility: form.get('visibility') }) });
    status.textContent = 'Profil enregistré.';
  } catch (error) {
    status.textContent = error.message === 'AUTHENTICATION_REQUIRED' ? 'Votre session a expiré. Reconnectez-vous.' : 'Impossible d’enregistrer le profil. Vérifiez les champs.';
  }
});

$('#logout').addEventListener('click', async () => {
  try { await api('/api/v1/auth/logout', { method: 'POST' }); } catch { /* Le cookie peut déjà être expiré. */ }
  currentUser = null;
  $('#open-login').hidden = false;
  $('#open-register').hidden = false;
  $('#open-profile').hidden = true;
  $('#open-my-listings').hidden = true;
  $('#open-swap-matches').hidden = true;
  swapMatchesDialog.close();
  $('#open-exchanges').hidden = true;
  $('#open-loans').hidden = true;
  $('#open-free-loans').hidden = true;
  $('#open-donations').hidden = true;
  donationsDialog.close();
  $('#open-notifications').hidden = true;
  $('#open-admin-disputes').hidden = true;
  $('#open-admin-free-loan-disputes').hidden = true;
  $('#open-admin-service-loan-disputes').hidden = true;
  adminServiceLoanDisputesDialog.close();
  adminDisputesDialog.close();
  updateNotificationBadge(0);
  notificationsDialog.close();
  myListingsDialog.close();
  $('#logout').hidden = true;
  profileDialog.close();
});

function openPublish() {
  if (!currentUser) { setAuthMode('login'); authDialog.showModal(); return; }
  listingDialog.showModal();
}
$('#publish-cta').addEventListener('click', openPublish);
const listingModeSelect = $('#listing-form select[name=listingMode]');
function syncListingModeFields() {
  const mode = listingModeSelect?.value || 'EXCHANGE';
  const isGoodsOnly = mode === 'LOAN_FREE' || mode === 'LOAN_FOR_SERVICE';
  const typeSelect = $('#listing-form select[name=listingType]');
  const serviceField = $('#loan-service-field');
  const serviceInput = $('#listing-form [name=loanServiceDescription]');
  if (typeSelect && isGoodsOnly) typeSelect.value = 'GOODS';
  if (typeSelect) [...typeSelect.options].forEach(option => { option.disabled = isGoodsOnly && option.value !== 'GOODS'; });
  if (serviceField) serviceField.hidden = mode !== 'LOAN_FOR_SERVICE';
  if (serviceInput) serviceInput.required = mode === 'LOAN_FOR_SERVICE';
}
listingModeSelect?.addEventListener('change', syncListingModeFields);
syncListingModeFields();

$('#listing-form').addEventListener('submit', async (event) => {
  event.preventDefault();
  const form = new FormData(event.currentTarget);
  const estimated = form.get('estimatedValue');
  const body = {
    listingType: form.get('listingType'), listingMode: form.get('listingMode') || 'EXCHANGE', loanServiceDescription: form.get('listingMode') === 'LOAN_FOR_SERVICE' ? String(form.get('loanServiceDescription') || '').trim() : null, title: form.get('title'), description: form.get('description'),
    category: form.get('category'), city: form.get('city'), estimatedValue: estimated === '' ? null : Number(estimated)
  };
  const status = $('#listing-status');
  status.textContent = 'Publication en cours…';
  try {
    await api('/api/v1/listings', { method: 'POST', body: JSON.stringify(body) });
    status.textContent = 'Annonce publiée.';
    event.currentTarget.reset();
    listingDialog.close();
    loadListings();
loadOwnProfile().then(() => { if (currentUser) showAuthenticatedActions(); });
  } catch (error) {
    status.textContent = error.message === 'AUTHENTICATION_REQUIRED' ? 'Connectez-vous avant de publier une annonce.' : 'Publication impossible. Vérifiez les champs et votre connexion.';
  }
});

loadListings();
loadOwnProfile().then(() => { if (currentUser) showAuthenticatedActions(); });
