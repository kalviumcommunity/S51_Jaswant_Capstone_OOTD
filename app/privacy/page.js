import Link from 'next/link';
import '@/app/about/about.css';

export const metadata = {
  title: 'Privacy Policy — OOTD',
};

export default function PrivacyPage() {
  return (
    <div className="about-page-container animate-fade-in">
      <section className="about-hero">
        <h1 className="hero-title">Privacy Policy</h1>
        <p>
          OOTD stores only the account details, wardrobe items, and saved outfit pins you choose to provide.
        </p>
      </section>

      <div className="feature-grid-3">
        <div className="feature-card glass-panel">
          <h3>Account Security</h3>
          <p>
            Passwords are hashed using salted `scrypt` key derivation and are never stored or logged in plaintext. Sessions use `HttpOnly`, `SameSite=Lax` cookies backed by hashed server-side tokens.
          </p>
        </div>
        <div className="feature-card glass-panel">
          <h3>Your Wardrobe Data</h3>
          <p>
            Digital closet entries are strictly scoped to your authenticated account. Other users cannot view, modify, or delete your private wardrobe items.
          </p>
        </div>
        <div className="feature-card glass-panel">
          <h3>Third-Party Services</h3>
          <p>
            Outfit inspiration searches use the Unsplash API server-side. Optional weather lookups query Open-Meteo using only the city name you enter.
          </p>
        </div>
      </div>

      <div style={{ textAlign: 'center', marginTop: '36px' }}>
        <Link href="/" className="hero-primary-btn" style={{ display: 'inline-flex', padding: '12px 28px', borderRadius: 'var(--radius-pill)', backgroundColor: 'var(--pinterest-red)', color: 'white', fontWeight: 700 }}>
          Back to Home
        </Link>
      </div>
    </div>
  );
}
