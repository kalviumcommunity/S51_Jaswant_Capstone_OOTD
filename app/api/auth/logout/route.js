import { NextResponse } from 'next/server';
import { verifySameOrigin } from '@/lib/security/csrf';
import { clearSessionCookie, revokeSessionFromRequest } from '@/lib/security/session';

export async function POST(request) {
  const csrfError = verifySameOrigin(request);
  if (csrfError) return csrfError;

  try {
    await revokeSessionFromRequest(request);
  } catch (err) {
    console.error('Logout error:', err.message);
  }
  const response = NextResponse.json({ success: true });
  return clearSessionCookie(response);
}
