import { NextResponse } from 'next/server';
import { connectToDatabase } from '@/lib/db';
import User from '@/lib/models/User';
import { generateOpaqueToken } from '@/lib/security/password';
import { isValidEmail, normalizeEmail } from '@/lib/security/validation';
import { enforceRateLimit, RATE_LIMITS } from '@/lib/security/rateLimit';
import { verifySameOrigin } from '@/lib/security/csrf';
import { sendPasswordResetEmail } from '@/lib/email/brevo';

const RESET_TOKEN_TTL_MS = 15 * 60 * 1000; // 15 minutes
const GENERIC_SUCCESS_MESSAGE =
  'If an account exists for that email address, a password reset link will be sent shortly.';

export async function POST(request) {
  const csrfError = verifySameOrigin(request);
  if (csrfError) return csrfError;

  const rateLimitRes = enforceRateLimit(request, 'auth-reset-req', RATE_LIMITS.AUTH_RESET);
  if (rateLimitRes) return rateLimitRes;

  try {
    let body;
    try {
      body = await request.json();
    } catch {
      return NextResponse.json({ success: false, error: 'Invalid JSON request body' }, { status: 400 });
    }

    const email = normalizeEmail(body?.email);
    if (!isValidEmail(email)) {
      return NextResponse.json({ success: false, error: 'Please provide a valid email address' }, { status: 400 });
    }

    // Also rate-limit per target email to prevent inbox spam
    const emailLimitRes = enforceRateLimit(request, 'auth-reset-req-email', RATE_LIMITS.AUTH_RESET, email);
    if (emailLimitRes) return emailLimitRes;

    const conn = await connectToDatabase();
    if (!conn) {
      return NextResponse.json(
        { success: false, error: 'Password reset service is temporarily unavailable.' },
        { status: 503 }
      );
    }

    // Always return the same generic response to prevent account enumeration
    const user = await User.findOne({ email }).select('_id name');
    if (user) {
      const { token, tokenHash } = generateOpaqueToken(32);
      user.passwordResetTokenHash = tokenHash;
      user.passwordResetExpiresAt = new Date(Date.now() + RESET_TOKEN_TTL_MS);
      await user.save();

      const delivery = await sendPasswordResetEmail({
        toEmail: email,
        toName: user.name,
        resetToken: token,
      });

      if (!delivery.sent) {
        // Log reason code only — never log API keys, email addresses, or reset tokens
        console.warn(`Password reset email not delivered (reason=${delivery.reason}).`);
      }
    }

    return NextResponse.json({
      success: true,
      message: GENERIC_SUCCESS_MESSAGE,
    });
  } catch (err) {
    console.error('Reset request error:', err.message);
    return NextResponse.json(
      { success: false, error: 'Unable to process password reset request.' },
      { status: 500 }
    );
  }
}
