'use client';

import React, { useState } from 'react';
import { useApp } from '@/components/Context/AppContext';
import MasonryGrid from '@/components/MasonryGrid';
import {
  Sparkles,
  CheckCircle2,
  ArrowRight,
  RotateCcw,
  CloudSun,
  MapPin,
  Loader2,
  Palette,
  Shirt,
  BookmarkPlus,
  Check,
  Cpu,
} from 'lucide-react';
import './quiz.css';

export default function StyleQuizPage() {
  const { styleProfile, setStyleProfile, wardrobeItems, addOutfitPin, getAiHeaders } = useApp();

  const [occasion, setOccasion] = useState('Interview');
  const [skinTone, setSkinTone] = useState(styleProfile?.skinTone || 'Wheatish');
  const [bodyType, setBodyType] = useState(styleProfile?.bodyType || 'Athletic');
  const [height, setHeight] = useState(styleProfile?.height || "5'7\" - 6'0\"");
  const [vibe, setVibe] = useState(styleProfile?.vibe || 'Modern Minimalist');
  const [budget, setBudget] = useState('Mid-Range');
  const [city, setCity] = useState(styleProfile?.city || '');

  const [loading, setLoading] = useState(false);
  const [aiResult, setAiResult] = useState(null);
  const [savedBlueprintIds, setSavedBlueprintIds] = useState([]);

  const occasions = ['Interview', 'Office', 'Date Night', 'Casual', 'Traditional', 'College', 'Birthday'];
  const skinTones = ['Fair', 'Wheatish', 'Dusky', 'Deep'];
  const bodyTypes = ['Athletic', 'Lean', 'Average', 'Muscular'];
  const heights = ["Below 5'7\"", "5'7\" - 6'0\"", "Above 6'0\""];
  const vibes = ['Modern Minimalist', 'Old Money', 'Executive Classic', 'Streetwear Edge'];
  const budgets = ['Budget-Friendly', 'Mid-Range', 'Luxury'];

  const handleMatch = async (e) => {
    e.preventDefault();
    setLoading(true);
    setStyleProfile({ skinTone, bodyType, height, vibe, city });

    try {
      const res = await fetch('/api/ai/style-recommend', {
        method: 'POST',
        headers: getAiHeaders(),
        body: JSON.stringify({
          occasion,
          skinTone,
          bodyType,
          height,
          vibe,
          budget,
          city,
          wardrobeItems,
        }),
      });
      const data = await res.json();
      if (data.success) {
        setAiResult(data);
      }
    } catch (err) {
      console.error('AI Style Architect error:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleSaveBlueprint = async (rec, idx) => {
    if (savedBlueprintIds.includes(rec.id)) return;
    const fallbackPinImage =
      aiResult?.visualPins?.[idx]?.imageUrl ||
      'https://images.unsplash.com/photo-1617137984095-74e4e5e3613f?auto=format&fit=crop&w=800&q=80';

    const res = await addOutfitPin({
      title: rec.title,
      description: `${rec.tagline}. ${rec.whyItWorks}`,
      imageUrl: fallbackPinImage,
      occasion,
      colorPalette: rec.colorHarmony?.map((c) => c.name).join(' & ') || 'AI Curated',
      season: aiResult?.weather?.tempC >= 28 ? 'Summer' : 'All Season',
      items: rec.items,
      fitGuide: {
        recommendedBodyTypes: [bodyType],
        recommendedSkinTones: [skinTone],
        stylingTip: rec.whyItWorks,
      },
      tags: ['AIStylist', occasion.replace(/\s+/g, ''), vibe.replace(/\s+/g, '')],
    });
    if (!res?.success) {
      alert(res?.error || 'Please log in to save AI blueprints to your account.');
      return;
    }
    setSavedBlueprintIds((prev) => [...prev, rec.id]);
  };

  return (
    <div className="quiz-container animate-fade-in">
      {!aiResult ? (
        <div className="quiz-card glass-panel">
          <div className="quiz-title-box">
            <div className="quiz-icon">
              <Sparkles size={28} />
            </div>
            <h1>AI Style Architect</h1>
            <p>
              Real-time weather adaptation, skin-tone color theory, body proportion engineering, and live visual lookbook matching.
            </p>
          </div>

          <form onSubmit={handleMatch}>
            {/* Step 1: Occasion */}
            <div className="quiz-step-section">
              <div className="quiz-step-label">
                <CheckCircle2 size={16} color="#8b5cf6" />
                <span>1. Select Event / Occasion</span>
              </div>
              <div className="option-pills-grid">
                {occasions.map((occ) => (
                  <button
                    key={occ}
                    type="button"
                    className={`quiz-option-btn ${occasion === occ ? 'selected' : ''}`}
                    onClick={() => setOccasion(occ)}
                  >
                    {occ}
                  </button>
                ))}
              </div>
            </div>

            {/* Step 2: Skin Tone */}
            <div className="quiz-step-section">
              <div className="quiz-step-label">
                <CheckCircle2 size={16} color="#06b6d4" />
                <span>2. Select Your Skin Tone (Color Theory Mapping)</span>
              </div>
              <div className="option-pills-grid">
                {skinTones.map((tone) => (
                  <button
                    key={tone}
                    type="button"
                    className={`quiz-option-btn ${skinTone === tone ? 'selected' : ''}`}
                    onClick={() => setSkinTone(tone)}
                  >
                    {tone}
                  </button>
                ))}
              </div>
            </div>

            {/* Step 3: Body Type */}
            <div className="quiz-step-section">
              <div className="quiz-step-label">
                <CheckCircle2 size={16} color="#e60023" />
                <span>3. Select Body Build</span>
              </div>
              <div className="option-pills-grid">
                {bodyTypes.map((type) => (
                  <button
                    key={type}
                    type="button"
                    className={`quiz-option-btn ${bodyType === type ? 'selected' : ''}`}
                    onClick={() => setBodyType(type)}
                  >
                    {type}
                  </button>
                ))}
              </div>
            </div>

            {/* Step 4: Height */}
            <div className="quiz-step-section">
              <div className="quiz-step-label">
                <CheckCircle2 size={16} color="#a855f7" />
                <span>4. Select Height Range</span>
              </div>
              <div className="option-pills-grid">
                {heights.map((h) => (
                  <button
                    key={h}
                    type="button"
                    className={`quiz-option-btn ${height === h ? 'selected' : ''}`}
                    onClick={() => setHeight(h)}
                  >
                    {h}
                  </button>
                ))}
              </div>
            </div>

            {/* Step 5: Aesthetic Vibe & Budget */}
            <div className="quiz-dual-grid">
              <div className="quiz-step-section">
                <div className="quiz-step-label">
                  <Palette size={16} color="#f59e0b" />
                  <span>5. Style Aesthetic</span>
                </div>
                <div className="option-pills-grid compact">
                  {vibes.map((v) => (
                    <button
                      key={v}
                      type="button"
                      className={`quiz-option-btn ${vibe === v ? 'selected' : ''}`}
                      onClick={() => setVibe(v)}
                    >
                      {v}
                    </button>
                  ))}
                </div>
              </div>

              <div className="quiz-step-section">
                <div className="quiz-step-label">
                  <Shirt size={16} color="#10b981" />
                  <span>6. Budget Tier & Live City Weather</span>
                </div>
                <div className="option-pills-grid compact" style={{ marginBottom: '12px' }}>
                  {budgets.map((b) => (
                    <button
                      key={b}
                      type="button"
                      className={`quiz-option-btn ${budget === b ? 'selected' : ''}`}
                      onClick={() => setBudget(b)}
                    >
                      {b}
                    </button>
                  ))}
                </div>
                <div className="city-input-wrap">
                  <MapPin size={16} className="city-pin-icon" />
                  <input
                    type="text"
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    placeholder="Optional city for live weather (e.g. Bangalore, Mumbai, London)..."
                    className="city-weather-input"
                  />
                </div>
              </div>
            </div>

            <button type="submit" className="quiz-submit-btn" disabled={loading}>
              {loading ? (
                <>
                  <Loader2 size={20} className="spin-icon" />
                  <span>Engineering AI Outfits & Live Weather Fit...</span>
                </>
              ) : (
                <>
                  <span>Generate AI Outfit Blueprints</span>
                  <ArrowRight size={20} />
                </>
              )}
            </button>
          </form>
        </div>
      ) : (
        <div className="ai-results-wrapper">
          {/* Header & Retake */}
          <div className="ai-results-header">
            <div>
              <div className="ai-engine-pill">
                <Cpu size={14} />
                <span>
                  {aiResult.aiSource === 'gemini_live'
                    ? `Powered by Gemini (${aiResult.modelUsed || 'Flash'})`
                    : 'Color-Theory & Proportion Engine'}
                </span>
              </div>
              <h2 className="ai-results-title">Your AI-Engineered {occasion} Lookbook</h2>
              <p className="ai-results-subtitle">
                {skinTone} skin tone • {bodyType} build • {height} • {vibe}
              </p>
            </div>

            <button onClick={() => setAiResult(null)} className="retake-btn">
              <RotateCcw size={16} />
              <span>Reconfigure Profile</span>
            </button>
          </div>

          {/* Live Weather & Stylist Briefing */}
          <div className="ai-briefing-grid">
            <div className="briefing-card glass-panel">
              <h3>
                <Sparkles size={16} color="#8b5cf6" /> AI Stylist Briefing
              </h3>
              <p>{aiResult.stylistSummary}</p>
              <div className="briefing-notes">
                <div>
                  <strong>Color Theory:</strong> {aiResult.skinToneGuide}
                </div>
                <div>
                  <strong>Proportion Rules:</strong> {aiResult.proportionAdvice}
                </div>
              </div>
            </div>

            {aiResult.weather && (
              <div className="weather-card glass-panel">
                <div className="weather-top">
                  <CloudSun size={28} color="#06b6d4" />
                  <div>
                    <span className="weather-city">{aiResult.weather.city}</span>
                    <div className="weather-temp">
                      {aiResult.weather.tempC}°C <span>({aiResult.weather.condition})</span>
                    </div>
                  </div>
                </div>
                <p className="weather-advice">{aiResult.weather.dressingGuidance}</p>
              </div>
            )}
          </div>

          {/* 3 AI Outfit Blueprint Cards */}
          <div className="blueprints-grid">
            {aiResult.recommendations?.map((rec, idx) => {
              const isSaved = savedBlueprintIds.includes(rec.id);
              return (
                <div key={rec.id || idx} className="blueprint-card glass-panel">
                  <div className="blueprint-top">
                    <span className="match-score-badge">{rec.matchScore || 94}% Match</span>
                    <button
                      className={`save-blueprint-btn ${isSaved ? 'saved' : ''}`}
                      onClick={() => handleSaveBlueprint(rec, idx)}
                    >
                      {isSaved ? <Check size={14} /> : <BookmarkPlus size={14} />}
                      <span>{isSaved ? 'Saved Pin' : 'Save Look'}</span>
                    </button>
                  </div>

                  <h3>{rec.title}</h3>
                  <p className="blueprint-tagline">{rec.tagline}</p>

                  {/* Color Swatches */}
                  {rec.colorHarmony && (
                    <div className="swatch-row">
                      {rec.colorHarmony.map((c, i) => (
                        <div key={i} className="swatch-chip">
                          <span className="swatch-dot" style={{ backgroundColor: c.hex }} />
                          <span>{c.name}</span>
                        </div>
                      ))}
                    </div>
                  )}

                  {/* Pieces */}
                  <div className="blueprint-pieces">
                    <div>
                      <span>Top</span>
                      <strong>{rec.items?.top}</strong>
                    </div>
                    <div>
                      <span>Bottom</span>
                      <strong>{rec.items?.bottom}</strong>
                    </div>
                    <div>
                      <span>Footwear</span>
                      <strong>{rec.items?.footwear}</strong>
                    </div>
                    <div>
                      <span>Accessories</span>
                      <strong>{rec.items?.accessories}</strong>
                    </div>
                  </div>

                  <div className="blueprint-reasoning">
                    <p>
                      <strong>Why it works:</strong> {rec.whyItWorks}
                    </p>
                    <p className="budget-note">
                      <strong>Smart Buy Tip:</strong> {rec.budgetTip}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Matching Visual Lookbook Pins */}
          {aiResult.visualPins && aiResult.visualPins.length > 0 && (
            <div style={{ marginTop: '36px' }}>
              <MasonryGrid
                outfits={aiResult.visualPins}
                title="Visual Inspiration Matching Your AI Blueprints"
                subtitle="Click any pin to inspect full breakdown or ask AI to customize it for your profile"
              />
            </div>
          )}
        </div>
      )}
    </div>
  );
}
