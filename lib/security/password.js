import crypto from 'node:crypto';
import { promisify } from 'node:util';

const scryptAsync = promisify(crypto.scrypt);

// OWASP Password Storage Cheat Sheet recommended scrypt tier (64 MiB memory, N=2^16, r=8, p=2).
// Equivalent security margin to N=2^17, r=8, p=1 while fitting comfortably in serverless RAM limits.
export const SCRYPT_N = 65536;
export const SCRYPT_R = 8;
export const SCRYPT_P = 2;
const KEY_LENGTH = 64;
const SALT_BYTES = 16;
const MAX_PASSWORD_LENGTH = 128;
const MAX_SCRYPT_MEMORY_BYTES = 256 * 1024 * 1024; // 256 MiB hard cap

// Strict format: scrypt$<N>$<r>$<p>$<hexSalt>$<hexDerivedKey>
const HASH_FORMAT_REGEX = /^scrypt\$(\d+)\$(\d+)\$(\d+)\$([a-f0-9]+)\$([a-f0-9]+)$/;

function computeMaxMem(N, r) {
  const required = 128 * N * r;
  if (required > MAX_SCRYPT_MEMORY_BYTES) {
    return null;
  }
  return Math.min(MAX_SCRYPT_MEMORY_BYTES, Math.max(64 * 1024 * 1024, required * 2));
}

export function isHashedPassword(stored) {
  if (typeof stored !== 'string') return false;
  return HASH_FORMAT_REGEX.test(stored);
}

export async function hashPassword(plainPassword) {
  if (typeof plainPassword !== 'string' || plainPassword.length === 0) {
    throw new Error('Password must be a non-empty string');
  }
  if (plainPassword.length > MAX_PASSWORD_LENGTH) {
    throw new Error('Password exceeds maximum allowed length');
  }

  const maxmem = computeMaxMem(SCRYPT_N, SCRYPT_R);
  if (!maxmem) {
    throw new Error('scrypt parameters exceed allowed memory ceiling');
  }

  const salt = crypto.randomBytes(SALT_BYTES);
  const derivedKey = await scryptAsync(plainPassword, salt, KEY_LENGTH, {
    N: SCRYPT_N,
    r: SCRYPT_R,
    p: SCRYPT_P,
    maxmem,
  });

  return `scrypt$${SCRYPT_N}$${SCRYPT_R}$${SCRYPT_P}$${salt.toString('hex')}$${derivedKey.toString('hex')}`;
}

/**
 * Verifies a plaintext password against a stored scrypt hash using constant-time comparison.
 * NEVER accepts or compares plaintext passwords.
 */
export async function verifyPassword(plainPassword, storedHash) {
  if (typeof plainPassword !== 'string' || plainPassword.length === 0) return false;
  if (plainPassword.length > MAX_PASSWORD_LENGTH) return false;
  if (!isHashedPassword(storedHash)) return false;

  const match = storedHash.match(HASH_FORMAT_REGEX);
  if (!match) return false;

  const N = Number(match[1]);
  const r = Number(match[2]);
  const p = Number(match[3]);
  const salt = Buffer.from(match[4], 'hex');
  const expectedKey = Buffer.from(match[5], 'hex');

  // Must be a power of 2 within safe bounds
  if (!Number.isSafeInteger(N) || N < 1024 || N > 1048576 || (N & (N - 1)) !== 0) return false;
  if (!Number.isSafeInteger(r) || r < 1 || r > 32) return false;
  if (!Number.isSafeInteger(p) || p < 1 || p > 16) return false;
  if (salt.length < 8 || expectedKey.length < 32) return false;

  const maxmem = computeMaxMem(N, r);
  if (!maxmem) return false;

  const derivedKey = await scryptAsync(plainPassword, salt, expectedKey.length, { N, r, p, maxmem });
  if (derivedKey.length !== expectedKey.length) return false;

  return crypto.timingSafeEqual(derivedKey, expectedKey);
}

/**
 * Generates an unusable sentinel string to invalidate legacy plaintext passwords
 * while preserving the user record and non-auth profile data.
 */
export function createInvalidatedPasswordSentinel() {
  return `!INVALIDATED!${crypto.randomBytes(24).toString('hex')}`;
}

/**
 * Generates a high-entropy single-use token and its SHA-256 hash for server storage.
 */
export function generateOpaqueToken(byteLength = 32) {
  const token = crypto.randomBytes(byteLength).toString('base64url');
  const tokenHash = hashToken(token);
  return { token, tokenHash };
}

export function hashToken(token) {
  if (typeof token !== 'string' || token.length === 0) return '';
  return crypto.createHash('sha256').update(token).digest('hex');
}
