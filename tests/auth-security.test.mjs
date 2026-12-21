import test from 'node:test';
import assert from 'node:assert/strict';
import { normalizeEmail, validatePassword, hashPassword, verifyPassword, createSessionToken, digestSessionToken, sessionExpiry } from '../src/security/credentials.js';
import { createAuthService } from '../src/security/auth-service.js';

test('email normalization and validation', () => {
  assert.equal(normalizeEmail('  USER@Example.com '), 'user@example.com');
  assert.equal(normalizeEmail('not-an-email'), null);
});
test('password policy rejects weak and accepts strong passwords', () => {
  assert.equal(validatePassword('weak').valid, false);
  assert.equal(validatePassword('StrongPassword123').valid, true);
});
test('password hash verifies without storing plaintext', async () => {
  const encoded = await hashPassword('StrongPassword123');
  assert.notEqual(encoded, 'StrongPassword123');
  assert.equal(await verifyPassword('StrongPassword123', encoded), true);
  assert.equal(await verifyPassword('WrongPassword123', encoded), false);
});
test('session token is opaque and only its digest is stored', () => {
  const token = createSessionToken();
  assert.ok(token.length >= 40);
  assert.notEqual(token, digestSessionToken(token));
  assert.equal(digestSessionToken(token), digestSessionToken(token));
});
test('session expiry is seven days by default', () => {
  assert.equal(sessionExpiry(0).getTime(), 7 * 24 * 60 * 60 * 1000);
});
test('registration, login, authentication and logout lifecycle', async () => {
  const users = new Map(); const sessions = new Map();
  const repo = {
    async createUser({ email, passwordHash }) {
      if (users.has(email)) { const e = new Error(); e.code = 'USER_EXISTS'; throw e; }
      const user = { id: 'u-1', email, passwordHash, accountStatus: 'ACTIVE' }; users.set(email, user); return user;
    },
    async findUserByEmail(email) { return users.get(email) ?? null; },
    async createSession(s) { sessions.set(s.tokenHash, { ...s, accountStatus: 'ACTIVE', email: 'user@example.com', id: 'u-1' }); },
    async findActiveSession(hash, now) { const s = sessions.get(hash); return s && s.expiresAt > now && !s.revokedAt ? s : null; },
    async revokeSession(hash, now) { const s = sessions.get(hash); if (s) s.revokedAt = now; },
    async revokeAllSessions(userId, now) { let count=0; for (const s of sessions.values()) if (s.id === userId && !s.revokedAt) { s.revokedAt=now; count++; } return count; }
  };
  let now = 1000;
  const auth = createAuthService({ repository: repo, clock: () => now });
  const registered = await auth.register({ email: 'USER@example.com', password: 'StrongPassword123' });
  assert.equal(registered.ok, true);
  assert.equal('passwordHash' in registered.user, false);
  assert.equal((await auth.register({ email: 'user@example.com', password: 'StrongPassword123' })).code, 'ACCOUNT_EXISTS');
  const login = await auth.login({ email: 'user@example.com', password: 'StrongPassword123' });
  assert.equal(login.ok, true);
  assert.equal((await auth.authenticate(login.token)).id, 'u-1');
  assert.equal(await auth.logout(login.token), true);
  assert.equal(await auth.authenticate(login.token), null);
});
test('unknown accounts and wrong passwords have identical public error', async () => {
  const auth = createAuthService({ repository: { async findUserByEmail() { return null; } } });
  const result = await auth.login({ email: 'nobody@example.com', password: 'Anything123456' });
  assert.deepEqual(result, { ok: false, code: 'INVALID_CREDENTIALS' });
});

test('login rate limiter counts failures per email and source and resets after success', async () => {
  const { createLoginRateLimiter } = await import('../src/security/login-rate-limiter.js');
  let now = 0;
  const limiter = createLoginRateLimiter({ clock: () => now, windowMs: 60_000, maxAttempts: 2 });
  const first = limiter.check('user@example.com', 'ip-a');
  assert.equal(first.allowed, true);
  limiter.recordFailure(first.key);
  const second = limiter.check('user@example.com', 'ip-a');
  limiter.recordFailure(second.key);
  assert.equal(limiter.check('user@example.com', 'ip-a').allowed, false);
  assert.equal(limiter.check('user@example.com', 'ip-b').allowed, true);
  limiter.reset(second.key);
  assert.equal(limiter.check('user@example.com', 'ip-a').allowed, true);
  now = 60_001;
  assert.equal(limiter.check('user@example.com', 'ip-a').allowed, true);
});

test('auth service applies bounded login failures without revealing account existence', async () => {
  const { createLoginRateLimiter } = await import('../src/security/login-rate-limiter.js');
  const limiter = createLoginRateLimiter({ maxAttempts: 2 });
  const auth = createAuthService({ repository: { async findUserByEmail() { return null; } }, loginLimiter: limiter });
  assert.deepEqual(await auth.login({ email: 'nobody@example.com', password: 'BadPassword123', throttleKey: 'ip-a' }), { ok: false, code: 'INVALID_CREDENTIALS' });
  assert.deepEqual(await auth.login({ email: 'nobody@example.com', password: 'BadPassword123', throttleKey: 'ip-a' }), { ok: false, code: 'INVALID_CREDENTIALS' });
  const limited = await auth.login({ email: 'nobody@example.com', password: 'BadPassword123', throttleKey: 'ip-a' });
  assert.equal(limited.code, 'RATE_LIMITED');
  assert.ok(limited.retryAfterSeconds > 0);
});

test('session inventory exposes only active metadata and supports owner-scoped device revocation', async () => {
  const { createMemoryRepository } = await import('../src/repositories/memory-repository.js');
  const repository = createMemoryRepository();
  const auth = createAuthService({ repository });
  await auth.register({ email:'devices@example.test', password:'StrongPassword123' });
  const first = await auth.login({ email:'devices@example.test', password:'StrongPassword123' });
  const second = await auth.login({ email:'devices@example.test', password:'StrongPassword123' });
  const sessions = await auth.listSessions('usr_1');
  assert.equal(sessions.length, 2);
  assert.ok(sessions.every(s => s.id && s.createdAt && s.expiresAt));
  assert.equal(JSON.stringify(sessions).includes(first.token), false);
  assert.equal(await auth.revokeDeviceSession('usr_1', sessions[0].id), true);
  assert.equal((await auth.listSessions('usr_1')).length, 1);
  assert.equal(await auth.revokeDeviceSession('some-other-user', sessions[1].id), false);
  const stillActive = [await auth.authenticate(first.token), await auth.authenticate(second.token)].filter(Boolean);
  assert.equal(stillActive.length, 1);
});

test('password change verifies current password and revokes all existing sessions', async () => {
  const { createMemoryRepository } = await import('../src/repositories/memory-repository.js');
  const repository = createMemoryRepository();
  const auth = createAuthService({ repository });
  await auth.register({ email:'password-change@example.test', password:'OldStrongPassword123' });
  const login = await auth.login({ email:'password-change@example.test', password:'OldStrongPassword123' });
  assert.equal((await auth.changePassword({ userId:'usr_1', currentPassword:'WrongPassword123', newPassword:'NewStrongPassword456' })).code, 'INVALID_CREDENTIALS');
  assert.equal((await auth.authenticate(login.token)).id, 'usr_1');
  assert.deepEqual(await auth.changePassword({ userId:'usr_1', currentPassword:'OldStrongPassword123', newPassword:'NewStrongPassword456' }), { ok:true });
  assert.equal(await auth.authenticate(login.token), null);
  assert.equal((await auth.login({ email:'password-change@example.test', password:'OldStrongPassword123' })).ok, false);
  assert.equal((await auth.login({ email:'password-change@example.test', password:'NewStrongPassword456' })).ok, true);
});

test('simultaneous password changes cannot overwrite each other after stale verification', async () => {
  const { createMemoryRepository } = await import('../src/repositories/memory-repository.js');
  const repository = createMemoryRepository();
  const auth = createAuthService({ repository });
  await auth.register({ email:'password-race@example.test', password:'OriginalStrongPassword123' });
  const outcomes = await Promise.all([
    auth.changePassword({ userId:'usr_1', currentPassword:'OriginalStrongPassword123', newPassword:'FirstReplacementPassword456' }),
    auth.changePassword({ userId:'usr_1', currentPassword:'OriginalStrongPassword123', newPassword:'SecondReplacementPassword789' })
  ]);
  assert.equal(outcomes.filter(result => result.ok).length, 1);
  assert.equal(outcomes.filter(result => result.code === 'PASSWORD_CHANGE_CONFLICT').length, 1);
  const first = await auth.login({ email:'password-race@example.test', password:'FirstReplacementPassword456' });
  const second = await auth.login({ email:'password-race@example.test', password:'SecondReplacementPassword789' });
  assert.equal(Number(first.ok) + Number(second.ok), 1);
});

test('password change throttles repeated wrong-current-password attempts per account and source', async () => {
  const { createMemoryRepository } = await import('../src/repositories/memory-repository.js');
  const { createLoginRateLimiter } = await import('../src/security/login-rate-limiter.js');
  const repository = createMemoryRepository();
  const limiter = createLoginRateLimiter({ maxAttempts: 2, windowMs: 60_000 });
  const auth = createAuthService({ repository, passwordChangeLimiter: limiter });
  await auth.register({ email:'password-throttle@example.test', password:'OriginalStrongPassword123' });
  const first = await auth.changePassword({ userId:'usr_1', currentPassword:'WrongPassword123', newPassword:'ReplacementPassword456', throttleKey:'ip-a' });
  const second = await auth.changePassword({ userId:'usr_1', currentPassword:'WrongPassword123', newPassword:'ReplacementPassword456', throttleKey:'ip-a' });
  assert.equal(first.code, 'INVALID_CREDENTIALS');
  assert.equal(second.code, 'INVALID_CREDENTIALS');
  const limited = await auth.changePassword({ userId:'usr_1', currentPassword:'OriginalStrongPassword123', newPassword:'ReplacementPassword456', throttleKey:'ip-a' });
  assert.equal(limited.code, 'RATE_LIMITED');
  assert.ok(limited.retryAfterSeconds > 0);
  const otherSource = await auth.changePassword({ userId:'usr_1', currentPassword:'OriginalStrongPassword123', newPassword:'ReplacementPassword456', throttleKey:'ip-b' });
  assert.deepEqual(otherSource, { ok:true });
});


test('password change enforces an account-wide limit across different network sources', async () => {
  const { createMemoryRepository } = await import('../src/repositories/memory-repository.js');
  const { createLoginRateLimiter } = await import('../src/security/login-rate-limiter.js');
  const repository = createMemoryRepository();
  const auth = createAuthService({ repository, passwordChangeLimiter:createLoginRateLimiter({ maxAttempts:20 }), passwordChangeAccountLimiter:createLoginRateLimiter({ maxAttempts:2 }) });
  await auth.register({ email:'password-account-throttle@example.test', password:'OriginalStrongPassword123' });
  const first = await auth.changePassword({ userId:'usr_1', currentPassword:'WrongPassword123', newPassword:'ReplacementPassword456', throttleKey:'ip-a' });
  const second = await auth.changePassword({ userId:'usr_1', currentPassword:'WrongPassword123', newPassword:'ReplacementPassword456', throttleKey:'ip-b' });
  assert.equal(first.code, 'INVALID_CREDENTIALS');
  assert.equal(second.code, 'INVALID_CREDENTIALS');
  const third = await auth.changePassword({ userId:'usr_1', currentPassword:'OriginalStrongPassword123', newPassword:'ReplacementPassword456', throttleKey:'ip-c' });
  assert.equal(third.code, 'RATE_LIMITED');
  assert.ok(third.retryAfterSeconds > 0);
});
