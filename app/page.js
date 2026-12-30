'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useApp } from '@/components/Context/AppContext';
import MasonryGrid from '@/components/MasonryGrid';
import { Sparkles, ArrowRight, Plus, Loader2, Camera, Wand2 } from 'lucide-react';
import './home.css';

export default function HomePage() {
  const {
    outfits: initialOutfits,
    searchQuery,
    aiSearchMode,
    selectedOccasion,
    setSelectedOccasion,
    setIsCreateModalOpen,
    getAiHeaders,
  } = useApp();

  const [liveOutfits, setLiveOutfits] = useState([]);
  const [aiIntent, setAiIntent] = useState(null);
  const [loading, setLoading] = useState(false);

  const categories = ['All', 'Birthday', 'Office', 'Interview', 'Casual', 'Traditional', 'College', 'Date Night'];

  useEffect(() => {
    let isMounted = true;
    const fetchLivePins = async () => {
      setLoading(true);
      try {
        // AI Semantic Vibe Search when AI mode is active and user typed a query
        if (aiSearchMode && searchQuery && searchQuery.trim().length > 2) {
          const res = await fetch('/api/ai/semantic-search', {
            method: 'POST',
            headers: getAiHeaders(),
            body: JSON.stringify({ query: searchQuery }),
          });
          const result = await res.json();
          if (isMounted) {
            setAiIntent(result.intent || null);
            setLiveOutfits(result.data && result.data.length > 0 ? result.data : initialOutfits);
          }
          return;
        }

        setAiIntent(null);
        const params = new URLSearchParams();
        if (selectedOccasion && selectedOccasion !== 'All') {
          params.append('occasion', selectedOccasion);
        }
        if (searchQuery && searchQuery.trim() !== '') {
          params.append('q', searchQuery);
        }

        const res = await fetch(`/api/outfits?${params.toString()}`);
        const result = await res.json();

        if (isMounted) {
          if (result.success && result.data && result.data.length > 0) {
            setLiveOutfits(result.data);
          } else {
            setLiveOutfits(initialOutfits);
          }
        }
      } catch (err) {
        console.error('Error fetching pins:', err);
        if (isMounted) setLiveOutfits(initialOutfits);
      } finally {
        if (isMounted) setLoading(false);
      }
    };

    const timer = setTimeout(() => {
      fetchLivePins();
    }, 350);

    return () => {
      isMounted = false;
      clearTimeout(timer);
    };
  }, [selectedOccasion, searchQuery, aiSearchMode]);

  const displayedOutfits = liveOutfits.length > 0 ? liveOutfits : initialOutfits;

  return (
    <div className="home-container">
      {/* Hero Section */}
      <section className="hero-banner animate-fade-in">
        <div className="hero-badge">
          <Sparkles size={14} />
          <span>AI-Powered Men’s Style Platform</span>
        </div>

        <h1 className="hero-title">
          Discover Your Ideal Outfit Of The Day
        </h1>

        <p className="hero-description">
          Personal AI Style Architect with live weather adaptation, Vision outfit scoring, digital closet gap analysis, and real-time lookbook pins.
        </p>

        <div className="hero-actions">
          <Link href="/style-quiz" className="hero-primary-btn">
            <Sparkles size={18} />
            <span>AI Style Architect</span>
            <ArrowRight size={18} />
          </Link>

          <Link href="/ai-stylist" className="hero-secondary-btn">
            <Camera size={18} color="#8b5cf6" />
            <span>Vision Outfit Rater & Chat</span>
          </Link>

          <Link href="/wardrobe" className="hero-secondary-btn">
            <Wand2 size={18} color="#06b6d4" />
            <span>Digital Closet AI</span>
          </Link>

          <button
            className="hero-secondary-btn"
            onClick={() => setIsCreateModalOpen(true)}
          >
            <Plus size={18} color="#e60023" />
            <span>Publish Pin</span>
          </button>
        </div>
      </section>

      {/* AI Semantic Intent Banner */}
      {aiIntent && (
        <div
          className="glass-panel animate-fade-in"
          style={{
            maxWidth: '1600px',
            margin: '0 auto 20px',
            padding: '14px 20px',
            borderRadius: '16px',
            borderColor: 'rgba(139, 92, 246, 0.4)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: '12px',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', fontSize: '0.92rem' }}>
            <Wand2 size={17} color="#8b5cf6" />
            <span>
              <strong>AI Vibe Intent:</strong> {aiIntent.interpretedIntent}
            </span>
          </div>
          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', fontSize: '0.78rem' }}>
            <span style={{ padding: '4px 10px', borderRadius: '9999px', background: 'rgba(139,92,246,0.18)', color: '#ddd6fe' }}>
              Occasion: {aiIntent.occasion}
            </span>
            <span style={{ padding: '4px 10px', borderRadius: '9999px', background: 'rgba(6,182,212,0.18)', color: '#a5f3fc' }}>
              Season: {aiIntent.season}
            </span>
          </div>
        </div>
      )}

      {/* Occasion Filter Strip */}
      <div className="category-filter-strip">
        {categories.map((cat) => (
          <button
            key={cat}
            className={`filter-badge ${selectedOccasion === cat ? 'active' : ''}`}
            onClick={() => setSelectedOccasion(cat)}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* Loading Indicator */}
      {loading ? (
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '60px 20px', color: 'var(--text-muted)' }}>
          <Loader2 size={36} className="animate-spin" style={{ animation: 'spin 1s linear infinite', color: 'var(--pinterest-red)', marginBottom: '12px' }} />
          <p style={{ fontWeight: 600, fontSize: '0.95rem' }}>
            {aiSearchMode && searchQuery
              ? `AI interpreting "${searchQuery}" & fetching matching pins...`
              : `Fetching fresh ${selectedOccasion !== 'All' ? selectedOccasion : ''} outfit pins from Unsplash API...`}
          </p>
          <style jsx>{`
            @keyframes spin {
              from { transform: rotate(0deg); }
              to { transform: rotate(360deg); }
            }
          `}</style>
        </div>
      ) : (
        <MasonryGrid
          outfits={displayedOutfits}
          title={selectedOccasion === 'All' && !searchQuery ? 'Live Trending Outfit Pins' : searchQuery ? `Search Results for "${searchQuery}"` : `${selectedOccasion} Outfit Suggestions`}
          subtitle={`Showing ${displayedOutfits.length} live fashion recommendations`}
        />
      )}
    </div>
  );
}
