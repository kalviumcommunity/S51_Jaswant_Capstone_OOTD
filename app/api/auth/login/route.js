import { NextResponse } from 'next/server';
import { connectToDatabase } from '@/lib/db';
import User from '@/lib/models/User';
import {
  createInvalidatedPasswordSentinel,
  isHashedPassword,
  verifyPassword,
} from '@/lib/security/password';
import { validateLoginInput } from '@/lib/security/validation';
import { enforceRateLimit, RATE_LIMITS } from '@/lib/security/rateLimit';
import { verifySameOrigin } from '@/lib/security/csrf';
import {
  attachSessionCookie,
  createSession,
  revokeAllUserSessions,
  serializeSafeUser,
} from '@/lib/security/session';

export async function POST(request) {
  const csrfError = verifySameOrigin(request);
  if (csrfError) return csrfError;

  const rateLimitRes = enforceRateLimit(request, 'auth-login', RATE_LIMITS.AUTH_LOGIN);
  if (rateLimitRes) return rateLimitRes;

  try {
    let body;
    try {
      body = await request.json();
    } catch {
      return NextResponse.json({ success: false, error: 'Invalid JSON request body' }, { status: 400 });
    }

    const validation = validateLoginInput(body);
    if (!validation.valid) {
      return NextResponse.json({ success: false, error: validation.error }, { status: 400 });
    }

    const { email, password } = validation.data;
    const perAccountLimit = enforceRateLimit(request, 'auth-login-acct', RATE_LIMITS.AUTH_LOGIN, email);
    if (perAccountLimit) return perAccountLimit;

    const conn = await connectToDatabase();
    if (!conn) {
      return NextResponse.json(
        { success: false, error: 'Authentication service is temporarily unavailable.' },
        { status: 503 }
      );
    }

    const user = await User.findOne({ email }).select('+password');
    if (!user) {
      return NextResponse.json(
        { success: false, error: 'Invalid email or password.' },
        { status: 401 }
      );
    }

    // Safely invalidate any legacy plaintext / compromised password without deleting the user record
    if (!isHashedPassword(user.password)) {
      if (!user.passwordResetRequired) {
        user.password = createInvalidatedPasswordSentinel();
        user.passwordResetRequired = true;
        user.passwordInvalidatedAt = new Date();
        user.sessionVersion = (user.sessionVersion || 1) + 1;
        await user.save();
        await revokeAllUserSessions(user._id);
      }

      return NextResponse.json(
        {
          success: false,
          code: 'PASSWORD_RESET_REQUIRED',
          error: 'For your security, your legacy password has been invalidated. Please reset your password to continue.',
        },
        { status: 403 }
      );
    }

    if (user.passwordResetRequired) {
      return NextResponse.json(
        {
          success: false,
          code: 'PASSWORD_RESET_REQUIRED',
          error: 'A password reset is required before signing in. Please reset your password.',
        },
        { status: 403 }
      );
    }

    const passwordMatches = await verifyPassword(password, user.password);
    if (!passwordMatches) {
      return NextResponse.json(
        { success: false, error: 'Invalid email or password.' },
        { status: 401 }
      );
    }

    const { token } = await createSession(user._id, request);
    const response = NextResponse.json({
      success: true,
      user: serializeSafeUser(user),
    });

    return attachSessionCookie(response, token);
  } catch (err) {
    console.error('Login error:', err.message);
    return NextResponse.json(
      { success: false, error: 'Unable to process login request.' },
      { status: 500 }
    );
  }
}
