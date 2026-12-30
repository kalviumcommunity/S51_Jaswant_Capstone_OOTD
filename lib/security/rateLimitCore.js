const MAX_STORE_SIZE = 10_000;
const store = globalThis.__ootdRateLimitStore || new Map();
globalThis.__ootdRateLimitStore = store;

export const RATE_LIMITS = {
  AUTH_LOGIN: { limit: 10, windowMs: 15 * 60 * 1000 },
  AUTH_REGISTER: { limit: 5, windowMs: 15 * 60 * 1000 },
  AUTH_RESET: { limit: 5, windowMs: 15 * 60 * 1000 },
  AI: { limit: 20, windowMs: 60 * 1000 },
  AI_ANON_IP: { limit: 5, windowMs: 5 * 60 * 1000 },
  AI_ANON_GLOBAL: { limit: 30, windowMs: 60 * 60 * 1000 },
  MUTATION: { limit: 30, windowMs: 60 * 1000 },
};

function pruneExpired(now) {
  for (const [key, entry] of store.entries()) {
    if (entry.resetAt <= now) {
      store.delete(key);
    }
  }
  if (store.size > MAX_STORE_SIZE) {
    const excess = store.size - MAX_STORE_SIZE;
    const keys = store.keys();
    for (let i = 0; i < excess; i++) {
      const k = keys.next().value;
      if (k === undefined) break;
      store.delete(k);
    }
  }
}

export function checkRateLimit(key, { limit, windowMs }) {
  const now = Date.now();
  if (store.size > 1000) {
    pruneExpired(now);
  }

  let entry = store.get(key);
  if (!entry || entry.resetAt <= now) {
    entry = { count: 0, resetAt: now + windowMs };
    store.set(key, entry);
  }

  entry.count += 1;
  const remaining = Math.max(0, limit - entry.count);
  const allowed = entry.count <= limit;
  const retryAfterSec = Math.max(1, Math.ceil((entry.resetAt - now) / 1000));

  return {
    allowed,
    limit,
    remaining,
    resetAt: entry.resetAt,
    retryAfterSec,
  };
}

export function resetRateLimitStore() {
  store.clear();
}
