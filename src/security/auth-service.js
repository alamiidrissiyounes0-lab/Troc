import { normalizeEmail, validatePassword, hashPassword, verifyPassword, createSessionToken, digestSessionToken, sessionExpiry } from './credentials.js';
import { createLoginRateLimiter } from './login-rate-limiter.js';

export function createAuthService({ repository, clock = () => Date.now(), loginLimiter = createLoginRateLimiter({ clock }), passwordChangeLimiter = createLoginRateLimiter({ clock, maxAttempts: 5 }), passwordChangeAccountLimiter = createLoginRateLimiter({ clock, maxAttempts: 10 }) }) {
  if (!repository) throw new Error('AUTH_REPOSITORY_REQUIRED');
  return {
    async register({ email: rawEmail, password }) {
      const email = normalizeEmail(rawEmail);
      if (!email) return { ok: false, code: 'INVALID_EMAIL' };
      const policy = validatePassword(password);
      if (!policy.valid) return { ok: false, code: policy.code };
      const passwordHash = await hashPassword(password);
      try {
        const user = await repository.createUser({ email, passwordHash });
        return { ok: true, user: publicUser(user) };
      } catch (error) {
        if (error.code === 'USER_EXISTS' || error.code === '23505') return { ok: false, code: 'ACCOUNT_EXISTS' };
        throw error;
      }
    },
    async login({ email: rawEmail, password, throttleKey = 'unknown' }) {
      const email = normalizeEmail(rawEmail);
      if (!email || typeof password !== 'string') return { ok: false, code: 'INVALID_CREDENTIALS' };
      const attempt = await loginLimiter.check(email, throttleKey);
      if (!attempt.allowed) return { ok: false, code: 'RATE_LIMITED', retryAfterSeconds: attempt.retryAfterSeconds };
      const user = await repository.findUserByEmail(email);
      // Keep the same outward response for unknown, suspended and incorrect-password accounts.
      if (!user || user.accountStatus !== 'ACTIVE' || !(await verifyPassword(password, user.passwordHash))) {
        await loginLimiter.recordFailure(attempt.key);
        return { ok: false, code: 'INVALID_CREDENTIALS' };
      }
      await loginLimiter.reset(attempt.key);
      const token = createSessionToken();
      const tokenHash = digestSessionToken(token);
      const expiresAt = sessionExpiry(clock());
      await repository.createSession({ userId: user.id, tokenHash, expiresAt });
      return { ok: true, token, expiresAt: expiresAt.toISOString(), user: publicUser(user) };
    },
    async authenticate(token) {
      if (!token) return null;
      let tokenHash;
      try { tokenHash = digestSessionToken(token); } catch { return null; }
      const session = await repository.findActiveSession(tokenHash, new Date(clock()));
      if (!session || session.accountStatus !== 'ACTIVE') return null;
      return { ...publicUser(session), role: session.role ?? 'MEMBER' };
    },
    async changePassword({ userId, currentPassword, newPassword, throttleKey = 'unknown' }) {
      if (!userId || typeof currentPassword !== 'string') return { ok:false, code:'INVALID_CREDENTIALS' };
      // Apply both a per-source and an account-wide limit. The latter prevents
      // attackers from bypassing throttling simply by rotating network addresses.
      const accountAttempt = await passwordChangeAccountLimiter.check(userId, 'account-wide');
      if (!accountAttempt.allowed) return { ok:false, code:'RATE_LIMITED', retryAfterSeconds:accountAttempt.retryAfterSeconds };
      const attempt = await passwordChangeLimiter.check(userId, throttleKey);
      if (!attempt.allowed) return { ok:false, code:'RATE_LIMITED', retryAfterSeconds:attempt.retryAfterSeconds };
      const policy = validatePassword(newPassword);
      if (!policy.valid) return { ok:false, code:policy.code };
      if (typeof repository.findUserById !== 'function' || typeof repository.updatePasswordAndRevokeSessions !== 'function') return { ok:false, code:'PASSWORD_CHANGE_UNAVAILABLE' };
      const user = await repository.findUserById(userId);
      if (!user || user.accountStatus !== 'ACTIVE' || !(await verifyPassword(currentPassword, user.passwordHash))) {
        await passwordChangeLimiter.recordFailure(attempt.key);
        await passwordChangeAccountLimiter.recordFailure(accountAttempt.key);
        return { ok:false, code:'INVALID_CREDENTIALS' };
      }
      const passwordHash = await hashPassword(newPassword);
      const changed = await repository.updatePasswordAndRevokeSessions(userId, passwordHash, user.passwordHash, new Date(clock()));
      if (!changed) { await passwordChangeLimiter.recordFailure(attempt.key); await passwordChangeAccountLimiter.recordFailure(accountAttempt.key); return { ok:false, code:'PASSWORD_CHANGE_CONFLICT' }; }
      await passwordChangeLimiter.reset(attempt.key);
      await passwordChangeAccountLimiter.reset(accountAttempt.key);
      return { ok:true };
    },
    async logout(token) {
      if (!token) return false;
      try { await repository.revokeSession(digestSessionToken(token), new Date(clock())); return true; }
      catch { return false; }
    },
    async listSessions(userId) {
      if (!userId || typeof repository.listUserSessions !== 'function') return null;
      return repository.listUserSessions(userId, new Date(clock()));
    },
    async revokeDeviceSession(userId, sessionId) {
      if (!userId || !sessionId || typeof repository.revokeUserSession !== 'function') return false;
      return repository.revokeUserSession(userId, sessionId, new Date(clock()));
    },
    async logoutAll(userId) {
      if (!userId || typeof repository.revokeAllSessions !== 'function') return false;
      try { await repository.revokeAllSessions(userId, new Date(clock())); return true; }
      catch { return false; }
    }
  };
}
function publicUser(user) {
  return { id: user.id, email: user.email, accountStatus: user.accountStatus };
}
