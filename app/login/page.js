'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useApp } from '@/components/Context/AppContext';
import { Sparkles, Loader2, AlertCircle } from 'lucide-react';
import '@/app/auth.css';

export default function LoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [resetRequired, setResetRequired] = useState(false);
  const [loading, setLoading] = useState(false);
  const { refreshSession } = useApp();
  const router = useRouter();

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!email || !password || loading) return;

    setError('');
    setResetRequired(false);
    setLoading(true);

    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ email, password }),
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        if (data.code === 'PASSWORD_RESET_REQUIRED') {
          setResetRequired(true);
        }
        setError(data.error || 'Invalid email or password.');
        return;
      }

      await refreshSession();
      router.push('/');
    } catch {
      setError('Unable to reach authentication server. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-container animate-fade-in">
      <div className="auth-card glass-panel">
        <div className="auth-header">
          <div className="auth-logo-badge">
            <Sparkles size={24} />
          </div>
          <h2>Welcome Back to OOTD</h2>
          <p>Sign in to access your saved wardrobe board</p>
        </div>

        {error && (
          <div className="auth-error-banner" role="alert">
            <AlertCircle size={16} />
            <div>
              <span>{error}</span>
              {resetRequired && (
                <div style={{ marginTop: '6px' }}>
                  <Link href="/forgot-password" style={{ color: '#fecaca', textDecoration: 'underline', fontWeight: 600 }}>
                    Reset your password now
                  </Link>
                </div>
              )}
            </div>
          </div>
        )}

        <form onSubmit={handleSubmit} className="auth-form">
          <div className="form-group">
            <label htmlFor="login-email">Email Address</label>
            <input
              id="login-email"
              type="email"
              autoComplete="email"
              placeholder="name@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>

          <div className="form-group">
            <label htmlFor="login-password">Password</label>
            <input
              id="login-password"
              type="password"
              autoComplete="current-password"
              placeholder="••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </div>

          <button type="submit" className="auth-submit-btn" disabled={loading}>
            {loading ? (
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '8px' }}>
                <Loader2 size={16} className="spin-icon" /> Signing in...
              </span>
            ) : (
              'Log In'
            )}
          </button>
        </form>

        <div className="auth-footer">
          <p style={{ marginBottom: '8px' }}>
            <Link href="/forgot-password">Forgot password?</Link>
          </p>
          <p>Don&apos;t have an account? <Link href="/signup">Sign up</Link></p>
        </div>
      </div>
    </div>
  );
}
