import { NextResponse } from 'next/server';
import { analyzeOutfitVision } from '@/lib/ai/gemini';
import { getSessionUser } from '@/lib/security/session';
import { verifySameOrigin } from '@/lib/security/csrf';
import { enforceAiQuota } from '@/lib/security/rateLimit';
import { sanitizeString, validateAiImagePayload } from '@/lib/security/validation';

export async function POST(request) {
  const csrfError = verifySameOrigin(request);
  if (csrfError) return csrfError;

  const sessionUser = await getSessionUser(request);
  const quotaRes = enforceAiQuota(request, 'ai-analyze', sessionUser);
  if (quotaRes) return quotaRes;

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

    const analysis = await analyzeOutfitVision({
      imageBase64: imageCheck.imageBase64,
      mimeType: imageCheck.mimeType,
      occasion: sanitizeString(body?.occasion, 40) || 'Casual',
      skinTone: sanitizeString(body?.skinTone, 40) || 'Wheatish',
      notes: sanitizeString(body?.notes, 500),
    });

    return NextResponse.json({ success: true, ...analysis });
  } catch (err) {
    console.error('AI analyze-outfit error:', err.message);
    return NextResponse.json({ success: false, error: 'Unable to analyze outfit.' }, { status: 500 });
  }
}
