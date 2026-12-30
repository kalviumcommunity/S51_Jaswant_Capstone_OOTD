'use client';

import React, { useState, useEffect } from 'react';
import { useApp } from '@/components/Context/AppContext';
import { X, Heart, Bookmark, Share2, Sparkles, ShieldCheck, Wand2, Loader2 } from 'lucide-react';
import './OutfitDetailModal.css';

export default function OutfitDetailModal() {
  const {
    activeOutfitModal,
    setActiveOutfitModal,
    savedOutfits,
    likedOutfits,
    toggleSave,
    toggleLike,
    styleProfile,
    wardrobeItems,
    getAiHeaders,
  } = useApp();

  const [aiBreakdown, setAiBreakdown] = useState(null);
  const [aiLoading, setAiLoading] = useState(false);

  useEffect(() => {
    setAiBreakdown(null);
    setAiLoading(false);
  }, [activeOutfitModal?.id]);

  if (!activeOutfitModal) return null;

  const outfit = activeOutfitModal;
  const isSaved = savedOutfits.includes(outfit.id);
  const isLiked = likedOutfits.includes(outfit.id);

  const handleShare = () => {
    if (navigator.share) {
      navigator
        .share({
          title: outfit.title,
          text: `OOTD Outfit Suggestion: ${outfit.title}`,
          url: window.location.href,
        })
        .catch(() => {});
    } else {
      navigator.clipboard.writeText(window.location.href);
      alert('Link copied to clipboard!');
    }
  };

  const handleAskAiPersonalize = async () => {
    setAiLoading(true);
    try {
      const prompt = `Critique and personalize this outfit pin for my profile (${styleProfile.skinTone} skin tone, ${styleProfile.bodyType} build, ${styleProfile.height} height):
Title: ${outfit.title}
Occasion: ${outfit.occasion}
Top: ${outfit.items?.top || 'N/A'}
Bottom: ${outfit.items?.bottom || 'N/A'}
Footwear: ${outfit.items?.footwear || 'N/A'}
Give: 1) Fit score for my body type, 2) Color harmony check for my skin tone, 3) One budget-smart swap or upgrade.`;

      const res = await fetch('/api/ai/chat', {
        method: 'POST',
        headers: getAiHeaders(),
        body: JSON.stringify({
          messages: [{ role: 'user', content: prompt }],
          profile: styleProfile,
          wardrobeItems,
          savedOutfits,
        }),
      });
      const data = await res.json();
      if (data.success) {
        setAiBreakdown(data.reply);
      }
    } catch (err) {
      console.error('Modal AI breakdown error:', err);
    } finally {
      setAiLoading(false);
    }
  };

  return (
    <div className="modal-backdrop animate-fade-in" onClick={() => setActiveOutfitModal(null)}>
      <div className="modal-content glass-panel animate-scale-up" onClick={(e) => e.stopPropagation()}>
        <button className="modal-close-btn" onClick={() => setActiveOutfitModal(null)}>
          <X size={20} />
        </button>

        <div className="modal-body-grid">
          <div className="modal-image-column">
            <img src={outfit.imageUrl} alt={outfit.title} className="modal-outfit-img" />
            <div className="image-occasion-tag">
              <span>{outfit.occasion} Look</span>
            </div>
          </div>

          <div className="modal-details-column">
            <div className="modal-top-bar">
              <div className="author-badge">
                <img src={outfit.author.avatar} alt={outfit.author.name} className="modal-author-avatar" />
                <div>
                  <h4 className="modal-author-name">{outfit.author.name}</h4>
                  <span className="modal-author-user">{outfit.author.username}</span>
                </div>
              </div>

              <div className="modal-actions">
                <button
                  className={`modal-like-btn ${isLiked ? 'liked' : ''}`}
                  onClick={() => toggleLike(outfit.id)}
                >
                  <Heart size={18} fill={isLiked ? '#ef4444' : 'none'} />
                  <span>{outfit.likesCount}</span>
                </button>

                <button className="modal-share-btn" onClick={handleShare}>
                  <Share2 size={18} />
                </button>

                <button
                  className={`modal-save-btn ${isSaved ? 'saved' : ''}`}
                  onClick={() => toggleSave(outfit.id)}
                >
                  <Bookmark size={18} />
                  <span>{isSaved ? 'Saved to Wardrobe' : 'Save Pin'}</span>
                </button>
              </div>
            </div>

            <h1 className="modal-title">{outfit.title}</h1>
            <p className="modal-description">{outfit.description}</p>

            {/* AI Personalize Panel */}
            <div className="modal-ai-box">
              <div className="modal-ai-header">
                <span>
                  <Wand2 size={15} color="#8b5cf6" /> AI Profile Fit Check ({styleProfile.skinTone} • {styleProfile.bodyType})
                </span>
                <button
                  className="modal-ai-btn"
                  onClick={handleAskAiPersonalize}
                  disabled={aiLoading}
                >
                  {aiLoading ? <Loader2 size={14} className="spin-icon" /> : <Sparkles size={14} />}
                  <span>{aiLoading ? 'Analyzing...' : aiBreakdown ? 'Refresh AI Advice' : 'Ask AI Stylist'}</span>
                </button>
              </div>
              {aiBreakdown && <div className="modal-ai-reply">{aiBreakdown}</div>}
            </div>

            {outfit.items && (
              <div className="pieces-breakdown-card">
                <div className="breakdown-header">
                  <Sparkles size={18} className="breakdown-icon" />
                  <h3>Outfit Pieces Breakdown</h3>
                </div>

                <div className="pieces-list">
                  <div className="piece-item">
                    <span className="piece-label">Topwear</span>
                    <span className="piece-value">{outfit.items.top}</span>
                  </div>
                  <div className="piece-item">
                    <span className="piece-label">Bottomwear</span>
                    <span className="piece-value">{outfit.items.bottom}</span>
                  </div>
                  <div className="piece-item">
                    <span className="piece-label">Footwear</span>
                    <span className="piece-value">{outfit.items.footwear}</span>
                  </div>
                  <div className="piece-item">
                    <span className="piece-label">Accessories</span>
                    <span className="piece-value">{outfit.items.accessories}</span>
                  </div>
                </div>
              </div>
            )}

            {outfit.fitGuide && (
              <div className="fit-guide-container">
                {outfit.fitGuide.stylingTip && (
                  <div className="styling-tip-box">
                    <ShieldCheck size={18} className="tip-icon" />
                    <div>
                      <strong>Pro Styling Tip:</strong> {outfit.fitGuide.stylingTip}
                    </div>
                  </div>
                )}

                <div className="compatibility-tags">
                  {outfit.fitGuide.recommendedBodyTypes && (
                    <div className="tag-group">
                      <span className="tag-group-label">Body Fit:</span>
                      {outfit.fitGuide.recommendedBodyTypes.map((type, idx) => (
                        <span key={idx} className="spec-tag">{type}</span>
                      ))}
                    </div>
                  )}

                  {outfit.fitGuide.recommendedSkinTones && (
                    <div className="tag-group">
                      <span className="tag-group-label">Skin Tone Match:</span>
                      {outfit.fitGuide.recommendedSkinTones.map((tone, idx) => (
                        <span key={idx} className="spec-tag tone-tag">{tone}</span>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}

            {outfit.tags && (
              <div className="modal-hashtags">
                {outfit.tags.map((tag, i) => (
                  <span key={i} className="hashtag">#{tag}</span>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
