import Link from 'next/link';
import '@/app/about/about.css';

export const metadata = {
  title: 'Terms of Service — OOTD',
};

export default function TermsPage() {
  return (
    <div className="about-page-container animate-fade-in">
      <section className="about-hero">
        <h1 className="hero-title">Terms of Service</h1>
        <p>
          OOTD is a personal fashion recommendation and digital wardrobe platform provided as-is for educational and personal styling use.
        </p>
      </section>

      <div className="feature-grid-3">
        <div className="feature-card glass-panel">
          <h3>Responsible Use</h3>
          <p>
            Only publish outfit pins and images you have rights to share. Do not submit malicious URLs, scripts, or abusive automated traffic to API endpoints.
          </p>
        </div>
        <div className="feature-card glass-panel">
          <h3>Account Credentials</h3>
          <p>
            Use a strong, unique password. Legacy unhashed passwords are invalidated automatically and must be reset before signing in.
          </p>
        </div>
        <div className="feature-card glass-panel">
          <h3>AI Recommendations</h3>
          <p>
            Styling critiques and wardrobe gap suggestions are automated guidance and may fall back to deterministic color-theory rules when live AI is unavailable.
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
