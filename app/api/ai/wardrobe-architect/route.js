import { NextResponse } from 'next/server';
import { analyzeWardrobeArchitect } from '@/lib/ai/gemini';
import { requireAuth } from '@/lib/security/session';
import { enforceRateLimit, RATE_LIMITS } from '@/lib/security/rateLimit';
import { connectToDatabase } from '@/lib/db';
import WardrobeItem from '@/lib/models/WardrobeItem';
import { sanitizeString } from '@/lib/security/validation';

export async function POST(request) {
  const { user, errorResponse } = await requireAuth(request);
  if (errorResponse) return errorResponse;

  const rateLimitRes = enforceRateLimit(request, 'ai-wardrobe-architect', RATE_LIMITS.AI, user.id);
  if (rateLimitRes) return rateLimitRes;

  try {
    let body = {};
    try {
      body = await request.json();
    } catch {
      body = {};
    }

    const conn = await connectToDatabase();
    if (!conn) {
      return NextResponse.json(
        { success: false, error: 'Database service is temporarily unavailable.' },
        { status: 503 }
      );
    }

    // Strictly scope analysis to the authenticated user's persisted wardrobe items
    const wardrobeItems = await WardrobeItem.find({ userId: user.id }).limit(100).lean();
    const profile = {
      skinTone: sanitizeString(body?.profile?.skinTone, 40) || 'Wheatish',
      bodyType: sanitizeString(body?.profile?.bodyType, 40) || 'Athletic',
    };

    const result = await analyzeWardrobeArchitect({
      wardrobeItems,
      profile,
    });

    return NextResponse.json({ success: true, ...result });
  } catch (err) {
    console.error('AI wardrobe-architect error:', err.message);
    return NextResponse.json({ success: false, error: 'Unable to analyze wardrobe.' }, { status: 500 });
  }
}
