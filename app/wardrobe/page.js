'use client';

import React, { useState, useRef } from 'react';
import { useApp } from '@/components/Context/AppContext';
import MasonryGrid from '@/components/MasonryGrid';
import {
  Bookmark,
  Heart,
  Plus,
  Sparkles,
  Shirt,
  Wand2,
  Trash2,
  Loader2,
  TrendingUp,
  AlertTriangle,
  Camera,
} from 'lucide-react';
import './wardrobe.css';

export default function WardrobePage() {
  const {
    outfits,
    savedOutfits,
    likedOutfits,
    user,
    setIsCreateModalOpen,
    wardrobeItems,
    addWardrobeItem,
    removeWardrobeItem,
    styleProfile,
    getAiHeaders,
  } = useApp();

  const [activeTab, setActiveTab] = useState('closet');
  const [categoryFilter, setCategoryFilter] = useState('All');

  // Add item form state
  const [itemName, setItemName] = useState('');
  const [category, setCategory] = useState('Top');
  const [color, setColor] = useState('Navy');
  const [colorHex, setColorHex] = useState('#1e3a5f');
  const [fabric, setFabric] = useState('Cotton');
  const [formality, setFormality] = useState('Smart Casual');
  const [taggingLoading, setTaggingLoading] = useState(false);

  // AI Architect state
  const [architectLoading, setArchitectLoading] = useState(false);
  const [architectResult, setArchitectResult] = useState(null);
  const photoRef = useRef(null);

  const savedPins = outfits.filter((o) => savedOutfits.includes(o.id));
  const likedPins = outfits.filter((o) => likedOutfits.includes(o.id));
  const userCreatedPins = outfits.filter((o) => o.id.startsWith('custom-'));

  const filteredCloset =
    categoryFilter === 'All'
      ? wardrobeItems
      : wardrobeItems.filter((item) => item.category === categoryFilter);

  const handleAutoTagText = async () => {
    if (!itemName.trim()) return;
    setTaggingLoading(true);
    try {
      const res = await fetch('/api/ai/auto-tag', {
        method: 'POST',
        headers: getAiHeaders(),
        credentials: 'include',
        body: JSON.stringify({ description: itemName }),
      });
      if (res.status === 401) {
        alert('Please log in to use AI auto-tagging.');
        return;
      }
      const data = await res.json();
      if (data.success && data.item) {
        setItemName(data.item.name);
        setCategory(data.item.category);
        setColor(data.item.color);
        setColorHex(data.item.colorHex || '#1e3a5f');
        setFabric(data.item.fabric || 'Cotton');
        setFormality(data.item.formality || 'Smart Casual');
      }
    } catch (err) {
      console.error('Auto-tag error:', err);
    } finally {
      setTaggingLoading(false);
    }
  };

  const handleAutoTagImage = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = async () => {
      const dataUrl = String(reader.result);
      const [meta, b64] = dataUrl.split(',');
      const mimeMatch = meta.match(/data:(.*?);base64/);
      setTaggingLoading(true);
      try {
        const res = await fetch('/api/ai/auto-tag', {
          method: 'POST',
          headers: getAiHeaders(),
          credentials: 'include',
          body: JSON.stringify({
            imageBase64: b64,
            mimeType: mimeMatch ? mimeMatch[1] : 'image/jpeg',
            description: itemName,
          }),
        });
        if (res.status === 401) {
          alert('Please log in to use AI photo auto-tagging.');
          return;
        }
        const data = await res.json();
        if (data.success && data.item) {
          setItemName(data.item.name);
          setCategory(data.item.category);
          setColor(data.item.color);
          setColorHex(data.item.colorHex || '#1e3a5f');
          setFabric(data.item.fabric || 'Cotton');
          setFormality(data.item.formality || 'Smart Casual');
        }
      } catch (err) {
        console.error('Image auto-tag error:', err);
      } finally {
        setTaggingLoading(false);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleAddClosetItem = async (e) => {
    e.preventDefault();
    if (!itemName.trim()) return;
    await addWardrobeItem({
      name: itemName.trim(),
      category,
      color,
      colorHex,
      fabric,
      formality,
      season: 'All Season',
    });
    setItemName('');
    setArchitectResult(null);
  };

  const handleRunArchitect = async () => {
    setArchitectLoading(true);
    try {
      const res = await fetch('/api/ai/wardrobe-architect', {
        method: 'POST',
        headers: getAiHeaders(),
        credentials: 'include',
        body: JSON.stringify({
          wardrobeItems,
          profile: styleProfile,
        }),
      });
      if (res.status === 401) {
        alert('Please log in to run AI Closet Architect on your saved wardrobe.');
        return;
      }
      const data = await res.json();
      if (data.success) {
        setArchitectResult(data);
      }
    } catch (err) {
      console.error('Wardrobe Architect error:', err);
    } finally {
      setArchitectLoading(false);
    }
  };

  const getDisplayedOutfits = () => {
    if (activeTab === 'saved') return savedPins;
    if (activeTab === 'liked') return likedPins;
    return userCreatedPins;
  };

  return (
    <div className="wardrobe-container animate-fade-in">
      {/* Profile Banner */}
      <div className="wardrobe-profile-card glass-panel">
        <img
          src={
            user?.avatar ||
            'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=150&q=80'
          }
          alt="User Profile"
          className="profile-avatar-lg"
        />
        <div className="profile-info">
          <h1>{user ? user.name : 'Personal Wardrobe & AI Closet'}</h1>
          <p>
            {user ? `@${user.name.toLowerCase().replace(/\s+/g, '_')} • ` : ''}
            {wardrobeItems.length} owned items • {savedPins.length} saved pins
          </p>
        </div>

        <button
          onClick={() => setIsCreateModalOpen(true)}
          className="new-pin-cta"
        >
          <Plus size={18} />
          <span>New Pin</span>
        </button>
      </div>

      {/* Wardrobe Navigation Tabs */}
      <div className="wardrobe-tabs">
        <button
          className={`wardrobe-tab-btn ${activeTab === 'closet' ? 'active' : ''}`}
          onClick={() => setActiveTab('closet')}
        >
          <Shirt size={16} />
          <span>Digital Closet ({wardrobeItems.length})</span>
        </button>

        <button
          className={`wardrobe-tab-btn ${activeTab === 'saved' ? 'active' : ''}`}
          onClick={() => setActiveTab('saved')}
        >
          <Bookmark size={16} />
          <span>Saved Pins ({savedPins.length})</span>
        </button>

        <button
          className={`wardrobe-tab-btn ${activeTab === 'liked' ? 'active' : ''}`}
          onClick={() => setActiveTab('liked')}
        >
          <Heart size={16} />
          <span>Liked Outfits ({likedPins.length})</span>
        </button>

        <button
          className={`wardrobe-tab-btn ${activeTab === 'created' ? 'active' : ''}`}
          onClick={() => setActiveTab('created')}
        >
          <Sparkles size={16} />
          <span>My Created Pins ({userCreatedPins.length})</span>
        </button>
      </div>

      {/* DIGITAL CLOSET + AI ARCHITECT TAB */}
      {activeTab === 'closet' ? (
        <div className="closet-workspace">
          {/* Left Column: Add Item & AI Trigger */}
          <div className="closet-sidebar">
            <form onSubmit={handleAddClosetItem} className="closet-form-card glass-panel">
              <h3>Add Item to Digital Closet</h3>
              <p className="closet-sub">
                Type a garment or upload a photo — AI can auto-detect category, color & formality.
              </p>

              <div className="closet-input-row">
                <input
                  type="text"
                  value={itemName}
                  onChange={(e) => setItemName(e.target.value)}
                  placeholder="e.g. Olive Linen Overshirt"
                  required
                />
                <button
                  type="button"
                  className="ai-tag-btn"
                  onClick={handleAutoTagText}
                  disabled={taggingLoading || !itemName.trim()}
                  title="Auto-detect attributes from name"
                >
                  {taggingLoading ? <Loader2 size={15} className="spin-icon" /> : <Wand2 size={15} />}
                  <span>AI Fill</span>
                </button>
              </div>

              <button
                type="button"
                className="photo-tag-btn"
                onClick={() => photoRef.current?.click()}
                disabled={taggingLoading}
              >
                <Camera size={15} />
                <span>Scan Garment Photo with AI</span>
              </button>
              <input ref={photoRef} type="file" accept="image/*" onChange={handleAutoTagImage} hidden />

              <div className="closet-form-grid">
                <div>
                  <label>Category</label>
                  <select value={category} onChange={(e) => setCategory(e.target.value)}>
                    <option value="Top">Top</option>
                    <option value="Bottom">Bottom</option>
                    <option value="Outerwear">Outerwear</option>
                    <option value="Footwear">Footwear</option>
                    <option value="Accessory">Accessory</option>
                  </select>
                </div>

                <div>
                  <label>Formality</label>
                  <select value={formality} onChange={(e) => setFormality(e.target.value)}>
                    <option value="Casual">Casual</option>
                    <option value="Smart Casual">Smart Casual</option>
                    <option value="Business">Business</option>
                    <option value="Formal">Formal</option>
                    <option value="Traditional">Traditional</option>
                    <option value="Streetwear">Streetwear</option>
                  </select>
                </div>

                <div>
                  <label>Color</label>
                  <input type="text" value={color} onChange={(e) => setColor(e.target.value)} />
                </div>

                <div>
                  <label>Fabric</label>
                  <input type="text" value={fabric} onChange={(e) => setFabric(e.target.value)} />
                </div>
              </div>

              <button type="submit" className="add-closet-btn">
                <Plus size={17} />
                <span>Add to Closet</span>
              </button>
            </form>

            {/* AI Closet Architect CTA */}
            <div className="architect-cta-card glass-panel">
              <div className="architect-cta-head">
                <Sparkles size={20} color="#8b5cf6" />
                <div>
                  <h4>AI Closet Architect</h4>
                  <span>Mix & match owned clothes + find missing staples</span>
                </div>
              </div>
              <button
                className="run-architect-btn"
                onClick={handleRunArchitect}
                disabled={architectLoading || wardrobeItems.length === 0}
              >
                {architectLoading ? (
                  <>
                    <Loader2 size={17} className="spin-icon" />
                    <span>Building Outfit Matrix...</span>
                  </>
                ) : (
                  <>
                    <Wand2 size={17} />
                    <span>Generate Outfits & Gap Analysis</span>
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Right Column: Inventory + AI Results */}
          <div className="closet-main">
            {/* AI Architect Output */}
            {architectResult && (
              <div className="architect-results glass-panel animate-fade-in">
                <div className="architect-summary-bar">
                  <div>
                    <span className="versatility-label">Wardrobe Versatility Score</span>
                    <div className="versatility-score">
                      <strong>{architectResult.versatilityScore}</strong>
                      <span>/ 100</span>
                    </div>
                  </div>
                  <p>{architectResult.summary}</p>
                </div>

                {/* Generated Outfits from Owned Items */}
                {architectResult.generatedOutfits?.length > 0 && (
                  <div className="architect-section">
                    <h4>
                      <TrendingUp size={16} color="#10b981" /> AI Mix-and-Match Outfits from Your Closet
                    </h4>
                    <div className="owned-outfits-grid">
                      {architectResult.generatedOutfits.map((fit, idx) => (
                        <div key={idx} className="owned-outfit-card">
                          <div className="owned-outfit-top">
                            <span className="occ-tag">{fit.occasion}</span>
                            <span className="rating-tag">{fit.versatilityRating}% Fit</span>
                          </div>
                          <h5>{fit.title}</h5>
                          <div className="pieces-pills">
                            {fit.piecesUsed?.map((p, i) => (
                              <span key={i}>{p}</span>
                            ))}
                          </div>
                          <p>{fit.stylingNote}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Wardrobe Gap Analyzer */}
                {architectResult.missingGaps?.length > 0 && (
                  <div className="architect-section">
                    <h4>
                      <AlertTriangle size={16} color="#f59e0b" /> High-ROI Wardrobe Gaps Detected
                    </h4>
                    <div className="gaps-list">
                      {architectResult.missingGaps.map((gap, idx) => (
                        <div key={idx} className="gap-item">
                          <span className={`priority-pill ${gap.priority?.toLowerCase()}`}>
                            {gap.priority} Priority
                          </span>
                          <div>
                            <strong>
                              {gap.item} ({gap.category})
                            </strong>
                            <p>{gap.impact}</p>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Category Filter Strip */}
            <div className="closet-filter-strip">
              {['All', 'Top', 'Bottom', 'Outerwear', 'Footwear', 'Accessory'].map((cat) => (
                <button
                  key={cat}
                  className={`closet-filter-btn ${categoryFilter === cat ? 'active' : ''}`}
                  onClick={() => setCategoryFilter(cat)}
                >
                  {cat}
                </button>
              ))}
            </div>

            {/* Closet Items Grid */}
            {filteredCloset.length === 0 ? (
              <div className="empty-closet glass-panel">
                <Shirt size={36} color="#6b7280" />
                <p>No items in this category yet. Add clothes on the left to build your digital closet.</p>
              </div>
            ) : (
              <div className="closet-items-grid">
                {filteredCloset.map((item) => (
                  <div key={item.id} className="closet-item-card glass-panel">
                    <div className="closet-item-top">
                      <span
                        className="item-color-dot"
                        style={{ backgroundColor: item.colorHex || '#4b5563' }}
                      />
                      <span className="item-cat-badge">{item.category}</span>
                      <button
                        className="remove-item-btn"
                        onClick={() => removeWardrobeItem(item.id)}
                        title="Remove from closet"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                    <h4>{item.name}</h4>
                    <div className="closet-item-meta">
                      <span>{item.color}</span>
                      <span>•</span>
                      <span>{item.fabric}</span>
                      <span>•</span>
                      <span>{item.formality}</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      ) : (
        <MasonryGrid outfits={getDisplayedOutfits()} />
      )}
    </div>
  );
}
