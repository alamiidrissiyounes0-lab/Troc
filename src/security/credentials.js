import { randomBytes, scrypt as scryptCallback, timingSafeEqual, createHash } from 'node:crypto';
import { promisify } from 'node:util';
const scrypt = promisify(scryptCallback);
const KEY_LENGTH = 64;
const SCRYPT_OPTIONS = { N: 16384, r: 8, p: 1, maxmem: 64 * 1024 * 1024 };

export function normalizeEmail(value) {
  if (typeof value !== 'string') return null;
  const email = value.trim().toLowerCase();
  if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return null;
  return email;
}

export function validatePassword(password) {
  if (typeof password !== 'string' || password.length < 12 || password.length > 128) {
    return { valid: false, code: 'PASSWORD_POLICY' };
  }
  if (!/[a-z]/.test(password) || !/[A-Z]/.test(password) || !/[0-9]/.test(password)) {
    return { valid: false, code: 'PASSWORD_POLICY' };
  }
  return { valid: true };
}

export async function hashPassword(password) {
  const policy = validatePassword(password);
  if (!policy.valid) throw new Error(policy.code);
  const salt = randomBytes(16);
  const derived = await scrypt(password, salt, KEY_LENGTH, SCRYPT_OPTIONS);
  return `scrypt$${SCRYPT_OPTIONS.N}$${SCRYPT_OPTIONS.r}$${SCRYPT_OPTIONS.p}$${salt.toString('base64url')}$${Buffer.from(derived).toString('base64url')}`;
}

export async function verifyPassword(password, encoded) {
  if (typeof password !== 'string' || typeof encoded !== 'string') return false;
  const parts = encoded.split('$');
  if (parts.length !== 6 || parts[0] !== 'scrypt') return false;
  const [, n, r, p, saltText, keyText] = parts;
  if (Number(n) !== SCRYPT_OPTIONS.N || Number(r) !== SCRYPT_OPTIONS.r || Number(p) !== SCRYPT_OPTIONS.p) return false;
  try {
    const expected = Buffer.from(keyText, 'base64url');
    const actual = Buffer.from(await scrypt(password, Buffer.from(saltText, 'base64url'), expected.length, SCRYPT_OPTIONS));
    return expected.length === actual.length && timingSafeEqual(expected, actual);
  } catch { return false; }
}

export function createSessionToken() { return randomBytes(32).toString('base64url'); }
export function digestSessionToken(token) {
  if (typeof token !== 'string' || token.length < 32 || token.length > 128) throw new Error('INVALID_SESSION_TOKEN');
  return createHash('sha256').update(token).digest('hex');
}

export function sessionExpiry(now = Date.now(), durationMs = 7 * 24 * 60 * 60 * 1000) {
  return new Date(now + durationMs);
}
