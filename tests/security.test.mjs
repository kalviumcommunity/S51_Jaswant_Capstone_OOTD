import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

import {
  hashPassword,
  verifyPassword,
  isHashedPassword,
  createInvalidatedPasswordSentinel,
  generateOpaqueToken,
  hashToken,
  SCRYPT_N,
  SCRYPT_R,
  SCRYPT_P,
} from '../lib/security/password.js';
import { checkSameOrigin } from '../lib/security/csrfCore.js';

import {
  isValidEmail,
  normalizeEmail,
  validatePasswordStrength,
  validateRegisterInput,
  validateLoginInput,
  validateWardrobeItemInput,
  validateOutfitInput,
  isSafeImageUrl,
  isValidObjectId,
  validateAiImagePayload,
  validateChatMessages,
} from '../lib/security/validation.js';

import { checkRateLimit, RATE_LIMITS, resetRateLimitStore } from '../lib/security/rateLimitCore.js';
import {
  buildPasswordResetUrl,
  buildPasswordResetEmailPayload,
  sendPasswordResetEmail,
} from '../lib/email/brevo.js';

const ROOT = process.cwd();

function walkFiles(dir, exts = ['.js', '.jsx', '.mjs', '.cjs']) {
  const out = [];
  if (!fs.existsSync(dir)) return out;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (['node_modules', '.next', '.git', 'dist'].includes(entry.name)) continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      out.push(...walkFiles(full, exts));
    } else if (exts.some((e) => entry.name.endsWith(e))) {
      out.push(full);
    }
  }
  return out;
}

test('password hashing uses OWASP scrypt parameters and verifies securely', async () => {
  const hash1 = await hashPassword('StrongPass123!');
  const hash2 = await hashPassword('StrongPass123!');

  assert.equal(SCRYPT_N, 65536);
  assert.equal(SCRYPT_R, 8);
  assert.equal(SCRYPT_P, 2);
  assert.ok(isHashedPassword(hash1));
  assert.ok(hash1.startsWith('scrypt$65536$8$2$'));
  assert.notEqual(hash1, hash2, 'each hash must use a unique random salt');
  assert.equal(await verifyPassword('StrongPass123!', hash1), true);
  assert.equal(await verifyPassword('WrongPass123!', hash1), false);
});

test('CSRF same-origin validation blocks cross-site mutations and allows same-origin', () => {
  assert.equal(checkSameOrigin({ method: 'GET', headers: { origin: 'https://evil.example', host: 'ootd.app' } }).allowed, true);
  assert.equal(checkSameOrigin({ method: 'POST', headers: { origin: 'https://ootd.app', host: 'ootd.app' } }).allowed, true);
  assert.equal(checkSameOrigin({ method: 'POST', headers: { origin: 'https://ootd.app', 'x-forwarded-host': 'ootd.app', host: 'internal:3000' } }).allowed, true);
  assert.equal(checkSameOrigin({ method: 'POST', headers: { origin: 'https://evil.example', host: 'ootd.app' } }).allowed, false);
  assert.equal(checkSameOrigin({ method: 'DELETE', headers: { origin: 'null', host: 'ootd.app' } }).allowed, false);
  assert.equal(checkSameOrigin({ method: 'POST', headers: { 'sec-fetch-site': 'cross-site', host: 'ootd.app' } }).allowed, false);
  assert.equal(checkSameOrigin({ method: 'POST', headers: { referer: 'https://evil.example/attack', host: 'ootd.app' } }).allowed, false);
  assert.equal(checkSameOrigin({ method: 'POST', headers: { referer: 'https://ootd.app/wardrobe', host: 'ootd.app' } }).allowed, true);
});

test('legacy plaintext passwords and invalidated sentinels are always rejected', async () => {
  assert.equal(isHashedPassword('plaintext123'), false);
  assert.equal(await verifyPassword('plaintext123', 'plaintext123'), false);

  const sentinel = createInvalidatedPasswordSentinel();
  assert.ok(sentinel.startsWith('!INVALIDATED!'));
  assert.equal(isHashedPassword(sentinel), false);
  assert.equal(await verifyPassword(sentinel, sentinel), false);
});

test('opaque tokens have high entropy and deterministic SHA-256 hashes', () => {
  const a = generateOpaqueToken(32);
  const b = generateOpaqueToken(32);
  assert.notEqual(a.token, b.token);
  assert.notEqual(a.tokenHash, b.tokenHash);
  assert.equal(hashToken(a.token), a.tokenHash);
  assert.equal(a.tokenHash.length, 64);
});

test('auth and resource input validators reject unsafe or malformed payloads', () => {
  assert.equal(normalizeEmail('  TestUser@Example.COM '), 'testuser@example.com');
  assert.equal(isValidEmail('bad-email'), false);
  assert.equal(isValidEmail('user@example.com'), true);

  assert.equal(validatePasswordStrength('short1').valid, false);
  assert.equal(validatePasswordStrength('onlyletterslong').valid, false);
  assert.equal(validatePasswordStrength('123456789012').valid, false);
  assert.equal(validatePasswordStrength('ValidPass99').valid, true);

  assert.equal(validateRegisterInput({ name: 'A', email: 'a@b.co', password: 'ValidPass99' }).valid, false);
  assert.equal(validateRegisterInput({ name: 'Jaswant', email: 'a@b.co', password: 'ValidPass99' }).valid, true);
  assert.equal(validateLoginInput({ email: 'a@b.co', password: '' }).valid, false);

  assert.equal(isSafeImageUrl('javascript:alert(1)'), false);
  assert.equal(isSafeImageUrl('data:text/html,<script>alert(1)</script>'), false);
  assert.equal(isSafeImageUrl('/assets/../../.env'), false);
  assert.equal(isSafeImageUrl('/assets/pic1.jpg'), true);
  assert.equal(isSafeImageUrl('https://images.unsplash.com/photo-123'), true);

  assert.equal(isValidObjectId('not-an-id'), false);
  assert.equal(isValidObjectId('507f1f77bcf86cd799439011'), true);

  const wardrobe = validateWardrobeItemInput({
    name: 'Navy Shirt',
    category: 'Top',
    userId: 'attacker-id',
    colorHex: 'not-hex',
  });
  assert.equal(wardrobe.valid, true);
  assert.equal('userId' in wardrobe.data, false, 'must strip client-supplied userId');
  assert.equal(wardrobe.data.colorHex, '#1f2937');

  const outfit = validateOutfitInput(
    {
      title: 'Evening Suit',
      description: 'Sharp charcoal evening suit ensemble',
      occasion: 'Office',
      imageUrl: '/assets/pic1.jpg',
      ownerId: 'attacker-id',
      likesCount: 99999,
    },
    { id: 'owner-123', name: 'Jaswant', avatar: '/assets/logo.png' }
  );
  assert.equal(outfit.valid, true);
  assert.equal(outfit.data.ownerId, 'owner-123');
  assert.equal(outfit.data.likesCount, 0);

  assert.equal(validateAiImagePayload('abc', 'image/svg+xml').valid, false);
  assert.equal(validateAiImagePayload('a'.repeat(6_000_000), 'image/jpeg').valid, false);
  assert.equal(validateAiImagePayload('abc', 'image/jpeg').valid, true);
  assert.equal(validateChatMessages([]).valid, false);
  assert.equal(validateChatMessages([{ role: 'user', content: 'Hello' }]).valid, true);
});

test('rate limiter enforces per-key request limits', () => {
  resetRateLimitStore();
  const policy = { limit: 3, windowMs: 60_000 };
  assert.equal(checkRateLimit('test:ip1', policy).allowed, true);
  assert.equal(checkRateLimit('test:ip1', policy).allowed, true);
  assert.equal(checkRateLimit('test:ip1', policy).allowed, true);
  const blocked = checkRateLimit('test:ip1', policy);
  assert.equal(blocked.allowed, false);
  assert.equal(blocked.remaining, 0);
  assert.ok(blocked.retryAfterSec >= 1);

  assert.equal(checkRateLimit('test:ip2', policy).allowed, true, 'different clients are isolated');

  // Verify stricter public AI quota tiers exist
  assert.equal(RATE_LIMITS.AI_ANON_IP.limit, 5);
  assert.equal(RATE_LIMITS.AI_ANON_GLOBAL.limit, 30);
  resetRateLimitStore();
});

test('Brevo password reset email service enforces HTTPS, escapes HTML, and handles failures safely', async () => {
  // Production must reject missing or http:// APP_URL (prevents Host-header poisoning)
  assert.throws(() => buildPasswordResetUrl({ email: 'a@b.co', token: 'tok123', appUrl: '', isProduction: true }));
  assert.throws(() => buildPasswordResetUrl({ email: 'a@b.co', token: 'tok123', appUrl: 'http://insecure.example', isProduction: true }));

  const prodUrl = buildPasswordResetUrl({
    email: 'user+1@example.com',
    token: 'abc_123',
    appUrl: 'https://ootd.example.com',
    isProduction: true,
  });
  assert.ok(prodUrl.startsWith('https://ootd.example.com/reset-password?'));
  assert.ok(prodUrl.includes('email=user%2B1%40example.com'));
  assert.ok(prodUrl.includes('token=abc_123'));

  // HTML escaping prevents XSS inside email templates
  const payload = buildPasswordResetEmailPayload({
    senderEmail: 'noreply@ootd.example.com',
    senderName: 'OOTD',
    toEmail: 'u@example.com',
    toName: '<script>alert(1)</script>',
    resetUrl: prodUrl,
  });
  assert.ok(!payload.htmlContent.includes('<script>'));
  assert.ok(payload.htmlContent.includes('&lt;script&gt;'));
  assert.ok(payload.textContent.includes(prodUrl));

  // Gracefully reports not_configured when env vars missing
  const unconf = await sendPasswordResetEmail({
    toEmail: 'u@example.com',
    toName: 'User',
    resetToken: 'tok12345678901234567890',
    env: {},
  });
  assert.deepEqual(unconf, { sent: false, reason: 'not_configured' });

  // Sends HTTPS request with api-key header (never query param)
  let capturedUrl = '';
  let capturedOptions = null;
  const okSend = await sendPasswordResetEmail({
    toEmail: 'u@example.com',
    toName: 'Test User',
    resetToken: 'tok12345678901234567890',
    env: {
      NODE_ENV: 'production',
      BREVO_API_KEY: 'xkeysib-test-placeholder-not-real',
      BREVO_SENDER_EMAIL: 'noreply@ootd.example.com',
      BREVO_SENDER_NAME: 'OOTD',
      APP_URL: 'https://ootd.example.com',
    },
    fetchImpl: async (url, opts) => {
      capturedUrl = url;
      capturedOptions = opts;
      return {
        ok: true,
        status: 201,
        json: async () => ({ messageId: '<msg-test-1>' }),
      };
    },
  });
  assert.deepEqual(okSend, { sent: true, messageId: '<msg-test-1>' });
  assert.equal(capturedUrl, 'https://api.brevo.com/v3/smtp/email');
  assert.equal(capturedOptions.headers['api-key'], 'xkeysib-test-placeholder-not-real');
  assert.ok(!capturedUrl.includes('xkeysib'));

  // Failure returns sanitized reason code without leaking response text or key
  const failSend = await sendPasswordResetEmail({
    toEmail: 'u@example.com',
    toName: 'Test User',
    resetToken: 'tok12345678901234567890',
    env: {
      NODE_ENV: 'production',
      BREVO_API_KEY: 'xkeysib-test-placeholder-not-real',
      BREVO_SENDER_EMAIL: 'noreply@ootd.example.com',
      APP_URL: 'https://ootd.example.com',
    },
    fetchImpl: async () => ({ ok: false, status: 401 }),
  });
  assert.deepEqual(failSend, { sent: false, reason: 'http_401' });
});

test('static security regression checks pass across repository source files', () => {
  const activeFiles = [
    ...walkFiles(path.join(ROOT, 'app')),
    ...walkFiles(path.join(ROOT, 'components')),
    ...walkFiles(path.join(ROOT, 'lib')),
  ];
  const allClientFiles = walkFiles(path.join(ROOT, 'client', 'src'));

  for (const file of activeFiles) {
    const src = fs.readFileSync(file, 'utf8');
    const rel = path.relative(ROOT, file);
    assert.ok(!src.includes('NEXT_PUBLIC_UNSPLASH_ACCESS_KEY'), `NEXT_PUBLIC Unsplash key found in ${rel}`);
    assert.ok(!src.includes('UNSPLASH_SECRET_KEY'), `UNSPLASH_SECRET_KEY found in ${rel}`);
    assert.ok(!src.includes('x-gemini-key'), `x-gemini-key forwarding found in ${rel}`);
    assert.ok(!/sessionStorage\.(setItem|getItem)\(['"]ootd_gemini_key['"]/.test(src), `ootd_gemini_key session storage read/write found in ${rel}`);
    assert.ok(!src.includes('Fallback demo auth'), `Demo auth bypass found in ${rel}`);
    assert.ok(!/user\.password\s*===\s*password/.test(src), `Plaintext password compare found in ${rel}`);
    assert.ok(!/localStorage\.setItem\(['"]ootd_user['"]/.test(src), `localStorage auth spoofing found in ${rel}`);
    assert.ok(!/generateContent\?key=/.test(src), `API key in URL query string found in ${rel}`);
  }

  for (const file of [...activeFiles, ...allClientFiles]) {
    const src = fs.readFileSync(file, 'utf8');
    const rel = path.relative(ROOT, file);
    const consoleCalls = [...src.matchAll(/console\.(?:log|info|warn|error|debug)\s*\(([^;]*)\)/g)];
    for (const m of consoleCalls) {
      const noInterpolatedStrings = m[1]
        .replace(/`(?:\\.|[^`\\])*`/g, (tpl) => {
          const exprs = [...tpl.matchAll(/\$\{([^}]*)\}/g)].map((e) => e[1]);
          return exprs.join(' ');
        })
        .replace(/(['"])(?:\\.|(?!\1).)*\1/g, '');
      assert.ok(!/\b(password|newPassword|plainPassword|pwd)\b/i.test(noInterpolatedStrings), `Password logging found in ${rel}`);
    }
  }

  for (const protectedRoute of [
    'app/api/wardrobe/route.js',
    'app/api/outfits/route.js',
    'app/api/outfits/[id]/route.js',
    'app/api/ai/wardrobe-architect/route.js',
    'app/api/ai/auto-tag/route.js',
  ]) {
    const src = fs.readFileSync(path.join(ROOT, protectedRoute), 'utf8');
    assert.ok(src.includes('requireAuth'), `${protectedRoute} must call requireAuth`);
  }

  // CSRF checks enforced on session guard, auth mutations, and public AI endpoints
  assert.ok(fs.readFileSync(path.join(ROOT, 'lib/security/session.js'), 'utf8').includes('verifySameOrigin'));
  for (const csrfRoute of [
    'app/api/auth/login/route.js',
    'app/api/auth/register/route.js',
    'app/api/auth/logout/route.js',
    'app/api/auth/request-reset/route.js',
    'app/api/auth/reset-password/route.js',
    'app/api/ai/analyze-outfit/route.js',
    'app/api/ai/chat/route.js',
    'app/api/ai/semantic-search/route.js',
    'app/api/ai/style-recommend/route.js',
  ]) {
    const src = fs.readFileSync(path.join(ROOT, csrfRoute), 'utf8');
    assert.ok(src.includes('verifySameOrigin'), `${csrfRoute} must enforce verifySameOrigin`);
  }

  // Password reset request route must never return raw reset token or log tokens/emails/API keys
  const resetReqSrc = fs.readFileSync(path.join(ROOT, 'app/api/auth/request-reset/route.js'), 'utf8');
  assert.ok(!/token\s*:/.test(resetReqSrc), 'request-reset must never expose token in JSON response');
  const resetLogs = [...resetReqSrc.matchAll(/console\.(?:log|info|warn|error)\s*\(([^;]*)\)/g)];
  for (const m of resetLogs) {
    const exprsOnly = m[1]
      .replace(/`(?:\\.|[^`\\])*`/g, (tpl) => [...tpl.matchAll(/\$\{([^}]*)\}/g)].map((e) => e[1]).join(' '))
      .replace(/(['"])(?:\\.|(?!\1).)*\1/g, '');
    assert.ok(!/\b(token|tokenHash|email|apiKey)\b/i.test(exprsOnly), 'request-reset must never log tokens, emails, or API keys');
  }
  assert.ok(!/NEXT_PUBLIC_BREVO/.test(fs.readFileSync(path.join(ROOT, 'lib/email/brevo.js'), 'utf8')), 'Brevo key must never use NEXT_PUBLIC_ prefix');
});

test('all preset images in CreateOutfitModal and footer routes exist', () => {
  const modalSrc = fs.readFileSync(path.join(ROOT, 'components/CreateOutfitModal.jsx'), 'utf8');
  const assetMatches = [...modalSrc.matchAll(/\/assets\/([A-Za-z0-9_.-]+)/g)].map((m) => m[1]);
  assert.ok(assetMatches.length > 0);
  for (const asset of new Set(assetMatches)) {
    const full = path.join(ROOT, 'public/assets', asset);
    assert.ok(fs.existsSync(full), `Missing public asset: public/assets/${asset}`);
  }

  for (const page of [
    'app/privacy/page.js',
    'app/terms/page.js',
    'app/forgot-password/page.js',
    'app/reset-password/page.js',
    'app/about/page.js',
    'app/explore/page.js',
    'app/login/page.js',
    'app/signup/page.js',
  ]) {
    assert.ok(fs.existsSync(path.join(ROOT, page)), `Missing route page: ${page}`);
  }
});
