import { NextResponse } from 'next/server';
import { getCityWeather } from '@/lib/weather';
import { generateStyledOutfits } from '@/lib/ai/gemini';
import { fetchUnsplashFashionPins } from '@/lib/unsplash';
import { getSessionUser } from '@/lib/security/session';
import { verifySameOrigin } from '@/lib/security/csrf';
import { enforceAiQuota } from '@/lib/security/rateLimit';
import { sanitizeString } from '@/lib/security/validation';
import { connectToDatabase } from '@/lib/db';
import WardrobeItem from '@/lib/models/WardrobeItem';

export async function POST(request) {
  const csrfError = verifySameOrigin(request);
  if (csrfError) return csrfError;

  const sessionUser = await getSessionUser(request);
  const quotaRes = enforceAiQuota(request, 'ai-style-rec', sessionUser);
  if (quotaRes) return quotaRes;

  try {
    let body;
    try {
      body = await request.json();
    } catch {
      return NextResponse.json({ success: false, error: 'Invalid JSON request body' }, { status: 400 });
    }

    const occasion = sanitizeString(body?.occasion, 40) || 'Office';
    const skinTone = sanitizeString(body?.skinTone, 40) || 'Wheatish';
    const bodyType = sanitizeString(body?.bodyType, 40) || 'Athletic';
    const height = sanitizeString(body?.height, 40) || "5'7\" - 6'0\"";
    const vibe = sanitizeString(body?.vibe, 60) || 'Modern Minimalist';
    const budget = sanitizeString(body?.budget, 40) || 'Mid-Range';
    const city = sanitizeString(body?.city, 80);

    let wardrobeItems = [];
    if (sessionUser) {
      const conn = await connectToDatabase();
      if (conn) {
        wardrobeItems = await WardrobeItem.find({ userId: sessionUser.id }).limit(20).lean();
      }
    }

    const weather = city ? await getCityWeather(city) : null;

    const aiPlan = await generateStyledOutfits({
      profile: { occasion, skinTone, bodyType, height, vibe, budget },
      weather,
      wardrobeItems,
    });

    const primaryQuery = aiPlan.recommendations?.[0]?.unsplashQuery || `mens ${occasion} fashion`;
    const visualPins = (await fetchUnsplashFashionPins(primaryQuery, 8)) || [];

    return NextResponse.json({
      success: true,
      weather,
      ...aiPlan,
      visualPins,
    });
  } catch (err) {
    console.error('AI style-recommend error:', err.message);
    return NextResponse.json({ success: false, error: 'Unable to generate style recommendations.' }, { status: 500 });
  }
}
