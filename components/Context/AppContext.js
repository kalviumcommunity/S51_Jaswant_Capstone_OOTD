'use client';

import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { INITIAL_OUTFITS } from '@/lib/mockOutfits';

const AppContext = createContext();

const DEFAULT_PROFILE = {
  skinTone: 'Wheatish',
  bodyType: 'Athletic',
  height: "5'7\" - 6'0\"",
  vibe: 'Modern Minimalist',
  city: '',
};

const STARTER_CLOSET = [
  {
    id: 'closet-seed-1',
    name: 'Crisp White Oxford Shirt',
    category: 'Top',
    color: 'White',
    colorHex: '#f8fafc',
    fabric: 'Cotton',
    formality: 'Smart Casual',
    season: 'All Season',
  },
  {
    id: 'closet-seed-2',
    name: 'Tailored Navy Chinos',
    category: 'Bottom',
    color: 'Navy',
    colorHex: '#1e3a5f',
    fabric: 'Cotton',
    formality: 'Business',
    season: 'All Season',
  },
  {
    id: 'closet-seed-3',
    name: 'Minimalist White Leather Sneakers',
    category: 'Footwear',
    color: 'White',
    colorHex: '#e5e7eb',
    fabric: 'Leather',
    formality: 'Casual',
    season: 'All Season',
  },
];

export function AppProvider({ children }) {
  const [outfits, setOutfits] = useState(INITIAL_OUTFITS);
  const [savedOutfits, setSavedOutfits] = useState([]);
  const [likedOutfits, setLikedOutfits] = useState([]);
  const [wardrobeItems, setWardrobeItems] = useState(STARTER_CLOSET);
  const [styleProfile, setStyleProfile] = useState(DEFAULT_PROFILE);
  const [activeOutfitModal, setActiveOutfitModal] = useState(null);
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [user, setUser] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [aiSearchMode, setAiSearchMode] = useState(false);
  const [selectedOccasion, setSelectedOccasion] = useState('All');

  const loadAuthenticatedWardrobe = useCallback(async () => {
    try {
      const res = await fetch('/api/wardrobe', { credentials: 'include' });
      if (!res.ok) return;
      const data = await res.json();
      if (data.success && Array.isArray(data.data)) {
        setWardrobeItems(data.data);
      }
    } catch {
      // Leave current state intact on transient network failure
    }
  }, []);

  const refreshSession = useCallback(async () => {
    try {
      const res = await fetch('/api/auth/me', { credentials: 'include' });
      if (!res.ok) {
        setUser(null);
        return;
      }
      const data = await res.json();
      if (data.authenticated && data.user) {
        setUser(data.user);
        setSavedOutfits(Array.isArray(data.user.savedOutfits) ? data.user.savedOutfits : []);
        setLikedOutfits(Array.isArray(data.user.likedOutfits) ? data.user.likedOutfits : []);
        await loadAuthenticatedWardrobe();
      } else {
        setUser(null);
      }
    } catch {
      setUser(null);
    } finally {
      setAuthLoading(false);
    }
  }, [loadAuthenticatedWardrobe]);

  // Clear legacy insecure localStorage/sessionStorage keys and hydrate real server session
  useEffect(() => {
    try {
      localStorage.removeItem('ootd_user');
      sessionStorage.removeItem('ootd_gemini_key');

      const saved = localStorage.getItem('ootd_saved_pins');
      const liked = localStorage.getItem('ootd_liked_pins');
      const profile = localStorage.getItem('ootd_style_profile');

      if (saved) setSavedOutfits(JSON.parse(saved));
      if (liked) setLikedOutfits(JSON.parse(liked));
      if (profile) setStyleProfile({ ...DEFAULT_PROFILE, ...JSON.parse(profile) });
    } catch {
      // Ignore malformed client preferences
    }

    refreshSession();
  }, [refreshSession]);

  // Sync non-sensitive guest UI preferences to localStorage
  useEffect(() => {
    if (!user) {
      localStorage.setItem('ootd_saved_pins', JSON.stringify(savedOutfits));
    }
  }, [savedOutfits, user]);

  useEffect(() => {
    if (!user) {
      localStorage.setItem('ootd_liked_pins', JSON.stringify(likedOutfits));
    }
  }, [likedOutfits, user]);

  useEffect(() => {
    localStorage.setItem('ootd_style_profile', JSON.stringify(styleProfile));
  }, [styleProfile]);

  const getAiHeaders = () => ({
    'Content-Type': 'application/json',
  });

  const toggleSave = async (outfitId) => {
    setSavedOutfits((prev) => {
      const isSaved = prev.includes(outfitId);
      const updated = isSaved ? prev.filter((id) => id !== outfitId) : [...prev, outfitId];

      setOutfits((all) =>
        all.map((o) =>
          o.id === outfitId
            ? { ...o, savesCount: isSaved ? Math.max(0, o.savesCount - 1) : o.savesCount + 1 }
            : o
        )
      );

      return updated;
    });

    if (user) {
      try {
        await fetch(`/api/outfits/${encodeURIComponent(outfitId)}`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          credentials: 'include',
          body: JSON.stringify({ action: 'save' }),
        });
      } catch {
        // Keep optimistic UI state on transient error
      }
    }
  };

  const toggleLike = async (outfitId) => {
    setLikedOutfits((prev) => {
      const isLiked = prev.includes(outfitId);
      const updated = isLiked ? prev.filter((id) => id !== outfitId) : [...prev, outfitId];

      setOutfits((all) =>
        all.map((o) =>
          o.id === outfitId
            ? { ...o, likesCount: isLiked ? Math.max(0, o.likesCount - 1) : o.likesCount + 1 }
            : o
        )
      );

      return updated;
    });

    if (user) {
      try {
        await fetch(`/api/outfits/${encodeURIComponent(outfitId)}`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          credentials: 'include',
          body: JSON.stringify({ action: 'like' }),
        });
      } catch {
        // Keep optimistic UI state on transient error
      }
    }
  };

  const addOutfitPin = async (newPin) => {
    if (!user) {
      return { success: false, error: 'Please log in to publish an outfit pin.' };
    }

    try {
      const res = await fetch('/api/outfits', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify(newPin),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        return { success: false, error: data.error || 'Failed to publish outfit pin.' };
      }

      setOutfits((prev) => [data.data, ...prev]);
      setSavedOutfits((prev) => [...prev, data.data.id]);
      return { success: true, data: data.data };
    } catch {
      return { success: false, error: 'Network error while publishing outfit pin.' };
    }
  };

  const addWardrobeItem = async (item) => {
    if (!user) {
      const localItem = {
        id: `closet-guest-${Date.now()}`,
        createdAt: new Date().toISOString(),
        ...item,
      };
      setWardrobeItems((prev) => [localItem, ...prev]);
      return { success: true, data: localItem, guestOnly: true };
    }

    try {
      const res = await fetch('/api/wardrobe', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify(item),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        return { success: false, error: data.error || 'Failed to save wardrobe item.' };
      }
      setWardrobeItems((prev) => [data.data, ...prev]);
      return { success: true, data: data.data };
    } catch {
      return { success: false, error: 'Network error while saving wardrobe item.' };
    }
  };

  const removeWardrobeItem = async (itemId) => {
    setWardrobeItems((prev) => prev.filter((item) => item.id !== itemId));

    if (user && !String(itemId).startsWith('closet-')) {
      try {
        await fetch(`/api/wardrobe?id=${encodeURIComponent(itemId)}`, {
          method: 'DELETE',
          credentials: 'include',
        });
      } catch {
        await loadAuthenticatedWardrobe();
      }
    }
  };

  const logout = async () => {
    try {
      await fetch('/api/auth/logout', { method: 'POST', credentials: 'include' });
    } catch {
      // Clear local UI state regardless
    }
    setUser(null);
    setWardrobeItems(STARTER_CLOSET);
    setSavedOutfits([]);
    setLikedOutfits([]);
  };

  return (
    <AppContext.Provider
      value={{
        outfits,
        setOutfits,
        savedOutfits,
        likedOutfits,
        toggleSave,
        toggleLike,
        activeOutfitModal,
        setActiveOutfitModal,
        isCreateModalOpen,
        setIsCreateModalOpen,
        addOutfitPin,
        wardrobeItems,
        setWardrobeItems,
        addWardrobeItem,
        removeWardrobeItem,
        styleProfile,
        setStyleProfile,
        user,
        setUser,
        authLoading,
        refreshSession,
        logout,
        searchQuery,
        setSearchQuery,
        aiSearchMode,
        setAiSearchMode,
        selectedOccasion,
        setSelectedOccasion,
        getAiHeaders,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const context = useContext(AppContext);
  if (!context) throw new Error('useApp must be used within AppProvider');
  return context;
}
