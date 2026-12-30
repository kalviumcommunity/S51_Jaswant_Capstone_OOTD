import { NextResponse } from 'next/server';
import { getSessionUser } from '@/lib/security/session';

export const dynamic = 'force-dynamic';

export async function GET(request) {
  try {
    const user = await getSessionUser(request);
    if (!user) {
      return NextResponse.json({ success: true, authenticated: false, user: null });
    }
    return NextResponse.json({ success: true, authenticated: true, user });
  } catch (err) {
    console.error('Session check error:', err.message);
    return NextResponse.json({ success: true, authenticated: false, user: null });
  }
}
