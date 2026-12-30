import { NextResponse } from 'next/server';
import { connectToDatabase } from '@/lib/db';
import User from '@/lib/models/User';
import { hashPassword } from '@/lib/security/password';
import { validateRegisterInput } from '@/lib/security/validation';
import { enforceRateLimit, RATE_LIMITS } from '@/lib/security/rateLimit';
import { verifySameOrigin } from '@/lib/security/csrf';
import {
  attachSessionCookie,
  createSession,
  serializeSafeUser,
} from '@/lib/security/session';

export async function POST(request) {
  const csrfError = verifySameOrigin(request);
  if (csrfError) return csrfError;

  const rateLimitRes = enforceRateLimit(request, 'auth-register', RATE_LIMITS.AUTH_REGISTER);
  if (rateLimitRes) return rateLimitRes;

  try {
    let body;
    try {
      body = await request.json();
    } catch {
      return NextResponse.json({ success: false, error: 'Invalid JSON request body' }, { status: 400 });
    }

    const validation = validateRegisterInput(body);
    if (!validation.valid) {
      return NextResponse.json({ success: false, error: validation.error }, { status: 400 });
    }

    const { name, email, password } = validation.data;
    const conn = await connectToDatabase();
    if (!conn) {
      return NextResponse.json(
        { success: false, error: 'Registration service is temporarily unavailable.' },
        { status: 503 }
      );
    }

    const existing = await User.findOne({ email }).select('_id').lean();
    if (existing) {
      return NextResponse.json(
        { success: false, error: 'An account with this email already exists.' },
        { status: 409 }
      );
    }

    const passwordHash = await hashPassword(password);
    const newUser = await User.create({
      name,
      email,
      password: passwordHash,
      passwordResetRequired: false,
      passwordChangedAt: new Date(),
    });

    const { token } = await createSession(newUser._id, request);
    const response = NextResponse.json(
      {
        success: true,
        user: serializeSafeUser(newUser),
      },
      { status: 201 }
    );

    return attachSessionCookie(response, token);
  } catch (err) {
    if (err?.code === 11000) {
      return NextResponse.json(
        { success: false, error: 'An account with this email already exists.' },
        { status: 409 }
      );
    }
    console.error('Registration error:', err.message);
    return NextResponse.json(
      { success: false, error: 'Unable to create account.' },
      { status: 500 }
    );
  }
}
