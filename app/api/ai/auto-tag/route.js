import { NextResponse } from 'next/server';
import { autoTagWardrobeItem } from '@/lib/ai/gemini';
import { requireAuth } from '@/lib/security/session';
import { enforceRateLimit, RATE_LIMITS } from '@/lib/security/rateLimit';
import { sanitizeString, validateAiImagePayload } from '@/lib/security/validation';

export async function POST(request) {
  const { user, errorResponse } = await requireAuth(request);
  if (errorResponse) return errorResponse;

  const rateLimitRes = enforceRateLimit(request, 'ai-auto-tag', RATE_LIMITS.AI, user.id);
  if (rateLimitRes) return rateLimitRes;

  try {
    let body;
    try {
      body = await request.json();
    } catch {
      return NextResponse.json({ success: false, error: 'Invalid JSON request body' }, { status: 400 });
    }

    const imageCheck = validateAiImagePayload(body?.imageBase64, body?.mimeType);
    if (!imageCheck.valid) {
      return NextResponse.json({ success: false, error: imageCheck.error }, { status: 400 });
    }

    const description = sanitizeString(body?.description, 300);
    if (!imageCheck.imageBase64 && !description) {
      return NextResponse.json({ success: false, error: 'Provide a description or image.' }, { status: 400 });
    }

    const tagged = await autoTagWardrobeItem({
      imageBase64: imageCheck.imageBase64,
      mimeType: imageCheck.mimeType,
      description,
    });

    return NextResponse.json({ success: true, item: tagged });
  } catch (err) {
    console.error('AI auto-tag error:', err.message);
    return NextResponse.json({ success: false, error: 'Unable to auto-tag item.' }, { status: 500 });
  }
}
