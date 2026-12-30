'use client';

import React, { useState, useRef } from 'react';
import Link from 'next/link';
import { useApp } from '@/components/Context/AppContext';
import {
  Sparkles,
  Camera,
  MessageSquare,
  Upload,
  Send,
  Loader2,
  CheckCircle2,
  AlertCircle,
  Cpu,
  ArrowRight,
} from 'lucide-react';
import './ai-stylist.css';

const QUICK_PROMPTS = [
  'Build an interview look using my digital closet',
  'What color combinations flatter my skin tone best?',
  'How do I dress smart-casual in humid monsoon weather?',
  'What 3 wardrobe staples give the highest outfit ROI?',
];

export default function AiStylistPage() {
  const { styleProfile, wardrobeItems, savedOutfits, getAiHeaders } = useApp();
  const [activeTab, setActiveTab] = useState('vision');

  // Vision Rater state
  const [imagePreview, setImagePreview] = useState('');
  const [imageBase64, setImageBase64] = useState('');
  const [imageMime, setImageMime] = useState('');
  const [occasion, setOccasion] = useState('Interview');
  const [notes, setNotes] = useState('');
  const [visionLoading, setVisionLoading] = useState(false);
  const [visionResult, setVisionResult] = useState(null);
  const fileInputRef = useRef(null);

  // Chat state
  const [messages, setMessages] = useState([
    {
      role: 'assistant',
      content: `Hey! I'm your OOTD AI Stylist. I can see your profile (${styleProfile.skinTone} skin tone, ${styleProfile.bodyType} build) and ${wardrobeItems.length} items in your Digital Closet. Ask me anything about outfit pairings, color theory, or interview dressing!`,
    },
  ]);
  const [chatInput, setChatInput] = useState('');
  const [chatLoading, setChatLoading] = useState(false);

  const handleImageUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = reader.result;
      setImagePreview(dataUrl);
      const [meta, b64] = String(dataUrl).split(',');
      const mimeMatch = meta.match(/data:(.*?);base64/);
      setImageMime(mimeMatch ? mimeMatch[1] : 'image/jpeg');
      setImageBase64(b64 || '');
    };
    reader.readAsDataURL(file);
  };

  const handleUseSampleLook = () => {
    setImagePreview('https://images.unsplash.com/photo-1617137984095-74e4e5e3613f?auto=format&fit=crop&w=800&q=80');
    setImageBase64('');
    setImageMime('');
    setNotes('Black slim-fit button-down shirt with tailored slate grey chinos and leather derby shoes.');
  };

  const handleAnalyzeOutfit = async (e) => {
    e.preventDefault();
    setVisionLoading(true);
    try {
      const res = await fetch('/api/ai/analyze-outfit', {
        method: 'POST',
        headers: getAiHeaders(),
        body: JSON.stringify({
          imageBase64,
          mimeType: imageMime,
          occasion,
          skinTone: styleProfile.skinTone,
          notes,
        }),
      });
      const data = await res.json();
      if (data.success) {
        setVisionResult(data);
      }
    } catch (err) {
      console.error('Vision analysis error:', err);
    } finally {
      setVisionLoading(false);
    }
  };

  const sendChatMessage = async (textOverride) => {
    const content = (textOverride ?? chatInput).trim();
    if (!content || chatLoading) return;

    const updatedMessages = [...messages, { role: 'user', content }];
    setMessages(updatedMessages);
    if (!textOverride) setChatInput('');
    setChatLoading(true);

    try {
      const res = await fetch('/api/ai/chat', {
        method: 'POST',
        headers: getAiHeaders(),
        body: JSON.stringify({
          messages: updatedMessages,
          profile: styleProfile,
          wardrobeItems,
          savedOutfits,
        }),
      });
      const data = await res.json();
      if (data.success) {
        setMessages((prev) => [
          ...prev,
          {
            role: 'assistant',
            content: data.reply,
            aiSource: data.aiSource,
            suggestedAction: data.suggestedAction,
          },
        ]);
      }
    } catch (err) {
      console.error('AI Chat error:', err);
    } finally {
      setChatLoading(false);
    }
  };

  return (
    <div className="ai-studio-container animate-fade-in">
      {/* Top Studio Header */}
      <div className="studio-header glass-panel">
        <div>
          <div className="studio-badge">
            <Sparkles size={14} />
            <span>Multimodal AI Fashion Studio</span>
          </div>
          <h1>AI Outfit Vision Rater & Stylist</h1>
          <p>
            Upload a fit photo for instant color-harmony & proportion scoring, or chat with your closet-aware AI advisor.
          </p>
        </div>

        <div className="studio-header-right">
          <div className="key-config-btn" title="AI provider keys are managed strictly on the server">
            <Cpu size={15} />
            <span>Server-Managed AI</span>
          </div>
        </div>
      </div>

      {/* Mode Switch Tabs */}
      <div className="studio-tabs">
        <button
          className={`studio-tab ${activeTab === 'vision' ? 'active' : ''}`}
          onClick={() => setActiveTab('vision')}
        >
          <Camera size={17} />
          <span>Vision Outfit Rater</span>
        </button>

        <button
          className={`studio-tab ${activeTab === 'chat' ? 'active' : ''}`}
          onClick={() => setActiveTab('chat')}
        >
          <MessageSquare size={17} />
          <span>AI Stylist Chat</span>
        </button>
      </div>

      {/* TAB 1: VISION OUTFIT RATER */}
      {activeTab === 'vision' ? (
        <div className="vision-grid">
          <form onSubmit={handleAnalyzeOutfit} className="vision-upload-card glass-panel">
            <h3>1. Upload Your Outfit Photo</h3>
            <p className="card-sub">Supports JPG, PNG, WebP. Or load a sample look to test instantly.</p>

            <div
              className="upload-dropzone"
              onClick={() => fileInputRef.current?.click()}
            >
              {imagePreview ? (
                <img src={imagePreview} alt="Outfit Preview" className="uploaded-preview-img" />
              ) : (
                <div className="dropzone-placeholder">
                  <Upload size={32} color="#8b5cf6" />
                  <strong>Click to upload outfit photo</strong>
                  <span>Mirror selfie, flat-lay, or lookbook screenshot</span>
                </div>
              )}
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={handleImageUpload}
                hidden
              />
            </div>

            <button type="button" className="sample-look-btn" onClick={handleUseSampleLook}>
              Load Sample Executive Outfit
            </button>

            <div className="vision-controls">
              <label>Target Occasion</label>
              <select value={occasion} onChange={(e) => setOccasion(e.target.value)}>
                <option value="Interview">Interview</option>
                <option value="Office">Office</option>
                <option value="Date Night">Date Night</option>
                <option value="Casual">Casual</option>
                <option value="Traditional">Traditional</option>
                <option value="Birthday">Birthday / Party</option>
              </select>

              <label>Optional Fit / Context Note</label>
              <textarea
                rows={2}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="e.g. Wearing navy blazer with white sneakers for a tech startup interview..."
              />
            </div>

            <button
              type="submit"
              className="analyze-vision-btn"
              disabled={visionLoading || (!imagePreview && !notes.trim())}
            >
              {visionLoading ? (
                <>
                  <Loader2 size={18} className="spin-icon" />
                  <span>Running AI Critique...</span>
                </>
              ) : (
                <>
                  <Sparkles size={18} />
                  <span>Analyze Outfit with AI</span>
                </>
              )}
            </button>
          </form>

          {/* Vision Results Column */}
          <div className="vision-result-card glass-panel">
            {!visionResult ? (
              <div className="vision-empty-state">
                <Camera size={42} color="#6b7280" />
                <h3>Ready for Your Fit Check</h3>
                <p>
                  Upload an outfit photo or load the sample look on the left to receive a structured AI critique covering color harmony, silhouette proportions, and occasion readiness.
                </p>
              </div>
            ) : (
              <div className="vision-report animate-fade-in">
                <div className="report-top">
                  <div className="score-circle">
                    <strong>{visionResult.overallScore}</strong>
                    <span>/ 100</span>
                  </div>
                  <div>
                    <div className="engine-tag">
                      <Cpu size={12} />
                      <span>
                        {visionResult.aiSource === 'gemini_live'
                          ? `Gemini Live (${visionResult.modelUsed || 'Vision'})`
                          : 'Color-Theory Vision Engine'}
                      </span>
                    </div>
                    <h2>{visionResult.verdict}</h2>
                    <p className="detected-style">Detected Aesthetic: {visionResult.detectedStyle}</p>
                  </div>
                </div>

                {/* Color Palette */}
                {visionResult.colorPalette && (
                  <div className="report-section">
                    <h4>Extracted Color Harmony</h4>
                    <div className="palette-row">
                      {visionResult.colorPalette.map((c, idx) => (
                        <div key={idx} className="palette-chip">
                          <span className="palette-dot" style={{ backgroundColor: c.hex }} />
                          <div>
                            <strong>{c.name}</strong>
                            <small>{c.role}</small>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Detected Pieces */}
                {visionResult.detectedPieces && (
                  <div className="report-section">
                    <h4>Detected Garments</h4>
                    <ul className="clean-list">
                      {visionResult.detectedPieces.map((p, i) => (
                        <li key={i}>{p}</li>
                      ))}
                    </ul>
                  </div>
                )}

                {/* Strengths & Upgrades */}
                <div className="feedback-split">
                  <div className="feedback-box strengths">
                    <h4>
                      <CheckCircle2 size={16} color="#10b981" /> What Works
                    </h4>
                    <ul>
                      {visionResult.strengths?.map((s, i) => (
                        <li key={i}>{s}</li>
                      ))}
                    </ul>
                  </div>

                  <div className="feedback-box upgrades">
                    <h4>
                      <AlertCircle size={16} color="#f59e0b" /> AI Upgrade Swaps
                    </h4>
                    <ul>
                      {visionResult.upgradeSuggestions?.map((u, i) => (
                        <li key={i}>{u}</li>
                      ))}
                    </ul>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      ) : (
        /* TAB 2: AI STYLIST CHAT */
        <div className="chat-shell glass-panel">
          <div className="quick-prompts-bar">
            {QUICK_PROMPTS.map((qp, idx) => (
              <button key={idx} className="quick-chip" onClick={() => sendChatMessage(qp)}>
                {qp}
              </button>
            ))}
          </div>

          <div className="chat-messages-area">
            {messages.map((msg, idx) => (
              <div key={idx} className={`chat-bubble-row ${msg.role}`}>
                <div className={`chat-bubble ${msg.role}`}>
                  <div className="bubble-text">{msg.content}</div>
                  {msg.suggestedAction && (
                    <Link href={msg.suggestedAction.href} className="chat-action-link">
                      <span>{msg.suggestedAction.label}</span>
                      <ArrowRight size={14} />
                    </Link>
                  )}
                </div>
              </div>
            ))}
            {chatLoading && (
              <div className="chat-bubble-row assistant">
                <div className="chat-bubble assistant typing">
                  <Loader2 size={16} className="spin-icon" />
                  <span>Stylist is thinking...</span>
                </div>
              </div>
            )}
          </div>

          <form
            className="chat-input-bar"
            onSubmit={(e) => {
              e.preventDefault();
              sendChatMessage();
            }}
          >
            <input
              type="text"
              value={chatInput}
              onChange={(e) => setChatInput(e.target.value)}
              placeholder="Ask about outfit pairings, color contrast, tailoring, or your closet..."
            />
            <button type="submit" disabled={chatLoading || !chatInput.trim()}>
              <Send size={18} />
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
