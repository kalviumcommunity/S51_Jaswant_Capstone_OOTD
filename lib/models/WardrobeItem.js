import mongoose from 'mongoose';

const WardrobeItemSchema = new mongoose.Schema({
  userId: { type: String, default: 'guest' },
  name: { type: String, required: true },
  category: {
    type: String,
    enum: ['Top', 'Bottom', 'Outerwear', 'Footwear', 'Accessory'],
    required: true,
  },
  color: { type: String, default: 'Black' },
  colorHex: { type: String, default: '#1f2937' },
  fabric: { type: String, default: 'Cotton' },
  formality: {
    type: String,
    enum: ['Casual', 'Smart Casual', 'Business', 'Formal', 'Traditional', 'Streetwear'],
    default: 'Smart Casual',
  },
  season: { type: String, default: 'All Season' },
  imageUrl: { type: String, default: '' },
  tags: [{ type: String }],
  createdAt: { type: Date, default: Date.now },
});

export default mongoose.models.WardrobeItem || mongoose.model('WardrobeItem', WardrobeItemSchema);
