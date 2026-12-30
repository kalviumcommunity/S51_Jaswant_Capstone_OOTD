import { NextResponse } from 'next/server';
import { connectToDatabase } from '@/lib/db';
import Session from '@/lib/models/Session';
import User from '@/lib/models/User';
import { generateOpaqueToken, hashToken } from './password';
import { verifySameOrigin } from './csrf';

export const SESSION_COOKIE_NAME = 'ootd_session';
export const SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000; // 7 days

export function getCookieOptions(maxAgeSeconds = Math.floor(SESSION_TTL_MS / 1000)) {
  return {
    name: SESSION_COOKIE_NAME,
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: maxAgeSeconds,
  };
}

export function extractSessionToken(request) {
  if (!request) return null;
  if (typeof request.cookies?.get === 'function') {
    const cookieVal = request.cookies.get(SESSION_COOKIE_NAME)?.value;
    if (cookieVal) return cookieVal;
  }
  const cookieHeader = request.headers?.get?.('cookie') || '';
  if (!cookieHeader) return null;
  const parts = cookieHeader.split(';');
  for (const part of parts) {
    const [k, ...rest] = part.trim().split('=');
    if (k === SESSION_COOKIE_NAME) {
      return decodeURIComponent(rest.join('='));
    }
  }
  return null;
}

export function serializeSafeUser(user) {
  return {
    id: String(user._id),
    name: user.name,
    email: user.email,
    avatar: user.avatar,
    savedOutfits: Array.isArray(user.savedOutfits) ? user.savedOutfits : [],
    likedOutfits: Array.isArray(user.likedOutfits) ? user.likedOutfits : [],
  };
}

export async function createSession(userId, request) {
  const { token, tokenHash } = generateOpaqueToken(32);
  const expiresAt = new Date(Date.now() + SESSION_TTL_MS);
  const userAgent = (request?.headers?.get?.('user-agent') || '').slice(0, 250);

  await Session.create({
    userId,
    tokenHash,
    userAgent,
    expiresAt,
  });

  return { token, expiresAt };
}

export function attachSessionCookie(response, token) {
  response.cookies.set({
    ...getCookieOptions(),
    value: token,
  });
  return response;
}

export function clearSessionCookie(response) {
  response.cookies.set({
    ...getCookieOptions(0),
    value: '',
  });
  return response;
}

export async function revokeSessionFromRequest(request) {
  const token = extractSessionToken(request);
  if (!token) return;
  const tokenHash = hashToken(token);
  if (!tokenHash) return;

  const conn = await connectToDatabase();
  if (!conn) return;

  await Session.updateOne(
    { tokenHash, revokedAt: null },
    { $set: { revokedAt: new Date() } }
  );
}

export async function revokeAllUserSessions(userId) {
  await Session.updateMany(
    { userId, revokedAt: null },
    { $set: { revokedAt: new Date() } }
  );
}

export async function getSessionUser(request) {
  const token = extractSessionToken(request);
  if (!token || token.length < 20) return null;

  const tokenHash = hashToken(token);
  if (!tokenHash) return null;

  const conn = await connectToDatabase();
  if (!conn) return null;

  const session = await Session.findOne({
    tokenHash,
    revokedAt: null,
    expiresAt: { $gt: new Date() },
  }).lean();

  if (!session) return null;

  const user = await User.findById(session.userId)
    .select('name email avatar savedOutfits likedOutfits passwordResetRequired')
    .lean();

  if (!user || user.passwordResetRequired) {
    return null;
  }

  return serializeSafeUser(user);
}

export async function requireAuth(request) {
  const csrfError = verifySameOrigin(request);
  if (csrfError) {
    return { user: null, errorResponse: csrfError };
  }

  const user = await getSessionUser(request);
  if (!user) {
    return {
      user: null,
      errorResponse: NextResponse.json(
        { success: false, error: 'Authentication required' },
        { status: 401 }
      ),
    };
  }
  return { user, errorResponse: null };
}
