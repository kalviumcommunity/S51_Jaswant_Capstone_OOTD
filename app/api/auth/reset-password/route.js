import crypto from 'node:crypto';
import { NextResponse } from 'next/server';
import { connectToDatabase } from '@/lib/db';
import User from '@/lib/models/User';
import { hashPassword, hashToken } from '@/lib/security/password';
import {
  isValidEmail,
  normalizeEmail,
  sanitizeString,
  validatePasswordStrength,
} from '@/lib/security/validation';
import { enforceRateLimit, RATE_LIMITS } from '@/lib/security/rateLimit';
import { verifySameOrigin } from '@/lib/security/csrf';
import { revokeAllUserSessions } from '@/lib/security/session';

export async function POST(request) {
  const csrfError = verifySameOrigin(request);
  if (csrfError) return csrfError;

  const rateLimitRes = enforceRateLimit(request, 'auth-reset-confirm', RATE_LIMITS.AUTH_RESET);
  if (rateLimitRes) return rateLimitRes;

  try {
    let body;
    try {
      body = await request.json();
    } catch {
      return NextResponse.json({ success: false, error: 'Invalid JSON request body' }, { status: 400 });
    }

    const email = normalizeEmail(body?.email);
    const token = sanitizeString(body?.token, 200);
    const newPassword = body?.newPassword;

    if (!isValidEmail(email) || token.length < 20) {
      return NextResponse.json({ success: false, error: 'Invalid or expired reset token.' }, { status: 400 });
    }

    const pwCheck = validatePasswordStrength(newPassword);
    if (!pwCheck.valid) {
      return NextResponse.json({ success: false, error: pwCheck.error }, { status: 400 });
    }

    const conn = await connectToDatabase();
    if (!conn) {
      return NextResponse.json(
        { success: false, error: 'Password reset service is temporarily unavailable.' },
        { status: 503 }
      );
    }

    const user = await User.findOne({ email }).select('+password +passwordResetTokenHash +passwordResetExpiresAt');
    if (
      !user ||
      !user.passwordResetTokenHash ||
      !user.passwordResetExpiresAt ||
      user.passwordResetExpiresAt.getTime() < Date.now()
    ) {
      return NextResponse.json({ success: false, error: 'Invalid or expired reset token.' }, { status: 400 });
    }

    const presentedHash = Buffer.from(hashToken(token), 'hex');
    const storedHash = Buffer.from(user.passwordResetTokenHash, 'hex');
    if (presentedHash.length !== storedHash.length || !crypto.timingSafeEqual(presentedHash, storedHash)) {
      return NextResponse.json({ success: false, error: 'Invalid or expired reset token.' }, { status: 400 });
    }

    user.password = await hashPassword(newPassword);
    user.passwordResetRequired = false;
    user.passwordResetTokenHash = null;
    user.passwordResetExpiresAt = null;
    user.passwordChangedAt = new Date();
    user.sessionVersion = (user.sessionVersion || 1) + 1;
    await user.save();

    await revokeAllUserSessions(user._id);

    return NextResponse.json({
      success: true,
      message: 'Your password has been reset. Please log in with your new password.',
    });
  } catch (err) {
    console.error('Password reset error:', err.message);
    return NextResponse.json(
      { success: false, error: 'Unable to reset password.' },
      { status: 500 }
    );
  }
}
