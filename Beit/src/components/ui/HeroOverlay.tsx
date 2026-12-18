import { Link } from 'react-router-dom';

export function HeroOverlay() {
  function scrollToFeatures() {
    document.getElementById('features')?.scrollIntoView({ behavior: 'smooth' });
  }

  return (
    <>
      <div className="dots" aria-hidden="true">
        <i className="on" />
        <i />
        <i />
        <i />
      </div>

      <div className="hero-overlay">
        <div className="hero-card">
          <p className="hero-eyebrow">Property &amp; Residence Platform</p>
          <h1 className="hero-title">Buildings, rent and repairs in one place.</h1>
          <p className="hero-copy">
            Connect landlords, tenants, and technicians with clear unit tracking,
            rent schedules, and fast maintenance workflows.
          </p>
          <div className="hero-actions">
            <Link to="/register" className="hero-cta hero-cta--primary">
              Create account
            </Link>
            <Link to="/login" className="hero-cta hero-cta--secondary">
              Sign in
            </Link>
            <button
              type="button"
              className="hero-cta hero-cta--secondary"
              onClick={scrollToFeatures}
            >
              Explore features
            </button>
          </div>
          <p className="hero-scroll-hint">Scroll to tour the tower or jump to features</p>
        </div>
      </div>
    </>
  );
}
