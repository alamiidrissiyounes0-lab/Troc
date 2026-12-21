import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const html = await readFile(new URL('../web/index.html', import.meta.url), 'utf8');
const js = await readFile(new URL('../web/app.js', import.meta.url), 'utf8');
const css = await readFile(new URL('../web/styles.css', import.meta.url), 'utf8');

test('web client exposes the expected core journeys and accessible status regions', () => {
  for (const id of ['search-form', 'listing-grid', 'auth-form', 'listing-form', 'publish-cta', 'profile-form', 'open-profile', 'logout', 'exchange-form', 'open-exchanges', 'exchanges-dialog', 'exchanges-content']) assert.match(html, new RegExp(`id="${id}"`));
  assert.match(html, /aria-live="polite"/);
  assert.match(html, /name="password"[^>]*minlength="12"/);
  assert.match(html, /role="status"/);
  assert.match(js, /\/api\/v1\/listings/);
  assert.match(js, /\/api\/v1\/auth\/\$\{/);
  assert.match(js, /\/api\/v1\/listings/);
});

test('web client renders API content as text and uses same-origin session cookies', () => {
  assert.match(js, /textContent/);
  assert.match(js, /credentials: 'same-origin'/);
  assert.match(js, /\/api\/v1\/profile/);
  assert.match(js, /\/api\/v1\/auth\/logout/);
  assert.doesNotMatch(js, /innerHTML\s*=/);
  assert.doesNotMatch(js, /localStorage|sessionStorage/);
});

test('web stylesheet includes responsive layouts for mobile and tablet', () => {
  assert.match(css, /@media\(max-width:800px\)/);
  assert.match(css, /@media\(max-width:540px\)/);
});

test('web client provides public listing details and public member profile journeys', () => {
  assert.match(html, /id="detail-dialog"/);
  assert.match(html, /id="public-profile-dialog"/);
  assert.match(js, /openListing\(item\.id\)/);
  assert.match(js, /\/api\/v1\/listings\/\$\{encodeURIComponent\(listingId\)\}/);
  assert.match(js, /\/api\/v1\/profiles\/\$\{encodeURIComponent\(userId\)\}/);
  assert.match(js, /\/listings\?limit=20/);
  assert.match(js, /textContent/);
  assert.doesNotMatch(js, /innerHTML\s*=/);
});

test('web client can create a direct exchange proposal from a listing using the authenticated member listings', () => {
  assert.match(html, /id=\"exchange-dialog\"/);
  assert.match(js, /\/api\/v1\/my\/listings/);
  assert.match(js, /\/api\/v1\/exchanges/);
  assert.match(js, /participantIds: \[currentUser\.id, selectedListingForExchange\.ownerUserId\]/);
  assert.match(js, /Proposer un échange/);
  assert.match(js, /\/api\/v1\/my\/exchanges/);
  assert.match(js, /J’accepte cette proposition/);
  assert.match(js, /confirm-completion/);
});


test('exchange UI exposes immutable terms history, participant consent status and revision flow', () => {
  assert.match(js, /terms-history/);
  assert.match(js, /Modifier les conditions/);
  assert.match(js, /Toute modification crée une nouvelle version/);
  assert.match(js, /accepter à nouveau/);
  assert.match(js, /consentList/);
  assert.match(js, /method: 'PUT'/);
  assert.match(js, /textContent/);
  assert.doesNotMatch(js, /innerHTML\s*=/);
});

test('exchange revision UI can replace the current member listing while preserving other participants listings', () => {
  assert.match(js, /Votre annonce dans cet échange/);
  assert.match(js, /listingAssignments \|\| \[\]\)\.filter\(item => item\.offeredByUserId !== currentUser\.id\)/);
  assert.match(js, /listingSelect\.value = current \|\| '__KEEP__'/);
  assert.match(js, /LISTING_ALREADY_CLAIMED/);
  assert.match(js, /chacun devra accepter à nouveau/);
});


test('web client exposes exchange-scoped private messaging and safe text rendering', () => {
  assert.match(js, /\/api\/v1\/exchanges\/\$\{encodeURIComponent\(exchange\.id\)\}\/messages/);
  assert.match(js, /exchange-message-body/);
  assert.match(js, /make\('p', 'exchange-message-body', item\.body\)/);
  assert.match(js, /input\.maxLength = 4000/);
});


test('web messaging resynchronizes after SSE reconnect and does not close stream on each event', () => {
  const start = js.indexOf('async function loadExchangeMessages(');
  const end = js.indexOf('async function loadExchangeHistory', start);
  const messaging = js.slice(start, end);
  assert.match(messaging, /addEventListener\('open',\s*\(\)\s*=>\s*\{\s*void refreshMessages\(\);/);
  assert.match(messaging, /addEventListener\('message',\s*\(\)\s*=>\s*\{\s*void refreshMessages\(\);/);
  assert.match(messaging, /EventSource reconnects automatically/);
  assert.match(messaging, /messages\?limit=50/);
  assert.doesNotMatch(messaging, /addEventListener\('message',[\s\S]{0,180}eventSource\.close\(\)/);
  assert.match(messaging, /refreshInFlight/);
  assert.match(messaging, /refreshQueued/);
});

test('web new publication offers exchange, unconditional donation and both loan modes', async () => {
  const html = await readFile(new URL('../web/index.html', import.meta.url), 'utf8');
  const js = await readFile(new URL('../web/app.js', import.meta.url), 'utf8');
  assert.match(html, /name=\"listingMode\"/);
  assert.match(html, /Donner gratuitement, sans contrepartie/);
  const publishForm = html.slice(html.indexOf('<form id="listing-form"'), html.indexOf('</form>', html.indexOf('<form id="listing-form"')));
  assert.match(publishForm, /Prêter gratuitement/);
  assert.match(publishForm, /LOAN_FOR_SERVICE|Prêter un bien contre un service/);
  assert.match(publishForm, /loanServiceDescription/);
  assert.match(js, /loanServiceDescription: form\.get\('listingMode'\) === 'LOAN_FOR_SERVICE'/);
  assert.match(js, /Don gratuit : aucune contrepartie/);
  assert.match(js, /listingMode.*EXCHANGE/);
});

test('interface propose un espace de suggestions de troc accessible aux membres', async () => {
  const fs = await import('node:fs/promises');
  const html = await fs.readFile(new URL('../web/index.html', import.meta.url), 'utf8');
  const js = await fs.readFile(new URL('../web/app.js', import.meta.url), 'utf8');
  assert.match(html, /id=\"open-swap-matches\"/);
  assert.match(html, /id=\"swap-matches-dialog\"/);
  assert.match(js, /api\('\/api\/v1\/swaps\/matches/);
  assert.match(js, /Chaque participant doit donner son accord/);
});

test('web SWAP exposes private member feedback actions on suggested listings', () => {
  assert.match(js, /\/api\/v1\/swaps\/feedback/);
  assert.match(js, /INTERESTED/);
  assert.match(js, /NOT_INTERESTED/);
  assert.match(js, /HIDE_LISTING/);
  assert.match(js, /Votre avis est privé/);
  assert.match(js, /Annuler mon choix/);
  assert.match(js, /memberFeedback/);
  assert.match(js, /Annonces masquées par vous/);
  assert.match(js, /Réafficher/);
});
