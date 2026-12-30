import mongoose from 'mongoose';

const UserSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  password: { type: String, required: true, select: false },
  passwordResetRequired: { type: Boolean, default: false },
  passwordInvalidatedAt: { type: Date, default: null },
  passwordChangedAt: { type: Date, default: null },
  passwordResetTokenHash: { type: String, default: null, select: false },
  passwordResetExpiresAt: { type: Date, default: null, select: false },
  sessionVersion: { type: Number, default: 1 },
  savedOutfits: [{ type: String }],
  likedOutfits: [{ type: String }],
  createdOutfits: [{ type: String }],
  avatar: {
    type: String,
    default: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=150&q=80',
  },
  createdAt: { type: Date, default: Date.now },
});

export default mongoose.models.User || mongoose.model('User', UserSchema);
