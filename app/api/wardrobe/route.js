import { NextResponse } from 'next/server';
import { connectToDatabase } from '@/lib/db';
import WardrobeItem from '@/lib/models/WardrobeItem';
import { requireAuth } from '@/lib/security/session';
import { enforceRateLimit, RATE_LIMITS } from '@/lib/security/rateLimit';
import { isValidObjectId, validateWardrobeItemInput } from '@/lib/security/validation';

export async function GET(request) {
  const { user, errorResponse } = await requireAuth(request);
  if (errorResponse) return errorResponse;

  try {
    const conn = await connectToDatabase();
    if (!conn) {
      return NextResponse.json(
        { success: false, error: 'Database service is temporarily unavailable.' },
        { status: 503 }
      );
    }

    const items = await WardrobeItem.find({ userId: user.id }).sort({ createdAt: -1 }).lean();
    return NextResponse.json({
      success: true,
      data: items.map((item) => ({ ...item, id: String(item._id) })),
      source: 'database',
    });
  } catch (err) {
    console.error('Wardrobe GET error:', err.message);
    return NextResponse.json({ success: false, error: 'Failed to load wardrobe items.' }, { status: 500 });
  }
}

export async function POST(request) {
  const { user, errorResponse } = await requireAuth(request);
  if (errorResponse) return errorResponse;

  const rateLimitRes = enforceRateLimit(request, 'wardrobe-write', RATE_LIMITS.MUTATION, user.id);
  if (rateLimitRes) return rateLimitRes;

  try {
    let body;
    try {
      body = await request.json();
    } catch {
      return NextResponse.json({ success: false, error: 'Invalid JSON request body' }, { status: 400 });
    }

    const validation = validateWardrobeItemInput(body);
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

    const created = await WardrobeItem.create({
      ...validation.data,
      userId: user.id,
    });

    return NextResponse.json(
      {
        success: true,
        data: { ...created.toObject(), id: String(created._id) },
        source: 'database',
      },
      { status: 201 }
    );
  } catch (err) {
    console.error('Wardrobe POST error:', err.message);
    return NextResponse.json({ success: false, error: 'Failed to save wardrobe item.' }, { status: 500 });
  }
}

export async function DELETE(request) {
  const { user, errorResponse } = await requireAuth(request);
  if (errorResponse) return errorResponse;

  const rateLimitRes = enforceRateLimit(request, 'wardrobe-write', RATE_LIMITS.MUTATION, user.id);
  if (rateLimitRes) return rateLimitRes;

  const { searchParams } = new URL(request.url);
  const id = searchParams.get('id');

  if (!id || !isValidObjectId(id)) {
    return NextResponse.json({ success: false, error: 'A valid wardrobe item id is required.' }, { status: 400 });
  }

  try {
    const conn = await connectToDatabase();
    if (!conn) {
      return NextResponse.json(
        { success: false, error: 'Database service is temporarily unavailable.' },
        { status: 503 }
      );
    }

    const deleted = await WardrobeItem.findOneAndDelete({ _id: id, userId: user.id });
    if (!deleted) {
      return NextResponse.json({ success: false, error: 'Wardrobe item not found.' }, { status: 404 });
    }

    return NextResponse.json({ success: true, deletedId: id });
  } catch (err) {
    console.error('Wardrobe DELETE error:', err.message);
    return NextResponse.json({ success: false, error: 'Failed to delete wardrobe item.' }, { status: 500 });
  }
}
