import test from 'node:test';
import assert from 'node:assert/strict';
import { EventEmitter } from 'node:events';
import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { createHandler } from '../src/http/app.js';
import { createAuthService } from '../src/security/auth-service.js';
import { createMemoryRepository } from '../src/repositories/memory-repository.js';

const packageInfo = JSON.parse(await readFile(resolve(import.meta.dirname, '../package.json'), 'utf8'));

function call(handler, { method='GET', url='/', body, rawBody, token, cookie, contentLength, origin, secFetchSite } = {}) {
  const req = new EventEmitter(); req.method = method; req.url = url; req.headers = { host: 'troc.example.test' }; req.socket = { remoteAddress: '198.51.100.10' }; if (contentLength !== undefined) req.headers['content-length'] = String(contentLength);
  if (token) req.headers.authorization = `Bearer ${token}`;
  if (cookie) { req.headers.cookie = cookie; req.headers.origin = origin !== undefined ? origin : 'https://troc.example.test'; req.headers['sec-fetch-site'] = secFetchSite !== undefined ? secFetchSite : 'same-origin'; }
  req.setEncoding = () => {};
  const response = { headers: {}, writeHead(status, headers={}) { this.status=status; Object.assign(this.headers, headers); }, end(data) { this.body=data; this.done=true; } };
  const promise = handler(req, response);
  if (rawBody !== undefined) { setImmediate(() => { req.emit('data', rawBody); req.emit('end'); }); }
  else if (body !== undefined) { setImmediate(() => { req.emit('data', JSON.stringify(body)); req.emit('end'); }); }
  else setImmediate(() => req.emit('end'));
  return promise.then(() => ({ status: response.status, headers: response.headers, body: response.body ? JSON.parse(response.body) : null }));
}
test('cookie-authenticated state changes reject a cross-site Origin', async () => {
  const { handler } = await setup();
  const registered = await call(handler, { method:'POST', url:'/api/v1/auth/register', body:{ email:'csrf@example.test', password:'A-strong-password-123' } });
  assert.equal(registered.status, 201);
  const login = await call(handler, { method:'POST', url:'/api/v1/auth/login', body:{ email:'csrf@example.test', password:'A-strong-password-123' } });
  const cookie = login.headers['set-cookie'].split(';')[0];
  const rejected = await call(handler, { method:'PUT', url:'/api/v1/profile', cookie, origin:'https://evil.example', secFetchSite:'cross-site', body:{ displayName:'Intrusion' } });
  assert.equal(rejected.status, 403);
  assert.equal(rejected.body.error, 'CSRF_ORIGIN_REJECTED');
});

test('cookie-authenticated state changes reject missing Origin and cross-site fetch metadata', async () => {
  const { handler } = await setup();
  const registered = await call(handler, { method:'POST', url:'/api/v1/auth/register', body:{ email:'csrf2@example.test', password:'A-strong-password-123' } });
  assert.equal(registered.status, 201);
  const login = await call(handler, { method:'POST', url:'/api/v1/auth/login', body:{ email:'csrf2@example.test', password:'A-strong-password-123' } });
  const cookie = login.headers['set-cookie'].split(';')[0];
  const missing = await call(handler, { method:'POST', url:'/api/v1/auth/logout', cookie, origin:null });
  assert.equal(missing.status, 403);
  const fetchMetadata = await call(handler, { method:'POST', url:'/api/v1/auth/logout', cookie, secFetchSite:'same-site' });
  assert.equal(fetchMetadata.status, 403);
});

test('Bearer-authenticated state changes do not depend on browser Origin headers', async () => {
  const { handler } = await setup();
  const registered = await call(handler, { method:'POST', url:'/api/v1/auth/register', body:{ email:'bearer@example.test', password:'A-strong-password-123' } });
  assert.equal(registered.status, 201);
  const login = await call(handler, { method:'POST', url:'/api/v1/auth/login', body:{ email:'bearer@example.test', password:'A-strong-password-123' } });
  const token = login.headers['set-cookie'].split(';')[0].split('=')[1];
  const result = await call(handler, { method:'POST', url:'/api/v1/auth/logout', token });
  assert.equal(result.status, 204);
});

async function setup() {
  const repository = createMemoryRepository({ exchanges: [{ id:'ex1', state:'PROPOSED', participants:[{userId:'usr_1'},{userId:'usr_2'}], events:[] }] });
  const authService = createAuthService({ repository });
  return { repository, authService, handler:createHandler({ repository, authService }) };
}

test('health endpoint reports the exact release version', async () => {
  const { handler } = await setup();
  const r = await call(handler, { method:'GET', url:'/health' });
  assert.equal(r.status, 200);
  assert.equal(r.body.status, 'ok');
  assert.equal(r.body.version, packageInfo.version);
  assert.equal(r.headers['x-content-type-options'], 'nosniff');
  assert.equal(r.headers['x-frame-options'], 'DENY');
  assert.equal(r.headers['referrer-policy'], 'strict-origin-when-cross-origin');
  assert.equal(r.headers['cross-origin-opener-policy'], 'same-origin');
  assert.equal(r.headers['x-permitted-cross-domain-policies'], 'none');
  assert.equal(r.headers['permissions-policy'], 'camera=(), microphone=()');
  assert.equal(r.headers['cache-control'], 'no-store');
});

test('HTTP password change requires current password, clears cookie and invalidates prior session', async () => {
  const { handler } = await setup();
  await call(handler, { method:'POST', url:'/api/v1/auth/register', body:{ email:'change-http@example.test', password:'OldStrongPassword123' } });
  const login = await call(handler, { method:'POST', url:'/api/v1/auth/login', body:{ email:'change-http@example.test', password:'OldStrongPassword123' } });
  const cookie = login.headers['set-cookie'].split(';')[0];
  const changed = await call(handler, { method:'POST', url:'/api/v1/auth/change-password', cookie, body:{ currentPassword:'OldStrongPassword123', newPassword:'NewStrongPassword456' } });
  assert.equal(changed.status, 204);
  assert.match(changed.headers['set-cookie'], /Max-Age=0/);
  const oldLogin = await call(handler, { method:'POST', url:'/api/v1/auth/login', body:{ email:'change-http@example.test', password:'OldStrongPassword123' } });
  assert.equal(oldLogin.status, 401);
  const newLogin = await call(handler, { method:'POST', url:'/api/v1/auth/login', body:{ email:'change-http@example.test', password:'NewStrongPassword456' } });
  assert.equal(newLogin.status, 200);
});

test('registration endpoint creates an account without exposing password hash', async () => {
  const { handler } = await setup();
  const r = await call(handler, { method:'POST', url:'/api/v1/auth/register', body:{ email:'USER@example.com', password:'LongPassword!2026' } });
  assert.equal(r.status, 201); assert.equal(r.body.user.email, 'user@example.com');
  assert.equal('passwordHash' in r.body.user, false);
});

test('login endpoint issues an HttpOnly session cookie', async () => {
  const { handler } = await setup();
  await call(handler, { method:'POST', url:'/api/v1/auth/register', body:{ email:'a@example.com', password:'LongPassword!2026' } });
  const r = await call(handler, { method:'POST', url:'/api/v1/auth/login', body:{ email:'a@example.com', password:'LongPassword!2026' } });
  assert.equal(r.status, 200); assert.match(r.headers['set-cookie'], /HttpOnly/); assert.match(r.headers['set-cookie'], /SameSite=Lax/);
});

test('exchange transition rejects unauthenticated callers', async () => {
  const { handler } = await setup();
  const r = await call(handler, { method:'POST', url:'/api/v1/exchanges/ex1/transition', body:{ nextState:'NEGOTIATING', actorId:'usr_1' } });
  assert.equal(r.status, 401); assert.equal(r.body.error, 'AUTHENTICATION_REQUIRED');
});

test('exchange transition uses authenticated identity, not caller-supplied actorId', async () => {
  const { handler } = await setup();
  await call(handler, { method:'POST', url:'/api/v1/auth/register', body:{ email:'a@example.com', password:'LongPassword!2026' } });
  const login = await call(handler, { method:'POST', url:'/api/v1/auth/login', body:{ email:'a@example.com', password:'LongPassword!2026' } });
  const cookie = login.headers['set-cookie'].split(';')[0];
  const r = await call(handler, { method:'POST', url:'/api/v1/exchanges/ex1/transition', cookie, body:{ nextState:'NEGOTIATING', actorId:'somebody-else' } });
  assert.notEqual(r.status, 401);
  if (r.status === 200) assert.equal(r.body.exchange.events.at(-1).actorId, 'usr_1');
});

test('my exchanges endpoint requires authentication and returns only the authenticated member records', async () => {
  const { handler, repository } = await setup();
  const denied = await call(handler, { method:'GET', url:'/api/v1/my/exchanges' });
  assert.equal(denied.status, 401);
  repository.listMyWorkflowExchanges = async (userId) => [{ id:'ex-private', participantIds:[userId], state:'PROPOSED' }];
  await call(handler, { method:'POST', url:'/api/v1/auth/register', body:{ email:'member@example.com', password:'LongPassword!2026' } });
  const login = await call(handler, { method:'POST', url:'/api/v1/auth/login', body:{ email:'member@example.com', password:'LongPassword!2026' } });
  const cookie = login.headers['set-cookie'].split(';')[0];
  const result = await call(handler, { method:'GET', url:'/api/v1/my/exchanges', cookie });
  assert.equal(result.status, 200);
  assert.equal(result.body.exchanges[0].id, 'ex-private');
  assert.deepEqual(result.body.exchanges[0].participantIds, ['usr_1']);
});

test('logout revokes the session and clears the cookie', async () => {
  const { handler, authService } = await setup();
  await call(handler, { method:'POST', url:'/api/v1/auth/register', body:{ email:'a@example.com', password:'LongPassword!2026' } });
  const login = await call(handler, { method:'POST', url:'/api/v1/auth/login', body:{ email:'a@example.com', password:'LongPassword!2026' } });
  const token = login.headers['set-cookie'].split(';')[0].split('=')[1];
  await call(handler, { method:'POST', url:'/api/v1/auth/logout', cookie:`troc_session=${token}` });
  assert.equal(await authService.authenticate(token), null);
});

test('logout-all revokes every session for the authenticated account and clears its cookie', async () => {
  const { handler, authService } = await setup();
  await call(handler, { method:'POST', url:'/api/v1/auth/register', body:{ email:'multi-device@example.com', password:'LongPassword!2026' } });
  const first = await call(handler, { method:'POST', url:'/api/v1/auth/login', body:{ email:'multi-device@example.com', password:'LongPassword!2026' } });
  const second = await call(handler, { method:'POST', url:'/api/v1/auth/login', body:{ email:'multi-device@example.com', password:'LongPassword!2026' } });
  const firstToken = first.headers['set-cookie'].split(';')[0].split('=')[1];
  const secondToken = second.headers['set-cookie'].split(';')[0].split('=')[1];
  assert.ok(await authService.authenticate(firstToken));
  assert.ok(await authService.authenticate(secondToken));
  const result = await call(handler, { method:'POST', url:'/api/v1/auth/logout-all', cookie:`troc_session=${firstToken}` });
  assert.equal(result.status, 204);
  assert.match(result.headers['set-cookie'], /Max-Age=0/);
  assert.equal(await authService.authenticate(firstToken), null);
  assert.equal(await authService.authenticate(secondToken), null);
});

test('logout-all requires a valid authenticated session', async () => {
  const { handler } = await setup();
  const result = await call(handler, { method:'POST', url:'/api/v1/auth/logout-all' });
  assert.equal(result.status, 401);
});

test('oversized JSON bodies are rejected with 413', async () => {
  const { handler } = await setup();
  const r = await call(handler, { method:'POST', url:'/api/v1/auth/register', rawBody:'x'.repeat(1_000_001) });
  assert.equal(r.status, 413); assert.equal(r.body.error, 'BODY_TOO_LARGE');
});

test('declared oversized content length is rejected before reading body', async () => {
  const { handler } = await setup();
  const r = await call(handler, { method:'POST', url:'/api/v1/auth/register', contentLength:1_000_001 });
  assert.equal(r.status, 413); assert.equal(r.body.error, 'BODY_TOO_LARGE');
});


test('profile creation and private profile access are restricted to the owner', async () => {
  const { handler } = await setup();
  await call(handler, { method:'POST', url:'/api/v1/auth/register', body:{ email:'profile-owner@example.com', password:'LongPassword!2026' } });
  await call(handler, { method:'POST', url:'/api/v1/auth/register', body:{ email:'profile-visitor@example.com', password:'LongPassword!2026' } });
  const ownerLogin = await call(handler, { method:'POST', url:'/api/v1/auth/login', body:{ email:'profile-owner@example.com', password:'LongPassword!2026' } });
  const visitorLogin = await call(handler, { method:'POST', url:'/api/v1/auth/login', body:{ email:'profile-visitor@example.com', password:'LongPassword!2026' } });
  const ownerCookie = ownerLogin.headers['set-cookie'].split(';')[0];
  const visitorCookie = visitorLogin.headers['set-cookie'].split(';')[0];
  const saved = await call(handler, { method:'PUT', url:'/api/v1/profile', cookie:ownerCookie, body:{ displayName:'Propriétaire', bio:'Présentation', city:'Casablanca', visibility:'PRIVATE' } });
  assert.equal(saved.status, 200);
  assert.equal(saved.body.profile.visibility, 'PRIVATE');
  const hidden = await call(handler, { method:'GET', url:'/api/v1/profiles/usr_1', cookie:visitorCookie });
  assert.equal(hidden.status, 404);
  const visibleToOwner = await call(handler, { method:'GET', url:'/api/v1/profile', cookie:ownerCookie });
  assert.equal(visibleToOwner.body.profile.displayName, 'Propriétaire');
});

test('profile update rejects invalid visibility and unauthenticated access', async () => {
  const { handler } = await setup();
  const unauth = await call(handler, { method:'PUT', url:'/api/v1/profile', body:{ displayName:'Test' } });
  assert.equal(unauth.status, 401);
  await call(handler, { method:'POST', url:'/api/v1/auth/register', body:{ email:'profile-invalid@example.com', password:'LongPassword!2026' } });
  const login = await call(handler, { method:'POST', url:'/api/v1/auth/login', body:{ email:'profile-invalid@example.com', password:'LongPassword!2026' } });
  const cookie = login.headers['set-cookie'].split(';')[0];
  const invalid = await call(handler, { method:'PUT', url:'/api/v1/profile', cookie, body:{ displayName:'Test', visibility:'EVERYONE' } });
  assert.equal(invalid.status, 400);
});


test('profile listings expose only published listings and respect private profile visibility', async () => {
  const repository = createMemoryRepository({
    profiles: [{ userId: 'usr_owner', displayName: 'Membre public', visibility: 'PUBLIC' }, { userId: 'usr_private', displayName: 'Membre privé', visibility: 'PRIVATE' }],
    listings: [
      { id: 'pub', ownerUserId: 'usr_owner', title: 'Vélo', status: 'PUBLISHED', createdAt: '2026-01-02T00:00:00.000Z' },
      { id: 'draft', ownerUserId: 'usr_owner', title: 'Brouillon', status: 'DRAFT', createdAt: '2026-01-03T00:00:00.000Z' },
      { id: 'other', ownerUserId: 'usr_other', title: 'Autre membre', status: 'PUBLISHED', createdAt: '2026-01-04T00:00:00.000Z' }
    ]
  });
  const authService = createAuthService({ repository });
  const handler = createHandler({ repository, authService });
  const publicResult = await call(handler, { url: '/api/v1/profiles/usr_owner/listings' });
  assert.equal(publicResult.status, 200);
  assert.deepEqual(publicResult.body.listings.map(x => x.id), ['pub']);
  const privateResult = await call(handler, { url: '/api/v1/profiles/usr_private/listings' });
  assert.equal(privateResult.status, 404);
});


test('login endpoint rate-limits repeated failures with Retry-After', async () => {
  const { handler } = await setup();
  let result;
  for (let i = 0; i < 8; i++) result = await call(handler, { method:'POST', url:'/api/v1/auth/login', body:{ email:'unknown@example.com', password:'WrongPassword123' } });
  assert.equal(result.status, 401);
  const limited = await call(handler, { method:'POST', url:'/api/v1/auth/login', body:{ email:'unknown@example.com', password:'WrongPassword123' } });
  assert.equal(limited.status, 429);
  assert.equal(limited.body.error, 'TOO_MANY_LOGIN_ATTEMPTS');
  assert.ok(Number(limited.headers['retry-after']) > 0);
});

test('authenticated user can list active sessions and revoke one session by id', async () => {
  const { handler } = await setup();
  await call(handler, { method:'POST', url:'/api/v1/auth/register', body:{ email:'devices-http@example.test', password:'LongPassword!2026' } });
  const first = await call(handler, { method:'POST', url:'/api/v1/auth/login', body:{ email:'devices-http@example.test', password:'LongPassword!2026' } });
  const second = await call(handler, { method:'POST', url:'/api/v1/auth/login', body:{ email:'devices-http@example.test', password:'LongPassword!2026' } });
  const cookie = first.headers['set-cookie'].split(';')[0];
  const listed = await call(handler, { method:'GET', url:'/api/v1/auth/sessions', cookie });
  assert.equal(listed.status, 200);
  assert.equal(listed.body.sessions.length, 2);
  const target = listed.body.sessions[1].id;
  const revoked = await call(handler, { method:'DELETE', url:`/api/v1/auth/sessions/${target}`, cookie });
  assert.equal(revoked.status, 204);
  const after = await call(handler, { method:'GET', url:'/api/v1/auth/sessions', cookie });
  assert.equal(after.body.sessions.length, 1);
  assert.equal(after.body.sessions[0].id === target, false);
  const unauthorized = await call(handler, { method:'GET', url:'/api/v1/auth/sessions' });
  assert.equal(unauthorized.status, 401);
  assert.ok(second.headers['set-cookie']);
});

test('HTTP password change returns 429 and Retry-After after repeated wrong current passwords', async () => {
  const { createLoginRateLimiter } = await import('../src/security/login-rate-limiter.js');
  const repository = createMemoryRepository();
  const authService = createAuthService({ repository, passwordChangeLimiter:createLoginRateLimiter({ maxAttempts:2 }) });
  const handler = createHandler({ repository, authService });
  await call(handler, { method:'POST', url:'/api/v1/auth/register', body:{ email:'password-limit-http@example.test', password:'OriginalStrongPassword123' } });
  const login = await call(handler, { method:'POST', url:'/api/v1/auth/login', body:{ email:'password-limit-http@example.test', password:'OriginalStrongPassword123' } });
  const cookie = login.headers['set-cookie'].split(';')[0];
  for (let i=0;i<2;i++) {
    const failed = await call(handler, { method:'POST', url:'/api/v1/auth/change-password', cookie, body:{ currentPassword:'WrongPassword123', newPassword:'ReplacementPassword456' } });
    assert.equal(failed.status, 401);
  }
  const limited = await call(handler, { method:'POST', url:'/api/v1/auth/change-password', cookie, body:{ currentPassword:'OriginalStrongPassword123', newPassword:'ReplacementPassword456' } });
  assert.equal(limited.status, 429);
  assert.equal(limited.body.error, 'TOO_MANY_PASSWORD_CHANGE_ATTEMPTS');
  assert.ok(Number(limited.headers['retry-after']) > 0);
});


test('members can read and update their notification preferences without disabling security notices', async () => {
  const { handler } = await setup();
  await call(handler, { method:'POST', url:'/api/v1/auth/register', body:{ email:'notify-prefs@example.test', password:'A-strong-password-123' } });
  const login=await call(handler,{method:'POST',url:'/api/v1/auth/login',body:{email:'notify-prefs@example.test',password:'A-strong-password-123'}});
  const token=login.headers['set-cookie'].split(';')[0].split('=')[1];
  const initial=await call(handler,{method:'GET',url:'/api/v1/notifications/preferences',token});
  assert.equal(initial.status,200);
  assert.equal(initial.body.preferences.messages,true);
  assert.equal(initial.body.preferences.communityUpdates,false);
  assert.equal(initial.body.preferences.security,true);
  const saved=await call(handler,{method:'PUT',url:'/api/v1/notifications/preferences',token,body:{messages:false,exchangeUpdates:true,communityUpdates:true,marketing:false}});
  assert.equal(saved.status,200);
  assert.equal(saved.body.preferences.messages,false);
  assert.equal(saved.body.preferences.security,true);
  const invalid=await call(handler,{method:'PUT',url:'/api/v1/notifications/preferences',token,body:{messages:false,exchangeUpdates:true,communityUpdates:true,marketing:false,security:false}});
  assert.equal(invalid.status,400);
});

test('notification preferences require authentication', async () => {
  const { handler }=await setup();
  const result=await call(handler,{method:'GET',url:'/api/v1/notifications/preferences'});
  assert.equal(result.status,401);
});

test('native token endpoint returns a Bearer token without exposing it in browser login', async () => {
  const { handler } = await setup();
  await call(handler, { method:'POST', url:'/api/v1/auth/register', body:{ email:'native@example.com', password:'LongPassword!2026' } });
  const native = await call(handler, { method:'POST', url:'/api/v1/auth/token', body:{ email:'native@example.com', password:'LongPassword!2026' } });
  assert.equal(native.status, 200);
  assert.equal(typeof native.body.token, 'string');
  assert.ok(native.body.token.length >= 32);
  assert.equal(native.body.user.email, 'native@example.com');
  const protectedResponse = await call(handler, { method:'GET', url:'/api/v1/auth/sessions', token:native.body.token });
  assert.equal(protectedResponse.status, 200);
});

test('readiness endpoint distinguishes a ready service from an unavailable database', async () => {
  const { handler, repository } = await setup();
  repository.healthCheck = async () => true;
  const ready = await call(handler, { method:'GET', url:'/health/ready' });
  assert.equal(ready.status, 200);
  assert.equal(ready.body.status, 'ready');
  repository.healthCheck = async () => { throw new Error('database unavailable'); };
  const unavailable = await call(handler, { method:'GET', url:'/health/ready' });
  assert.equal(unavailable.status, 503);
  assert.equal(unavailable.body.status, 'not_ready');
});


test('liveness endpoint does not depend on database readiness', async () => {
  const { handler, repository } = await setup();
  repository.healthCheck = async () => { throw new Error('database unavailable'); };
  const live = await call(handler, { method:'GET', url:'/health/live' });
  assert.equal(live.status, 200);
  assert.equal(live.body.status, 'alive');
  const ready = await call(handler, { method:'GET', url:'/health/ready' });
  assert.equal(ready.status, 503);
});


test('all health endpoints report the same current release version', async () => {
  const { handler } = await setup();
  for (const path of ['/health', '/health/live', '/health/ready']) {
    const response = await call(handler, { method:'GET', url:path });
    assert.equal(response.status, 200, path);
    assert.equal(response.body.version, packageInfo.version, path);
  }
});

test('security headers are present on error and unavailable responses too', async () => {
  const { handler, repository } = await setup();
  const unauthorized = await call(handler, { method:'GET', url:'/api/v1/auth/sessions' });
  assert.equal(unauthorized.status, 401);
  repository.healthCheck = async () => { throw new Error('database unavailable'); };
  const unavailable = await call(handler, { method:'GET', url:'/health/ready' });
  assert.equal(unavailable.status, 503);
  for (const response of [unauthorized, unavailable]) {
    assert.equal(response.headers['cross-origin-opener-policy'], 'same-origin');
    assert.equal(response.headers['x-permitted-cross-domain-policies'], 'none');
    assert.equal(response.headers['permissions-policy'], 'camera=(), microphone=()');
    assert.equal(response.headers['cache-control'], 'no-store');
  }
});
