/**
 * Domain-specific Color Theory, Proportion & Wardrobe Rule Engine.
 * Serves as a deterministic smart fallback when GEMINI_API_KEY is not configured,
 * ensuring zero-downtime demos while keeping full fidelity in live Gemini mode.
 */

const SKIN_TONE_PALETTES = {
  Fair: {
    bestColors: [
      { name: 'Navy Blue', hex: '#1e3a5f' },
      { name: 'Charcoal Grey', hex: '#374151' },
      { name: 'Emerald Green', hex: '#065f46' },
      { name: 'Burgundy', hex: '#7f1d1d' },
    ],
    avoidNote: 'Avoid washed-out pale beige or stark pastel yellows close to the face; anchor looks with deep navy, charcoal, or jewel tones.',
  },
  Wheatish: {
    bestColors: [
      { name: 'Olive Green', hex: '#4d5d3b' },
      { name: 'Warm Camel', hex: '#b48a5a' },
      { name: 'Crisp Off-White', hex: '#f3efe6' },
      { name: 'Deep Navy', hex: '#172554' },
    ],
    avoidNote: 'Olive, warm earth tones, ivory, and cobalt amplify warm undertones effortlessly.',
  },
  Dusky: {
    bestColors: [
      { name: 'Ivory Cream', hex: '#f5f0e6' },
      { name: 'Terracotta Rust', hex: '#9a3412' },
      { name: 'Royal Cobalt', hex: '#1d4ed8' },
      { name: 'Slate Grey', hex: '#475569' },
    ],
    avoidNote: 'High-contrast warm neutrals (ivory, sand) and rich saturated hues create sharp visual separation.',
  },
  Deep: {
    bestColors: [
      { name: 'Pure White', hex: '#f8fafc' },
      { name: 'Mustard Gold', hex: '#ca8a04' },
      { name: 'Espresso Brown', hex: '#451a03' },
      { name: 'Steel Blue', hex: '#334155' },
    ],
    avoidNote: 'Crisp whites, warm golds, and structured jewel tones deliver striking editorial contrast.',
  },
};

const BODY_FIT_RULES = {
  Athletic: 'Structured shoulders with tapered waists highlight V-taper proportions without clinging.',
  Lean: 'Textured fabrics (oxford, heavy linen, knitwear) and horizontal layering add balanced visual frame.',
  Average: 'Clean mid-rise tailored trousers and structured overshirts elongate the torso cleanly.',
  Muscular: 'Stretch-cotton tailoring with relaxed thighs and minimal collar bulk preserves clean drape.',
};

const HEIGHT_RULES = {
  "Below 5'7\"": 'Keep top-to-bottom tonal transitions subtle (monochrome or low contrast) to create an unbroken vertical line.',
  "5'7\" - 6'0\"": 'Standard proportional 1/3 top to 2/3 trouser ratio keeps silhouettes balanced and sharp.',
  "Above 6'0\"": 'Color-blocking, cuffs, and multi-piece layering break up vertical length with deliberate proportion.',
};

export function buildFallbackRecommendations(profile, weather, wardrobeItems = []) {
  const {
    occasion = 'Office',
    skinTone = 'Wheatish',
    bodyType = 'Athletic',
    height = "5'7\" - 6'0\"",
    vibe = 'Modern Minimalist',
    budget = 'Mid-Range',
  } = profile;

  const palette = SKIN_TONE_PALETTES[skinTone] || SKIN_TONE_PALETTES.Wheatish;
  const bodyTip = BODY_FIT_RULES[bodyType] || BODY_FIT_RULES.Athletic;
  const heightTip = HEIGHT_RULES[height] || HEIGHT_RULES["5'7\" - 6'0\""];

  const isHot = weather && weather.tempC >= 28;
  const isCold = weather && weather.tempC <= 16;
  const isRainy = weather?.isRainy;

  const fabricNote = isHot
    ? 'Breathable Linen-Cotton Blend'
    : isCold
    ? 'Merino Knit & Structured Wool Blend'
    : 'Combed Supima Cotton & Twill';

  const footwearRain = isRainy ? 'Water-Resistant Leather Chelsea Boots' : null;

  const ownedHint = wardrobeItems.length > 0
    ? `Draws inspiration from your ${wardrobeItems[0].color} ${wardrobeItems[0].name} in your closet.`
    : 'Curated with high-versatility capsule pieces.';

  const blueprints = {
    Interview: [
      {
        title: `Executive ${palette.bestColors[0].name} Tailored Look`,
        tagline: `Commanding ${vibe} silhouette engineered for hiring panels`,
        colorHarmony: [palette.bestColors[0], { name: 'Crisp White', hex: '#f8fafc' }, { name: 'Charcoal', hex: '#1f2937' }],
        items: {
          top: isCold ? `Structured ${palette.bestColors[0].name} Blazer over Fine White Poplin Shirt` : `Crisp ${fabricNote} Dress Shirt`,
          bottom: 'Tailored Mid-Rise Charcoal Pleated Trousers',
          footwear: footwearRain || 'Polished Black Cap-Toe Oxford Shoes',
          accessories: 'Minimalist Steel Dress Watch & Full-Grain Black Belt',
        },
        unsplashQuery: 'mens formal interview navy suit dress shirt',
      },
      {
        title: 'Modern Tech-Leadership Smart Formal',
        tagline: 'Sharp yet approachable smart-casual authority',
        colorHarmony: [palette.bestColors[1], palette.bestColors[2], { name: 'Espresso', hex: '#3f2312' }],
        items: {
          top: `${palette.bestColors[1].name} Unstructured Blazer + Knitted Polo`,
          bottom: 'Tapered Navy Wool-Blend Chinos',
          footwear: footwearRain || 'Dark Brown Suede or Leather Penny Loafers',
          accessories: 'Matte Silver Chronograph & Leather Folio',
        },
        unsplashQuery: 'mens smart casual blazer polo chinos',
      },
      {
        title: 'Monochrome Precision Minimalist',
        tagline: 'Clean vertical lines for maximum confidence',
        colorHarmony: [{ name: 'Midnight', hex: '#0f172a' }, { name: 'Slate', hex: '#475569' }, { name: 'Silver', hex: '#cbd5e1' }],
        items: {
          top: `Tailored Slate Oxford Shirt (${fabricNote})`,
          bottom: 'Slim-Tapered Midnight Dress Trousers',
          footwear: footwearRain || 'Black Leather Derby Shoes',
          accessories: 'Brushed Steel Watch & Minimalist Belt',
        },
        unsplashQuery: 'mens monochrome slate dress shirt trousers',
      },
    ],
    'Date Night': [
      {
        title: `Evening ${palette.bestColors[2].name} Textured Charm`,
        tagline: 'Effortlessly put-together after-hours aesthetic',
        colorHarmony: [palette.bestColors[2], { name: 'Obsidian', hex: '#111827' }, { name: 'Warm Sand', hex: '#d6c7b2' }],
        items: {
          top: isHot ? `Open-Collar ${palette.bestColors[2].name} Camp Shirt` : `Textured ${palette.bestColors[2].name} Knit Polo`,
          bottom: 'Tailored Black Slim-Straight Trousers',
          footwear: footwearRain || 'Black Leather Chelsea Boots',
          accessories: 'Slim Chain Bracelet & Subtle Woody Fragrance',
        },
        unsplashQuery: 'mens date night evening knit polo black trousers',
      },
      {
        title: 'Mediterranean Candlelight Linen',
        tagline: 'Relaxed luxury with warm undertone contrast',
        colorHarmony: [palette.bestColors[1], { name: 'Ivory', hex: '#f5f0e6' }, { name: 'Tan', hex: '#92400e' }],
        items: {
          top: `Ivory Mandarin-Collar ${fabricNote} Shirt`,
          bottom: 'Pleated Taupe or Warm Khaki Chinos',
          footwear: footwearRain || 'Dark Tan Leather Loafers (No-Show Socks)',
          accessories: 'Gold-Tone Leather Strap Watch & Tortoise Sunglasses',
        },
        unsplashQuery: 'mens evening linen shirt loafers outfit',
      },
      {
        title: 'Sharp Jacket Layering Statement',
        tagline: 'High-contrast evening depth',
        colorHarmony: [palette.bestColors[0], { name: 'Charcoal', hex: '#374151' }, { name: 'Off-White', hex: '#f1f5f9' }],
        items: {
          top: isCold ? 'Wool Cropped Harrington over Ribbed Tee' : 'Unstructured Dark Overshirt over White Crewneck',
          bottom: 'Dark Indigo Selvedge Denim',
          footwear: footwearRain || 'Minimalist White or Black Leather Court Sneakers',
          accessories: 'Chronograph Watch & Minimalist Ring',
        },
        unsplashQuery: 'mens evening jacket dark denim outfit',
      },
    ],
    Traditional: [
      {
        title: 'Regal Ivory & Jewel Nehru Ensemble',
        tagline: 'Timeless festive heritage with tailored crispness',
        colorHarmony: [{ name: 'Ivory Silk', hex: '#f5f0e6' }, palette.bestColors[0], { name: 'Antique Gold', hex: '#b45309' }],
        items: {
          top: `Handloom Ivory Kurta layered with ${palette.bestColors[0].name} Bandhgala / Nehru Jacket`,
          bottom: 'Tailored Off-White Straight Aligarhi Trousers',
          footwear: 'Handcrafted Tan or Black Leather Mojris',
          accessories: 'Silk Pocket Square & Classic Leather Dress Watch',
        },
        unsplashQuery: 'mens indian ethnic kurta nehru jacket',
      },
      {
        title: 'Minimalist Monochrome Festive Kurta',
        tagline: 'Contemporary understated ethnic sophistication',
        colorHarmony: [palette.bestColors[2], { name: 'Charcoal', hex: '#1f2937' }, { name: 'Bronze', hex: '#78350f' }],
        items: {
          top: `Textured Cotton-Silk ${palette.bestColors[2].name} Short Kurta`,
          bottom: 'Black Tailored Chino-Cut Pyjama',
          footwear: 'Embroidered Dark Leather Loafers / Peshawaris',
          accessories: 'Metallic Lapel Pin & Braided Leather Watch',
        },
        unsplashQuery: 'mens black kurta ethnic fashion',
      },
      {
        title: 'Daytime Haldi / Festive Linen Edit',
        tagline: 'Breathable celebration style for warm venues',
        colorHarmony: [{ name: 'Sandstone', hex: '#d6c7b2' }, palette.bestColors[1], { name: 'Cocoa', hex: '#451a03' }],
        items: {
          top: 'Breathable Chikankari or Slub Linen Kurta',
          bottom: 'Relaxed Linen Drawstring Trousers',
          footwear: 'Kolhapuri Leather Sandals',
          accessories: 'Polarized Wayfarers & Wooden Bead Bracelet',
        },
        unsplashQuery: 'mens festive linen kurta outfit',
      },
    ],
  };

  const defaultPack = [
    {
      title: `${vibe} ${palette.bestColors[0].name} Signature`,
      tagline: `Tailored daily rotation built for ${occasion} in ${weather ? `${weather.tempC}°C` : 'all-day'} comfort`,
      colorHarmony: [palette.bestColors[0], palette.bestColors[1], { name: 'Crisp Neutral', hex: '#e5e7eb' }],
      items: {
        top: `${palette.bestColors[0].name} ${fabricNote} Overshirt / Shirt`,
        bottom: 'Tapered Ankle-Length Neutral Chinos',
        footwear: footwearRain || 'Clean Minimalist Leather Sneakers or Loafers',
        accessories: 'Everyday Stainless Steel Watch & Polarized Sunglasses',
      },
      unsplashQuery: `mens ${occasion.toLowerCase()} fashion outfit ${vibe.toLowerCase()}`,
    },
    {
      title: 'Elevated Earth-Tone Contrast',
      tagline: `Balances ${skinTone} undertones with modern drape`,
      colorHarmony: [palette.bestColors[1], palette.bestColors[2], { name: 'Espresso', hex: '#3f2312' }],
      items: {
        top: `Structured ${palette.bestColors[1].name} Textured Polo / Oxford`,
        bottom: 'Relaxed-Tapered Dark Denim or Charcoal Trousers',
        footwear: footwearRain || 'Suede Desert Boots or Penny Loafers',
        accessories: 'Woven Leather Belt & Minimalist Chronograph',
      },
      unsplashQuery: `mens ${occasion.toLowerCase()} smart casual earth tones`,
    },
    {
      title: 'Sharp Layered Capsule Look',
      tagline: `Budget-smart (${budget}) modular styling`,
      colorHarmony: [palette.bestColors[2], { name: 'Graphite', hex: '#334155' }, { name: 'Bone', hex: '#f3f4f6' }],
      items: {
        top: isHot ? `Heavyweight Bone Tee + Open ${palette.bestColors[2].name} Overshirt` : `${palette.bestColors[2].name} Bomber / Chore Jacket over Crewneck`,
        bottom: 'Tailored Drawstring or Pleated Trouser',
        footwear: footwearRain || 'Retro Low-Top Leather Trainers',
        accessories: 'Canvas Tote / Crossbody & Sleek Analog Watch',
      },
      unsplashQuery: `mens streetwear layering ${occasion.toLowerCase()}`,
    },
  ];

  const chosen = blueprints[occasion] || defaultPack;

  return {
    aiSource: 'color_theory_fallback',
    stylistSummary: `Engineered 3 ${occasion} outfits optimized for ${skinTone} skin tone, ${bodyType} build, and ${height} proportions${weather ? ` in ${weather.city} (${weather.tempC}°C, ${weather.condition})` : ''}. ${ownedHint}`,
    skinToneGuide: palette.avoidNote,
    proportionAdvice: `${bodyTip} ${heightTip}`,
    recommendations: chosen.map((rec, idx) => ({
      id: `ai-rec-${idx + 1}`,
      ...rec,
      matchScore: 96 - idx * 3,
      whyItWorks: `${palette.bestColors[0].name} and ${rec.colorHarmony[1]?.name || 'neutral tones'} flatter ${skinTone} undertones while the cut supports a ${bodyType} frame. ${weather ? weather.dressingGuidance : ''}`,
      budgetTip: budget === 'Budget-Friendly'
        ? 'Look for 100% cotton/linen staples at Uniqlo, Zara Basics, or Westside and invest in tailored hemming.'
        : 'Prioritize fabric weight (180+ GSM tees, structured collars) and Goodyear-welted or full-grain footwear.',
    })),
  };
}

export function buildFallbackVisionAnalysis({ occasion = 'Casual', skinTone = 'Wheatish' }) {
  return {
    aiSource: 'color_theory_fallback',
    overallScore: 84,
    verdict: 'Well-Balanced Smart Silhouette with High Upgrade Potential',
    detectedStyle: 'Contemporary Smart Casual',
    detectedPieces: [
      'Structured collared top layer with clean shoulder line',
      'Neutral mid-rise tapered trouser / denim base',
      'Clean low-profile footwear anchoring the silhouette',
    ],
    colorPalette: [
      { name: 'Deep Navy', hex: '#1e3a5f', role: 'Anchor' },
      { name: 'Off-White', hex: '#f3f4f6', role: 'Highlight' },
      { name: 'Warm Tan', hex: '#b45309', role: 'Accent' },
    ],
    strengths: [
      `Good contrast ratio that works naturally for ${skinTone} undertones.`,
      `Appropriate formality level for ${occasion} settings without looking overdressed.`,
      'Clean proportions between upper torso and leg line.',
    ],
    upgradeSuggestions: [
      'Add a structured metallic watch or subtle leather belt to sharpen the waistline break.',
      'Consider a half-tuck or rolled 3/4 sleeve for deliberate visual structure.',
      'Ensure trouser hem hits right at the top of the shoe with zero fabric bunching.',
    ],
    occasionFit: {
      bestFor: [occasion, 'Smart Casual', 'Date Night'],
      avoidFor: ['Black Tie Gala'],
    },
  };
}

export function buildFallbackWardrobeArchitect(wardrobeItems = []) {
  const tops = wardrobeItems.filter((i) => i.category === 'Top');
  const bottoms = wardrobeItems.filter((i) => i.category === 'Bottom');
  const footwear = wardrobeItems.filter((i) => i.category === 'Footwear');
  const outerwear = wardrobeItems.filter((i) => i.category === 'Outerwear');
  const accessories = wardrobeItems.filter((i) => i.category === 'Accessory');

  const categoryCounts = {
    Top: tops.length,
    Bottom: bottoms.length,
    Outerwear: outerwear.length,
    Footwear: footwear.length,
    Accessory: accessories.length,
  };

  const outfits = [];
  if (tops.length > 0 && bottoms.length > 0) {
    for (let i = 0; i < Math.min(3, Math.max(tops.length, bottoms.length)); i++) {
      const top = tops[i % tops.length];
      const bottom = bottoms[i % bottoms.length];
      const shoe = footwear.length > 0 ? footwear[i % footwear.length] : null;
      const layer = outerwear.length > 0 ? outerwear[i % outerwear.length] : null;
      const acc = accessories.length > 0 ? accessories[i % accessories.length] : null;

      outfits.push({
        title: `${top.color} ${top.name} + ${bottom.color} ${bottom.name}`,
        occasion: top.formality === 'Business' || bottom.formality === 'Business' ? 'Office / Interview' : 'Smart Casual / Date',
        piecesUsed: [
          top.name,
          bottom.name,
          ...(layer ? [layer.name] : []),
          ...(shoe ? [shoe.name] : ['Clean Neutral Footwear (recommended)']),
          ...(acc ? [acc.name] : []),
        ],
        stylingNote: `Pair your ${top.color.toLowerCase()} ${top.name} with ${bottom.color.toLowerCase()} ${bottom.name} for balanced contrast.${layer ? ` Layer with your ${layer.name} when indoors or in AC.` : ''}`,
        versatilityRating: shoe ? 92 - i * 3 : 80,
      });
    }
  }

  const missingGaps = [];
  if (bottoms.length < 2) {
    missingGaps.push({
      item: 'Tailored Charcoal or Navy Chinos',
      category: 'Bottom',
      impact: 'Unlocks 5+ Office, Interview, and Date Night combinations with your existing tops.',
      priority: 'High',
    });
  }
  if (outerwear.length === 0) {
    missingGaps.push({
      item: 'Unstructured Navy or Olive Overshirt / Blazer',
      category: 'Outerwear',
      impact: 'Instantly elevates basic tees and shirts into smart-casual layered outfits.',
      priority: 'High',
    });
  }
  if (footwear.length < 2) {
    missingGaps.push({
      item: 'Dark Brown Leather Loafers or White Minimalist Sneakers',
      category: 'Footwear',
      impact: 'Bridges the gap between casual campus/weekend wear and smart evening looks.',
      priority: 'Medium',
    });
  }
  if (accessories.length === 0) {
    missingGaps.push({
      item: 'Minimalist Steel Analog Watch & Full-Grain Belt',
      category: 'Accessory',
      impact: 'Completes the waistline and wrist anchor for high-polish interview impressions.',
      priority: 'Medium',
    });
  }

  const filledCategories = Object.values(categoryCounts).filter((c) => c > 0).length;
  const versatilityScore = Math.min(98, Math.round(35 + filledCategories * 10 + Math.min(wardrobeItems.length, 10) * 1.5));

  return {
    aiSource: 'color_theory_fallback',
    versatilityScore,
    summary: wardrobeItems.length === 0
      ? 'Add items to your digital closet to unlock custom mix-and-match outfits and gap analysis.'
      : `Analyzed ${wardrobeItems.length} owned pieces across ${filledCategories}/5 wardrobe categories. Your closet currently supports ~${Math.max(1, tops.length * Math.max(1, bottoms.length) * Math.max(1, footwear.length))} distinct outfit permutations.`,
    categoryCounts,
    generatedOutfits: outfits,
    missingGaps,
  };
}

export function buildFallbackSemanticSearch(query = '') {
  const q = query.toLowerCase();
  let occasion = 'All';
  let season = 'All Season';

  if (q.includes('interview') || q.includes('job') || q.includes('hr')) occasion = 'Interview';
  else if (q.includes('office') || q.includes('work') || q.includes('meeting') || q.includes('corporate')) occasion = 'Office';
  else if (q.includes('date') || q.includes('dinner') || q.includes('romantic') || q.includes('coffee')) occasion = 'Date Night';
  else if (q.includes('wedding') || q.includes('diwali') || q.includes('ethnic') || q.includes('kurta') || q.includes('festive')) occasion = 'Traditional';
  else if (q.includes('party') || q.includes('club') || q.includes('birthday') || q.includes('night')) occasion = 'Birthday';
  else if (q.includes('college') || q.includes('campus') || q.includes('class')) occasion = 'College';
  else if (q.includes('casual') || q.includes('weekend') || q.includes('brunch')) occasion = 'Casual';

  if (q.includes('rain') || q.includes('monsoon') || q.includes('winter') || q.includes('cold') || q.includes('autumn')) season = 'Autumn / Winter';
  else if (q.includes('summer') || q.includes('hot') || q.includes('linen') || q.includes('beach')) season = 'Summer';
  else if (q.includes('festive') || q.includes('ethnic')) season = 'Festive';

  const aesthetics = [];
  if (q.includes('old money')) aesthetics.push('old money tailored linen loafers');
  if (q.includes('minimal')) aesthetics.push('minimalist neutral');
  if (q.includes('streetwear')) aesthetics.push('mens streetwear oversized');
  if (q.includes('monochrome') || q.includes('all black')) aesthetics.push('monochrome black');

  const unsplashQuery = [
    'mens fashion',
    occasion !== 'All' ? occasion.toLowerCase() : '',
    ...aesthetics,
    query.replace(/[^\w\s]/g, '').trim(),
  ].filter(Boolean).join(' ').slice(0, 80);

  return {
    aiSource: 'color_theory_fallback',
    interpretedIntent: `Interpreted "${query}" as ${occasion === 'All' ? 'versatile menswear' : occasion} styling (${season})`,
    occasion,
    season,
    suggestedColors: q.includes('black') ? ['Black', 'Charcoal'] : ['Navy', 'Ivory', 'Olive'],
    unsplashQuery,
  };
}

export function buildFallbackChatReply(userMessage = '', context = {}) {
  const msg = userMessage.toLowerCase();
  const { wardrobeItems = [], savedOutfits = [], profile = {} } = context;

  if (msg.includes('closet') || msg.includes('wardrobe') || msg.includes('own')) {
    if (wardrobeItems.length === 0) {
      return {
        aiSource: 'color_theory_fallback',
        reply: `Your Digital Closet is currently empty! Head over to **Wardrobe → Digital Closet** and add 3–5 pieces you own (e.g., White Oxford Shirt, Navy Chinos, White Sneakers). Once added, I can mix-and-match exact outfits from your clothes and spot missing high-ROI staples.`,
        suggestedAction: { label: 'Open Digital Closet', href: '/wardrobe' },
      };
    }
    const sample = wardrobeItems.slice(0, 3).map((w) => `${w.color} ${w.name}`).join(', ');
    return {
      aiSource: 'color_theory_fallback',
      reply: `Looking at your Digital Closet (${wardrobeItems.length} items, including ${sample}), your strongest foundation is smart-casual layering. Pair your cleanest neutral top with tapered trousers and keep footwear cohesive with your belt/watch metal. Want a full 3-outfit matrix? Run the **AI Closet Architect** on your Wardrobe page!`,
      suggestedAction: { label: 'Run AI Closet Architect', href: '/wardrobe' },
    };
  }

  if (msg.includes('interview') || msg.includes('job') || msg.includes('office')) {
    return {
      aiSource: 'color_theory_fallback',
      reply: `For interviews, aim one notch sharper than the company's daily dress code:\n\n• **Corporate / Finance:** Navy or Charcoal single-breasted suit, crisp white poplin shirt, dark oxford shoes.\n• **Tech / Startup:** Unstructured navy blazer or overshirt, fine-knit polo or Oxford shirt, tapered chinos, and clean leather loafers or minimal court sneakers.\n• **Pro Tip:** Match belt leather to shoe leather and avoid loud patterns on camera or under office lighting.`,
      suggestedAction: { label: 'Generate Interview Looks', href: '/style-quiz' },
    };
  }

  if (msg.includes('skin') || msg.includes('color') || msg.includes('tone')) {
    const tone = profile.skinTone || 'Wheatish';
    const pal = SKIN_TONE_PALETTES[tone] || SKIN_TONE_PALETTES.Wheatish;
    return {
      aiSource: 'color_theory_fallback',
      reply: `For **${tone}** skin tones, your highest-impact shades are **${pal.bestColors.map((c) => c.name).join(', ')}**.\n\n${pal.avoidNote}\n\nKeep high-contrast neutrals near your collar to brighten your face and anchor the lower half in navy, charcoal, or espresso.`,
      suggestedAction: { label: 'Open Style Architect', href: '/style-quiz' },
    };
  }

  return {
    aiSource: 'color_theory_fallback',
    reply: `Here's a quick styling framework based on your request ("${userMessage.slice(0, 60)}"):\n\n1. **Rule of Three Colors:** Anchor 60% in a neutral (Navy, Charcoal, Beige), 30% in a complementary mid-tone (Olive, Off-White, Slate), and 10% in hardware/accessories.\n2. **Fit First:** Shoulder seams should end right at your acromion bone, and trousers should have zero to minimal break.\n3. **Saved Looks:** You currently have ${savedOutfits.length} saved inspiration pins — check your Wardrobe or upload a look in the Vision Rater for a scored critique!`,
    suggestedAction: { label: 'Try Vision Outfit Rater', href: '/ai-stylist' },
  };
}
