/**
 * Core Gemini AI Service for OOTD Style Platform.
 * Uses Gemini Structured Outputs (JSON mode) + Multimodal Vision via Google Generative Language API.
 * Gracefully degrades to the deterministic Color-Theory Fallback Engine if no API key is configured.
 */

import {
  buildFallbackRecommendations,
  buildFallbackVisionAnalysis,
  buildFallbackWardrobeArchitect,
  buildFallbackSemanticSearch,
  buildFallbackChatReply,
} from './fallbackEngine';

if (typeof window !== 'undefined') {
  throw new Error('lib/ai/gemini.js must only be imported on the server.');
}

const GEMINI_MODELS = ['gemini-2.5-flash', 'gemini-2.0-flash'];

function resolveApiKey() {
  return process.env.GEMINI_API_KEY || process.env.GOOGLE_GEMINI_API_KEY || '';
}

async function callGemini({ contents, systemInstruction, responseMimeType }) {
  const apiKey = resolveApiKey();
  if (!apiKey) {
    return null;
  }

  let lastError = null;
  for (const model of GEMINI_MODELS) {
    try {
      const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`;
      const payload = {
        contents,
        generationConfig: {
          temperature: 0.7,
          maxOutputTokens: 2048,
          ...(responseMimeType ? { responseMimeType } : {}),
        },
        ...(systemInstruction
          ? { systemInstruction: { parts: [{ text: systemInstruction }] } }
          : {}),
      };

      const res = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-goog-api-key': apiKey,
        },
        body: JSON.stringify(payload),
      });

      if (!res.ok) {
        const errText = await res.text();
        lastError = `Gemini ${model} HTTP ${res.status}: ${errText.slice(0, 200)}`;
        continue;
      }

      const data = await res.json();
      const text = data?.candidates?.[0]?.content?.parts?.[0]?.text;
      if (!text) {
        lastError = `Empty response from ${model}`;
        continue;
      }

      return { text, model };
    } catch (err) {
      lastError = err.message;
    }
  }

  if (lastError) {
    console.warn('Gemini invocation fell back:', lastError);
  }
  return null;
}

function safeParseJson(rawText) {
  if (!rawText) return null;
  try {
    const cleaned = rawText
      .replace(/^```json\s*/i, '')
      .replace(/^```\s*/i, '')
      .replace(/\s*```$/i, '')
      .trim();
    return JSON.parse(cleaned);
  } catch {
    return null;
  }
}

export async function generateStyledOutfits({ profile, weather, wardrobeItems = [] }) {
  const wardrobeContext = wardrobeItems.length > 0
    ? `User already owns these items (incorporate where smart): ${wardrobeItems.slice(0, 15).map((i) => `${i.color} ${i.name} (${i.category}, ${i.formality})`).join('; ')}`
    : 'User has not added closet items yet.';

  const weatherContext = weather
    ? `Live weather in ${weather.city}: ${weather.tempC}°C (feels like ${weather.feelsLikeC}°C), ${weather.condition}, humidity ${weather.humidity}%, rainy=${weather.isRainy}.`
    : 'No live city weather provided; assume mild indoor/outdoor climate.';

  const prompt = `
Generate 3 distinct, high-craft men's outfit recommendations in strict JSON matching this exact shape:
{
  "stylistSummary": "2-sentence overview referencing weather, occasion, and physique",
  "skinToneGuide": "specific color guidance for ${profile.skinTone} skin tone",
  "proportionAdvice": "fit and proportion rules for ${profile.bodyType} build and ${profile.height} height",
  "recommendations": [
    {
      "id": "ai-rec-1",
      "title": "Short evocative outfit title",
      "tagline": "1-line vibe summary",
      "matchScore": 96,
      "colorHarmony": [
        { "name": "Color Name", "hex": "#1e3a5f" }
      ],
      "items": {
        "top": "specific topwear with fabric & fit",
        "bottom": "specific trousers/jeans with cut",
        "footwear": "specific shoes",
        "accessories": "watch, belt, eyewear etc."
      },
      "whyItWorks": "2 sentences explaining color theory, physique proportion, and weather adaptation",
      "budgetTip": "practical shopping or fabric quality tip for ${profile.budget} budget",
      "unsplashQuery": "3-5 word clean unsplash search query for mens fashion photo"
    }
  ]
}

User Profile:
- Occasion: ${profile.occasion}
- Skin Tone: ${profile.skinTone}
- Body Build: ${profile.bodyType}
- Height: ${profile.height}
- Style Aesthetic / Vibe: ${profile.vibe}
- Budget Tier: ${profile.budget}
- ${weatherContext}
- ${wardrobeContext}
`;

  const result = await callGemini({
    systemInstruction: 'You are an elite men’s editorial fashion stylist and color theorist. Always respond with valid JSON only.',
    contents: [{ role: 'user', parts: [{ text: prompt }] }],
    responseMimeType: 'application/json',
  });

  const parsed = safeParseJson(result?.text);
  if (parsed && Array.isArray(parsed.recommendations) && parsed.recommendations.length > 0) {
    return { ...parsed, aiSource: 'gemini_live', modelUsed: result.model };
  }

  return buildFallbackRecommendations(profile, weather, wardrobeItems);
}

export async function analyzeOutfitVision({ imageBase64, mimeType, occasion = 'Casual', skinTone = 'Wheatish', notes = '' }) {
  const prompt = `
Analyze this men's outfit photo for a ${occasion} occasion (user skin tone: ${skinTone}). ${notes ? `User note: ${notes}` : ''}
Return strict JSON with this exact schema:
{
  "overallScore": 86,
  "verdict": "concise 6-8 word headline verdict",
  "detectedStyle": "style category e.g. Smart Casual",
  "detectedPieces": ["item 1 observed in image", "item 2", "item 3"],
  "colorPalette": [
    { "name": "Color Name", "hex": "#1e3a5f", "role": "Anchor | Highlight | Accent" }
  ],
  "strengths": ["specific strength 1", "specific strength 2", "specific strength 3"],
  "upgradeSuggestions": ["actionable upgrade 1", "actionable upgrade 2", "actionable upgrade 3"],
  "occasionFit": {
    "bestFor": ["Occasion 1", "Occasion 2"],
    "avoidFor": ["Occasion to avoid"]
  }
}
`;

  const parts = [{ text: prompt }];
  if (imageBase64 && mimeType) {
    parts.push({
      inlineData: {
        mimeType,
        data: imageBase64,
      },
    });
  }

  const result = await callGemini({
    systemInstruction: 'You are a sharp, constructive men’s fashion & tailoring critic. Inspect garment fit, drape, color harmony, and footwear cohesion. Return valid JSON only.',
    contents: [{ role: 'user', parts }],
    responseMimeType: 'application/json',
  });

  const parsed = safeParseJson(result?.text);
  if (parsed && typeof parsed.overallScore === 'number') {
    return { ...parsed, aiSource: 'gemini_live', modelUsed: result.model };
  }

  return buildFallbackVisionAnalysis({ occasion, skinTone });
}

export async function analyzeWardrobeArchitect({ wardrobeItems = [], profile = {} }) {
  if (wardrobeItems.length === 0) {
    return buildFallbackWardrobeArchitect(wardrobeItems);
  }

  const itemsText = wardrobeItems
    .map((item, i) => `${i + 1}. [${item.category}] ${item.color} ${item.name} (${item.fabric}, ${item.formality}, ${item.season})`)
    .join('\n');

  const prompt = `
You are a Digital Wardrobe Architect. Given the user's owned clothing items below, build 3 wearable mix-and-match outfits STRICTLY using items they own, compute a versatility score (0-100), and identify the highest-ROI missing wardrobe staples.
Return strict JSON:
{
  "versatilityScore": 78,
  "summary": "2 sentence analysis of color balance and capsule readiness",
  "generatedOutfits": [
    {
      "title": "Outfit Combo Title",
      "occasion": "e.g. Office / Date Night",
      "piecesUsed": ["Exact owned item 1", "Exact owned item 2", "Exact owned item 3"],
      "stylingNote": "how to wear and layer these exact items together",
      "versatilityRating": 92
    }
  ],
  "missingGaps": [
    {
      "item": "Specific missing staple name",
      "category": "Top | Bottom | Outerwear | Footwear | Accessory",
      "impact": "why buying this unlocks multiple outfits",
      "priority": "High | Medium"
    }
  ]
}

User Profile: Skin tone ${profile.skinTone || 'Wheatish'}, Build ${profile.bodyType || 'Athletic'}
Owned Wardrobe Items:
${itemsText}
`;

  const result = await callGemini({
    systemInstruction: 'You are a capsule wardrobe architect. Maximize outfit combinations from owned garments. Respond with valid JSON only.',
    contents: [{ role: 'user', parts: [{ text: prompt }] }],
    responseMimeType: 'application/json',
  });

  const parsed = safeParseJson(result?.text);
  if (parsed && Array.isArray(parsed.generatedOutfits)) {
    const categoryCounts = {
      Top: wardrobeItems.filter((i) => i.category === 'Top').length,
      Bottom: wardrobeItems.filter((i) => i.category === 'Bottom').length,
      Outerwear: wardrobeItems.filter((i) => i.category === 'Outerwear').length,
      Footwear: wardrobeItems.filter((i) => i.category === 'Footwear').length,
      Accessory: wardrobeItems.filter((i) => i.category === 'Accessory').length,
    };
    return { ...parsed, categoryCounts, aiSource: 'gemini_live', modelUsed: result.model };
  }

  return buildFallbackWardrobeArchitect(wardrobeItems);
}

export async function parseSemanticSearchQuery(naturalQuery) {
  const prompt = `
Translate this natural-language men's fashion search query into structured filters and an optimized Unsplash search query.
Query: "${naturalQuery}"
Return strict JSON:
{
  "interpretedIntent": "short 1-line explanation of what user wants",
  "occasion": "All | Birthday | Office | Interview | Casual | Traditional | College | Date Night",
  "season": "All Season | Summer | Autumn / Winter | Festive",
  "suggestedColors": ["Color1", "Color2"],
  "unsplashQuery": "4-6 word menswear search query for Unsplash photography"
}
`;

  const result = await callGemini({
    systemInstruction: 'You are a fashion search intent parser. Return valid JSON only.',
    contents: [{ role: 'user', parts: [{ text: prompt }] }],
    responseMimeType: 'application/json',
  });

  const parsed = safeParseJson(result?.text);
  if (parsed && parsed.unsplashQuery) {
    return { ...parsed, aiSource: 'gemini_live', modelUsed: result.model };
  }

  return buildFallbackSemanticSearch(naturalQuery);
}

export async function autoTagWardrobeItem({ imageBase64, mimeType, description = '' }) {
  const prompt = `
Identify this single men's clothing item or accessory${description ? ` (hint: "${description}")` : ''}.
Return strict JSON:
{
  "name": "concise garment name e.g. Slim Navy Oxford Shirt",
  "category": "Top | Bottom | Outerwear | Footwear | Accessory",
  "color": "Primary color name",
  "colorHex": "#1e3a5f",
  "fabric": "Cotton | Linen | Denim | Wool | Leather | Knit | Synthetic",
  "formality": "Casual | Smart Casual | Business | Formal | Traditional | Streetwear",
  "season": "All Season | Summer | Autumn / Winter | Festive"
}
`;

  const parts = [{ text: prompt }];
  if (imageBase64 && mimeType) {
    parts.push({ inlineData: { mimeType, data: imageBase64 } });
  }

  const result = await callGemini({
    systemInstruction: 'You are a garment cataloging AI. Classify men’s clothing accurately in valid JSON.',
    contents: [{ role: 'user', parts }],
    responseMimeType: 'application/json',
  });

  const parsed = safeParseJson(result?.text);
  if (parsed && parsed.name && parsed.category) {
    return { ...parsed, aiSource: 'gemini_live', modelUsed: result.model };
  }

  const d = description.toLowerCase();
  let category = 'Top';
  if (d.includes('chino') || d.includes('jean') || d.includes('trouser') || d.includes('pant')) category = 'Bottom';
  else if (d.includes('shoe') || d.includes('loafer') || d.includes('sneaker') || d.includes('boot')) category = 'Footwear';
  else if (d.includes('jacket') || d.includes('blazer') || d.includes('coat') || d.includes('hoodie')) category = 'Outerwear';
  else if (d.includes('watch') || d.includes('belt') || d.includes('sunglass')) category = 'Accessory';

  return {
    aiSource: 'color_theory_fallback',
    name: description || 'Tailored Cotton Staple',
    category,
    color: d.includes('navy') ? 'Navy' : d.includes('white') ? 'White' : d.includes('olive') ? 'Olive' : 'Charcoal',
    colorHex: d.includes('navy') ? '#1e3a5f' : d.includes('white') ? '#f8fafc' : d.includes('olive') ? '#4d5d3b' : '#374151',
    fabric: d.includes('linen') ? 'Linen' : d.includes('denim') ? 'Denim' : d.includes('leather') ? 'Leather' : 'Cotton',
    formality: d.includes('suit') || d.includes('blazer') || d.includes('oxford') ? 'Business' : 'Smart Casual',
    season: d.includes('linen') ? 'Summer' : 'All Season',
  };
}

export async function chatWithStylist({ messages = [], profile = {}, wardrobeItems = [], savedOutfits = [] }) {
  const latestUserMsg = [...messages].reverse().find((m) => m.role === 'user')?.content || '';

  const systemInstruction = `You are OOTD AI Stylist, an expert men's personal fashion advisor.
Be concise, practical, and tailored. Use bullet points when listing outfit pieces.
User Profile: ${JSON.stringify(profile)}
Owned Closet Items (${wardrobeItems.length}): ${wardrobeItems.slice(0, 12).map((i) => `${i.color} ${i.name} (${i.category})`).join(', ') || 'None yet'}
Saved Outfit Pins Count: ${savedOutfits.length}`;

  const contents = messages.slice(-10).map((m) => ({
    role: m.role === 'assistant' ? 'model' : 'user',
    parts: [{ text: m.content }],
  }));

  const result = await callGemini({
    systemInstruction,
    contents,
  });

  if (result?.text) {
    return {
      aiSource: 'gemini_live',
      modelUsed: result.model,
      reply: result.text,
    };
  }

  return buildFallbackChatReply(latestUserMsg, { wardrobeItems, savedOutfits, profile });
}
