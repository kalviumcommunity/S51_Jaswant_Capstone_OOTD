import { NextResponse } from 'next/server';
import { checkRateLimit, RATE_LIMITS, resetRateLimitStore } from './rateLimitCore.js';

export { RATE_LIMITS, checkRateLimit, resetRateLimitStore };

export function getClientIdentifier(request) {
  const forwarded = request?.headers?.get?.('x-forwarded-for');
  if (forwarded) {
    return forwarded.split(',')[0].trim().slice(0, 64);
  }
  const realIp = request?.headers?.get?.('x-real-ip');
  if (realIp) {
    return realIp.trim().slice(0, 64);
  }
  return 'unknown-client';
}

function tooManyRequests(result, message = 'Too many requests. Please try again later.') {
  return NextResponse.json(
    { success: false, error: message },
    {
      status: 429,
      headers: {
        'Retry-After': String(result.retryAfterSec),
        'X-RateLimit-Limit': String(result.limit),
        'X-RateLimit-Remaining': String(result.remaining),
        'X-RateLimit-Reset': String(Math.ceil(result.resetAt / 1000)),
      },
    }
  );
}

export function enforceRateLimit(request, bucketName, policy, extraKey = '') {
  const clientId = getClientIdentifier(request);
  const compositeKey = `${bucketName}:${clientId}${extraKey ? `:${extraKey}` : ''}`;
  const result = checkRateLimit(compositeKey, policy);

  if (result.allowed) {
    return null;
  }

  return tooManyRequests(result);
}

/**
 * Protects public AI endpoints against quota & billing abuse.
 * Authenticated users receive a higher per-user quota; anonymous callers face
 * both a tighter per-IP cap and a global hourly anonymous budget cap.
 */
export function enforceAiQuota(request, bucketName, user = null) {
  if (user?.id) {
    return enforceRateLimit(request, `${bucketName}:auth`, RATE_LIMITS.AI, user.id);
  }

  const perIpRes = enforceRateLimit(request, `${bucketName}:anon`, RATE_LIMITS.AI_ANON_IP);
  if (perIpRes) return perIpRes;

  const globalResult = checkRateLimit('ai:anon:global-hourly', RATE_LIMITS.AI_ANON_GLOBAL);
  if (!globalResult.allowed) {
    return tooManyRequests(
      globalResult,
      'Public AI quota reached. Please sign in or try again later.'
    );
  }

  return null;
}
