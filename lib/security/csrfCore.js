const SAFE_METHODS = new Set(['GET', 'HEAD', 'OPTIONS']);

function extractHost(urlString) {
  try {
    return new URL(urlString).host.toLowerCase();
  } catch {
    return null;
  }
}

/**
 * Pure CSRF same-origin validator for state-changing requests.
 * Returns { allowed: true } or { allowed: false, reason: string }.
 */
export function checkSameOrigin({ method = 'GET', headers = {} }) {
  const upperMethod = String(method || 'GET').toUpperCase();
  if (SAFE_METHODS.has(upperMethod)) {
    return { allowed: true };
  }

  const getHeader = (name) => {
    if (typeof headers.get === 'function') return headers.get(name) || '';
    const lower = name.toLowerCase();
    for (const [k, v] of Object.entries(headers)) {
      if (k.toLowerCase() === lower) return String(v || '');
    }
    return '';
  };

  const secFetchSite = getHeader('sec-fetch-site').trim().toLowerCase();
  if (secFetchSite === 'cross-site') {
    return { allowed: false, reason: 'cross-site fetch metadata' };
  }

  const forwardedHost = getHeader('x-forwarded-host').split(',')[0].trim().toLowerCase();
  const hostHeader = (forwardedHost || getHeader('host').trim().toLowerCase());
  const origin = getHeader('origin').trim();
  const referer = getHeader('referer').trim();

  if (origin) {
    if (origin === 'null') {
      return { allowed: false, reason: 'null origin rejected' };
    }
    const originHost = extractHost(origin);
    if (!originHost || !hostHeader || originHost !== hostHeader) {
      return { allowed: false, reason: 'origin host mismatch' };
    }
    return { allowed: true };
  }

  if (referer) {
    const refererHost = extractHost(referer);
    if (!refererHost || !hostHeader || refererHost !== hostHeader) {
      return { allowed: false, reason: 'referer host mismatch' };
    }
    return { allowed: true };
  }

  return { allowed: true };
}
