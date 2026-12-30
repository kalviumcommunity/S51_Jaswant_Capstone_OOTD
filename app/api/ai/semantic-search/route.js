import { NextResponse } from 'next/server';
import { parseSemanticSearchQuery } from '@/lib/ai/gemini';
import { fetchUnsplashFashionPins } from '@/lib/unsplash';
import { INITIAL_OUTFITS } from '@/lib/mockOutfits';
import { getSessionUser } from '@/lib/security/session';
import { verifySameOrigin } from '@/lib/security/csrf';
import { enforceAiQuota } from '@/lib/security/rateLimit';
import { sanitizeString } from '@/lib/security/validation';

export async function POST(request) {
  const csrfError = verifySameOrigin(request);
  if (csrfError) return csrfError;

  const sessionUser = await getSessionUser(request);
  const quotaRes = enforceAiQuota(request, 'ai-semantic-search', sessionUser);
  if (quotaRes) return quotaRes;

  try {
    let body;
    try {
      body = await request.json();
    } catch {
      return NextResponse.json({ success: false, error: 'Invalid JSON request body' }, { status: 400 });
    }

    const query = sanitizeString(body?.query, 200);
    if (!query) {
      return NextResponse.json({ success: false, error: 'Search query is required' }, { status: 400 });
    }

    const intent = await parseSemanticSearchQuery(query);
    const pins = (await fetchUnsplashFashionPins(intent.unsplashQuery, 24)) || [];

    const fallbackPins = pins.length > 0
      ? pins
      : INITIAL_OUTFITS.filter(
          (o) => intent.occasion === 'All' || o.occasion.toLowerCase() === intent.occasion.toLowerCase()
        );

    return NextResponse.json({
      success: true,
      intent,
      data: fallbackPins.length > 0 ? fallbackPins : INITIAL_OUTFITS,
    });
  } catch (err) {
    console.error('AI semantic-search error:', err.message);
    return NextResponse.json({ success: false, error: 'Unable to run semantic search.' }, { status: 500 });
  }
}
