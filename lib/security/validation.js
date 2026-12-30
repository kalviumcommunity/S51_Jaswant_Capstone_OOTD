const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const OBJECT_ID_REGEX = /^[a-fA-F0-9]{24}$/;
const HEX_COLOR_REGEX = /^#[0-9a-fA-F]{6}$/;

export const ALLOWED_OCCASIONS = [
  'Birthday',
  'Office',
  'Interview',
  'Casual',
  'Formal',
  'Traditional',
  'Streetwear',
  'College',
  'Date Night',
];

export const ALLOWED_WARDROBE_CATEGORIES = ['Top', 'Bottom', 'Outerwear', 'Footwear', 'Accessory'];
export const ALLOWED_FORMALITIES = ['Casual', 'Smart Casual', 'Business', 'Formal', 'Traditional', 'Streetwear'];
export const ALLOWED_SEASONS = ['All Season', 'Summer', 'Autumn / Winter', 'Spring / Summer', 'Festive'];
export const ALLOWED_IMAGE_MIMES = ['image/jpeg', 'image/png', 'image/webp'];
export const MAX_IMAGE_BASE64_LENGTH = 5_500_000; // ~4 MB raw image

export function sanitizeString(value, maxLen = 200) {
  if (typeof value !== 'string') return '';
  return value.trim().slice(0, maxLen);
}

export function normalizeEmail(email) {
  return sanitizeString(email, 254).toLowerCase();
}

export function isValidEmail(email) {
  const normalized = normalizeEmail(email);
  return normalized.length >= 5 && normalized.length <= 254 && EMAIL_REGEX.test(normalized);
}

export function validatePasswordStrength(password) {
  if (typeof password !== 'string') {
    return { valid: false, error: 'Password is required' };
  }
  if (password.length < 10) {
    return { valid: false, error: 'Password must be at least 10 characters long' };
  }
  if (password.length > 128) {
    return { valid: false, error: 'Password must be 128 characters or fewer' };
  }
  if (!/[a-zA-Z]/.test(password) || !/\d/.test(password)) {
    return { valid: false, error: 'Password must include both letters and numbers' };
  }
  return { valid: true };
}

export function isValidObjectId(id) {
  return typeof id === 'string' && OBJECT_ID_REGEX.test(id);
}

export function isSafeImageUrl(url) {
  if (typeof url !== 'string') return false;
  const trimmed = url.trim();
  if (!trimmed || trimmed.length > 2048) return false;

  // Allow safe relative local asset paths without traversal
  if (trimmed.startsWith('/assets/')) {
    return !trimmed.includes('..') && !trimmed.includes('\\') && !trimmed.includes('\0');
  }

  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function validateRegisterInput(body) {
  const name = sanitizeString(body?.name, 80);
  const email = normalizeEmail(body?.email);
  const password = body?.password;

  if (name.length < 2) {
    return { valid: false, error: 'Full name must be at least 2 characters long' };
  }
  if (!isValidEmail(email)) {
    return { valid: false, error: 'Please provide a valid email address' };
  }
  const pwCheck = validatePasswordStrength(password);
  if (!pwCheck.valid) {
    return pwCheck;
  }
  return { valid: true, data: { name, email, password } };
}

export function validateLoginInput(body) {
  const email = normalizeEmail(body?.email);
  const password = typeof body?.password === 'string' ? body.password : '';

  if (!isValidEmail(email) || password.length === 0 || password.length > 128) {
    return { valid: false, error: 'Valid email and password are required' };
  }
  return { valid: true, data: { email, password } };
}

export function validateWardrobeItemInput(body) {
  const name = sanitizeString(body?.name, 100);
  const category = sanitizeString(body?.category, 30);
  const color = sanitizeString(body?.color, 40) || 'Black';
  const rawHex = sanitizeString(body?.colorHex, 7);
  const colorHex = HEX_COLOR_REGEX.test(rawHex) ? rawHex : '#1f2937';
  const fabric = sanitizeString(body?.fabric, 40) || 'Cotton';
  const formality = ALLOWED_FORMALITIES.includes(body?.formality) ? body.formality : 'Smart Casual';
  const season = ALLOWED_SEASONS.includes(body?.season) ? body.season : 'All Season';
  const rawImage = sanitizeString(body?.imageUrl, 2048);
  const imageUrl = rawImage ? (isSafeImageUrl(rawImage) ? rawImage : null) : '';
  const tags = Array.isArray(body?.tags)
    ? body.tags.map((t) => sanitizeString(t, 30)).filter(Boolean).slice(0, 10)
    : [];

  if (name.length < 2) {
    return { valid: false, error: 'Item name must be at least 2 characters long' };
  }
  if (!ALLOWED_WARDROBE_CATEGORIES.includes(category)) {
    return { valid: false, error: 'Invalid wardrobe category' };
  }
  if (imageUrl === null) {
    return { valid: false, error: 'Image URL must be an https/http URL or /assets/ path' };
  }

  return {
    valid: true,
    data: { name, category, color, colorHex, fabric, formality, season, imageUrl, tags },
  };
}

export function validateOutfitInput(body, user) {
  const title = sanitizeString(body?.title, 120);
  const description = sanitizeString(body?.description, 1000);
  const imageUrl = sanitizeString(body?.imageUrl, 2048) || '/assets/pic1.jpg';
  const occasion = sanitizeString(body?.occasion, 30);
  const colorPalette = sanitizeString(body?.colorPalette, 60) || 'Neutral';
  const season = ALLOWED_SEASONS.includes(body?.season) ? body.season : 'All Season';

  if (title.length < 2) {
    return { valid: false, error: 'Outfit title must be at least 2 characters long' };
  }
  if (description.length < 5) {
    return { valid: false, error: 'Outfit description must be at least 5 characters long' };
  }
  if (!ALLOWED_OCCASIONS.includes(occasion)) {
    return { valid: false, error: 'Invalid occasion category' };
  }
  if (!isSafeImageUrl(imageUrl)) {
    return { valid: false, error: 'Image URL must be an https/http URL or /assets/ path' };
  }

  const items = {
    top: sanitizeString(body?.items?.top, 160) || 'Classic Topwear',
    bottom: sanitizeString(body?.items?.bottom, 160) || 'Tailored Trousers',
    footwear: sanitizeString(body?.items?.footwear, 160) || 'Classic Footwear',
    accessories: sanitizeString(body?.items?.accessories, 160) || 'Minimalist Watch / Sunglasses',
  };

  const fitGuide = {
    recommendedBodyTypes: Array.isArray(body?.fitGuide?.recommendedBodyTypes)
      ? body.fitGuide.recommendedBodyTypes.map((v) => sanitizeString(v, 40)).filter(Boolean).slice(0, 6)
      : ['All Body Types'],
    recommendedSkinTones: Array.isArray(body?.fitGuide?.recommendedSkinTones)
      ? body.fitGuide.recommendedSkinTones.map((v) => sanitizeString(v, 40)).filter(Boolean).slice(0, 6)
      : ['All Skin Tones'],
    stylingTip: sanitizeString(body?.fitGuide?.stylingTip, 300),
  };

  const tags = Array.isArray(body?.tags)
    ? body.tags.map((t) => sanitizeString(t, 30)).filter(Boolean).slice(0, 10)
    : [];

  return {
    valid: true,
    data: {
      ownerId: user.id,
      title,
      description,
      imageUrl,
      occasion,
      colorPalette,
      season,
      items,
      fitGuide,
      author: {
        name: sanitizeString(user.name, 80) || 'OOTD Member',
        avatar: isSafeImageUrl(user.avatar)
          ? user.avatar
          : 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=150&q=80',
        username: `@${(sanitizeString(user.name, 40) || 'member').toLowerCase().replace(/[^a-z0-9]+/g, '_')}`,
      },
      likesCount: 0,
      savesCount: 0,
      tags,
    },
  };
}

export function validateAiImagePayload(imageBase64, mimeType) {
  if (!imageBase64) {
    return { valid: true, imageBase64: '', mimeType: '' };
  }
  if (typeof imageBase64 !== 'string') {
    return { valid: false, error: 'Invalid image payload' };
  }
  if (imageBase64.length > MAX_IMAGE_BASE64_LENGTH) {
    return { valid: false, error: 'Image exceeds maximum size limit (4 MB)' };
  }
  const cleanMime = sanitizeString(mimeType, 40).toLowerCase();
  if (!ALLOWED_IMAGE_MIMES.includes(cleanMime)) {
    return { valid: false, error: 'Unsupported image format. Use JPEG, PNG, or WebP.' };
  }
  return { valid: true, imageBase64, mimeType: cleanMime };
}

export function validateChatMessages(messages) {
  if (!Array.isArray(messages) || messages.length === 0) {
    return { valid: false, error: 'At least one chat message is required' };
  }
  const cleaned = messages
    .slice(-12)
    .map((m) => ({
      role: m?.role === 'assistant' ? 'assistant' : 'user',
      content: sanitizeString(m?.content, 1000),
    }))
    .filter((m) => m.content.length > 0);

  if (cleaned.length === 0) {
    return { valid: false, error: 'Messages cannot be empty' };
  }
  return { valid: true, data: cleaned };
}
