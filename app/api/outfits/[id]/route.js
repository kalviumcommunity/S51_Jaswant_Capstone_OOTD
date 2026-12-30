import { NextResponse } from 'next/server';
import { connectToDatabase } from '@/lib/db';
import Outfit from '@/lib/models/Outfit';
import User from '@/lib/models/User';
import { INITIAL_OUTFITS } from '@/lib/mockOutfits';
import { requireAuth } from '@/lib/security/session';
import { enforceRateLimit, RATE_LIMITS } from '@/lib/security/rateLimit';
import { isValidObjectId, sanitizeString } from '@/lib/security/validation';

export async function GET(request, { params }) {
  const id = sanitizeString(params?.id, 100);
  if (!id) {
    return NextResponse.json({ success: false, error: 'Invalid outfit id' }, { status: 400 });
  }

  try {
    if (isValidObjectId(id)) {
      const conn = await connectToDatabase();
      if (conn) {
        const outfit = await Outfit.findById(id).select('-ownerId').lean();
        if (outfit) {
          return NextResponse.json({
            success: true,
            data: { ...outfit, id: String(outfit._id) },
          });
        }
      }
    }
  } catch (err) {
    console.error('API GET ID Error:', err.message);
  }

  const found = INITIAL_OUTFITS.find((o) => o.id === id);
  if (found) return NextResponse.json({ success: true, data: found });

  return NextResponse.json({ success: false, error: 'Outfit pin not found' }, { status: 404 });
}

export async function POST(request, { params }) {
  const { user, errorResponse } = await requireAuth(request);
  if (errorResponse) return errorResponse;

  const rateLimitRes = enforceRateLimit(request, 'outfits-action', RATE_LIMITS.MUTATION, user.id);
  if (rateLimitRes) return rateLimitRes;

  const id = sanitizeString(params?.id, 100);
  if (!id) {
    return NextResponse.json({ success: false, error: 'Invalid outfit id' }, { status: 400 });
  }

  try {
    let body;
    try {
      body = await request.json();
    } catch {
      return NextResponse.json({ success: false, error: 'Invalid JSON request body' }, { status: 400 });
    }

    const action = body?.action;
    if (action !== 'like' && action !== 'save') {
      return NextResponse.json({ success: false, error: 'Action must be "like" or "save"' }, { status: 400 });
    }

    const conn = await connectToDatabase();
    if (!conn) {
      return NextResponse.json(
        { success: false, error: 'Database service is temporarily unavailable.' },
        { status: 503 }
      );
    }

    const field = action === 'like' ? 'likedOutfits' : 'savedOutfits';
    const countField = action === 'like' ? 'likesCount' : 'savesCount';
    const dbUser = await User.findById(user.id).select(field);
    if (!dbUser) {
      return NextResponse.json({ success: false, error: 'User not found' }, { status: 404 });
    }

    const currentList = Array.isArray(dbUser[field]) ? dbUser[field] : [];
    const exists = currentList.includes(id);

    if (exists) {
      await User.updateOne({ _id: user.id }, { $pull: { [field]: id } });
      if (isValidObjectId(id)) {
        await Outfit.updateOne({ _id: id, [countField]: { $gt: 0 } }, { $inc: { [countField]: -1 } });
      }
    } else {
      await User.updateOne({ _id: user.id }, { $addToSet: { [field]: id } });
      if (isValidObjectId(id)) {
        await Outfit.updateOne({ _id: id }, { $inc: { [countField]: 1 } });
      }
    }

    return NextResponse.json({
      success: true,
      action,
      active: !exists,
      outfitId: id,
    });
  } catch (err) {
    console.error('Outfit action error:', err.message);
    return NextResponse.json({ success: false, error: 'Failed to update outfit action.' }, { status: 500 });
  }
}

export async function DELETE(request, { params }) {
  const { user, errorResponse } = await requireAuth(request);
  if (errorResponse) return errorResponse;

  const rateLimitRes = enforceRateLimit(request, 'outfits-delete', RATE_LIMITS.MUTATION, user.id);
  if (rateLimitRes) return rateLimitRes;

  const id = sanitizeString(params?.id, 100);
  if (!isValidObjectId(id)) {
    return NextResponse.json({ success: false, error: 'Invalid outfit id' }, { status: 400 });
  }

  try {
    const conn = await connectToDatabase();
    if (!conn) {
      return NextResponse.json(
        { success: false, error: 'Database service is temporarily unavailable.' },
        { status: 503 }
      );
    }

    const outfit = await Outfit.findById(id).select('ownerId').lean();
    if (!outfit) {
      return NextResponse.json({ success: false, error: 'Outfit pin not found' }, { status: 404 });
    }
    if (!outfit.ownerId || outfit.ownerId !== user.id) {
      return NextResponse.json({ success: false, error: 'Forbidden' }, { status: 403 });
    }

    await Outfit.deleteOne({ _id: id, ownerId: user.id });
    await User.updateOne({ _id: user.id }, { $pull: { createdOutfits: id } });

    return NextResponse.json({ success: true, deletedId: id });
  } catch (err) {
    console.error('Outfit DELETE error:', err.message);
    return NextResponse.json({ success: false, error: 'Failed to delete outfit pin.' }, { status: 500 });
  }
}
