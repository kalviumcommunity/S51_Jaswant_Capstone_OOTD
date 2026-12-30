import { NextResponse } from 'next/server';
import { connectToDatabase } from '@/lib/db';
import Outfit from '@/lib/models/Outfit';
import User from '@/lib/models/User';
import { INITIAL_OUTFITS } from '@/lib/mockOutfits';
import { fetchUnsplashFashionPins } from '@/lib/unsplash';
import { requireAuth } from '@/lib/security/session';
import { enforceRateLimit, RATE_LIMITS } from '@/lib/security/rateLimit';
import {
  ALLOWED_OCCASIONS,
  sanitizeString,
  validateOutfitInput,
} from '@/lib/security/validation';

function escapeRegex(str) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export async function GET(request) {
  const { searchParams } = new URL(request.url);
  const rawOccasion = sanitizeString(searchParams.get('occasion'), 40);
  const occasion = ALLOWED_OCCASIONS.includes(rawOccasion) ? rawOccasion : 'All';
  const query = sanitizeString(searchParams.get('q'), 100);

  let targetQuery = 'mens fashion ootd';
  if (query) {
    targetQuery = query;
  } else if (occasion && occasion !== 'All') {
    targetQuery = occasion;
  }

  // 1. Live Unsplash API Fetch (server-side UNSPLASH_ACCESS_KEY only)
  try {
    const unsplashPins = await fetchUnsplashFashionPins(targetQuery, 30);
    if (unsplashPins && unsplashPins.length > 0) {
      return NextResponse.json({
        success: true,
        data: unsplashPins,
        source: 'unsplash_live_api',
        count: unsplashPins.length,
      });
    }
  } catch (err) {
    console.error('Unsplash fetch error:', err.message);
  }

  // 2. Database Fallback
  try {
    const conn = await connectToDatabase();
    if (conn) {
      const filter = {};
      if (occasion && occasion !== 'All') {
        filter.occasion = occasion;
      }
      if (query) {
        const safeRegex = escapeRegex(query);
        filter.$or = [
          { title: { $regex: safeRegex, $options: 'i' } },
          { description: { $regex: safeRegex, $options: 'i' } },
          { colorPalette: { $regex: safeRegex, $options: 'i' } },
        ];
      }

      const dbOutfits = await Outfit.find(filter)
        .select('-ownerId')
        .sort({ createdAt: -1 })
        .limit(60)
        .lean();

      if (dbOutfits && dbOutfits.length > 0) {
        return NextResponse.json({
          success: true,
          data: dbOutfits.map((o) => ({ ...o, id: String(o._id) })),
          source: 'database',
        });
      }
    }
  } catch (err) {
    console.error('API DB Error:', err.message);
  }

  // 3. Fallback Dataset
  let filtered = INITIAL_OUTFITS;
  if (occasion && occasion !== 'All') {
    filtered = filtered.filter((o) => o.occasion.toLowerCase() === occasion.toLowerCase());
  }
  if (query) {
    const q = query.toLowerCase();
    filtered = filtered.filter(
      (o) =>
        o.title.toLowerCase().includes(q) ||
        o.description.toLowerCase().includes(q)
    );
  }

  return NextResponse.json({ success: true, data: filtered, source: 'mock_fallback' });
}

export async function POST(request) {
  const { user, errorResponse } = await requireAuth(request);
  if (errorResponse) return errorResponse;

  const rateLimitRes = enforceRateLimit(request, 'outfits-write', RATE_LIMITS.MUTATION, user.id);
  if (rateLimitRes) return rateLimitRes;

  try {
    let body;
    try {
      body = await request.json();
    } catch {
      return NextResponse.json({ success: false, error: 'Invalid JSON request body' }, { status: 400 });
    }

    const validation = validateOutfitInput(body, user);
    if (!validation.valid) {
      return NextResponse.json({ success: false, error: validation.error }, { status: 400 });
    }

    const conn = await connectToDatabase();
    if (!conn) {
      return NextResponse.json(
        { success: false, error: 'Database service is temporarily unavailable.' },
        { status: 503 }
      );
    }

    const newOutfit = await Outfit.create(validation.data);
    await User.updateOne(
      { _id: user.id },
      { $addToSet: { createdOutfits: String(newOutfit._id) } }
    );

    const safeOutfit = newOutfit.toObject();
    delete safeOutfit.ownerId;

    return NextResponse.json(
      { success: true, data: { ...safeOutfit, id: String(newOutfit._id) } },
      { status: 201 }
    );
  } catch (err) {
    console.error('Outfit POST error:', err.message);
    return NextResponse.json({ success: false, error: 'Failed to create outfit pin.' }, { status: 500 });
  }
}
