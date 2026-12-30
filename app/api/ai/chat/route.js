import { NextResponse } from 'next/server';
import { chatWithStylist } from '@/lib/ai/gemini';
import { getSessionUser } from '@/lib/security/session';
import { verifySameOrigin } from '@/lib/security/csrf';
import { enforceAiQuota } from '@/lib/security/rateLimit';
import { sanitizeString, validateChatMessages } from '@/lib/security/validation';
import { connectToDatabase } from '@/lib/db';
import WardrobeItem from '@/lib/models/WardrobeItem';

export async function POST(request) {
  const csrfError = verifySameOrigin(request);
  if (csrfError) return csrfError;

  const sessionUser = await getSessionUser(request);
  const quotaRes = enforceAiQuota(request, 'ai-chat', sessionUser);
  if (quotaRes) return quotaRes;

  try {
    let body;
    try {
      body = await request.json();
    } catch {
      return NextResponse.json({ success: false, error: 'Invalid JSON request body' }, { status: 400 });
    }

    const msgCheck = validateChatMessages(body?.messages);
    if (!msgCheck.valid) {
      return NextResponse.json({ success: false, error: msgCheck.error }, { status: 400 });
    }

    let wardrobeItems = [];
    if (sessionUser) {
      const conn = await connectToDatabase();
      if (conn) {
        wardrobeItems = await WardrobeItem.find({ userId: sessionUser.id }).limit(20).lean();
      }
    }

    const profile = {
      skinTone: sanitizeString(body?.profile?.skinTone, 40) || 'Wheatish',
      bodyType: sanitizeString(body?.profile?.bodyType, 40) || 'Athletic',
      height: sanitizeString(body?.profile?.height, 40) || "5'7\" - 6'0\"",
      vibe: sanitizeString(body?.profile?.vibe, 60) || 'Modern Minimalist',
    };

    const result = await chatWithStylist({
      messages: msgCheck.data,
      profile,
      wardrobeItems,
      savedOutfits: sessionUser ? sessionUser.savedOutfits : [],
    });

    return NextResponse.json({ success: true, ...result });
  } catch (err) {
    console.error('AI chat error:', err.message);
    return NextResponse.json({ success: false, error: 'Unable to process stylist chat.' }, { status: 500 });
  }
}
