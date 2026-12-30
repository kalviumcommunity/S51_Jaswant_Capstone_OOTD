'use client';

import React, { useState, useEffect, Suspense } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { Sparkles, Loader2, AlertCircle, CheckCircle2 } from 'lucide-react';
import '@/app/auth.css';

function ResetPasswordForm() {
  const searchParams = useSearchParams();
  const [email, setEmail] = useState('');
  const [token, setToken] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const paramEmail = searchParams.get('email');
    const paramToken = searchParams.get('token');
    if (paramEmail) setEmail(paramEmail);
    if (paramToken) setToken(paramToken);
  }, [searchParams]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!email || !token || !newPassword || loading) return;

    setError('');
    setMessage('');
    setLoading(true);

    try {
      const res = await fetch('/api/auth/reset-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, token, newPassword }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        setError(data.error || 'Unable to reset password.');
        return;
      }
      setMessage(data.message);
      setToken('');
      setNewPassword('');
    } catch {
      setError('Network error while resetting password.');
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
          <h2>Set a New Password</h2>
          <p>Enter your reset token and choose a strong password</p>
        </div>

        {error && (
          <div className="auth-error-banner" role="alert">
            <AlertCircle size={16} />
            <span>{error}</span>
          </div>
        )}

        {message && (
          <div className="auth-success-banner" role="status">
            <CheckCircle2 size={16} />
            <div>
              <span>{message}</span>{' '}
              <Link href="/login" style={{ color: '#bbf7d0', textDecoration: 'underline', fontWeight: 600 }}>
                Log in
              </Link>
            </div>
          </div>
        )}

        <form onSubmit={handleSubmit} className="auth-form">
          <div className="form-group">
            <label htmlFor="confirm-email">Email Address</label>
            <input
              id="confirm-email"
              type="email"
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>

          <div className="form-group">
            <label htmlFor="confirm-token">Reset Token</label>
            <input
              id="confirm-token"
              type="text"
              autoComplete="one-time-code"
              value={token}
              onChange={(e) => setToken(e.target.value)}
              required
            />
          </div>

          <div className="form-group">
            <label htmlFor="confirm-password">New Password</label>
            <input
              id="confirm-password"
              type="password"
              autoComplete="new-password"
              placeholder="At least 10 characters with letters & numbers"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              minLength={10}
              required
            />
          </div>

          <button type="submit" className="auth-submit-btn" disabled={loading}>
            {loading ? (
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '8px' }}>
                <Loader2 size={16} className="spin-icon" /> Updating password...
              </span>
            ) : (
              'Update Password'
            )}
          </button>
        </form>

        <div className="auth-footer">
          <p><Link href="/login">Back to log in</Link></p>
        </div>
      </div>
    </div>
  );
}

export default function ResetPasswordPage() {
  return (
    <Suspense fallback={<div className="auth-container" style={{ textAlign: 'center', color: 'var(--text-muted)' }}>Loading password reset...</div>}>
      <ResetPasswordForm />
    </Suspense>
  );
}
