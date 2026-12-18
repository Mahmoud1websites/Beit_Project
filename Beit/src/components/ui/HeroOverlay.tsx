import { Link } from 'react-router-dom';
import { ArrowRight, Building2, ChevronDown, KeyRound, ShieldCheck, Wrench } from 'lucide-react';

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
          

          <h1 className="hero-title">
            Buildings, rent &amp; repairs{' '}
            <span className="hero-title-accent">in one place.</span>
          </h1>

          <p className="hero-copy">
            One calm workspace connecting landlords, tenants, and technicians —
            from unit occupancy and lease schedules to photo-backed repair tracking.
          </p>

          <div className="hero-pillars" aria-label="Platform highlights">
            <Link to="/register?role=landlord" className="hero-pillar">
              <Building2 className="hero-pillar-icon" aria-hidden="true" />
              <div>
                <strong>Landlords</strong>
                <span>Units &amp; leases</span>
              </div>
            </Link>

            <Link to="/register?role=tenant" className="hero-pillar">
              <KeyRound className="hero-pillar-icon" aria-hidden="true" />
              <div>
                <strong>Tenants</strong>
                <span>Rent &amp; portal</span>
              </div>
            </Link>

            <button
              type="button"
              className="hero-pillar"
              onClick={scrollToFeatures}
            >
              <Wrench className="hero-pillar-icon" aria-hidden="true" />
              <div>
                <strong>Repairs</strong>
                <span>Live tickets</span>
              </div>
            </button>
          </div>

          <div className="hero-actions">
            <Link to="/register" className="hero-cta hero-cta--primary">
              <span>Get started free</span>
              <ArrowRight className="hero-cta-arrow" aria-hidden="true" />
            </Link>

            <button
              type="button"
              className="hero-cta hero-cta--secondary"
              onClick={scrollToFeatures}
            >
              <span>Explore features</span>
              <ChevronDown className="hero-cta-chevron" aria-hidden="true" />
            </button>
          </div>

          <div className="hero-footer-row">
            <span className="hero-trust">
              <ShieldCheck className="hero-trust-icon" aria-hidden="true" />
              Google Sign-In &amp; role portals included
            </span>
            <span className="hero-scroll-hint">
              <span className="hero-scroll-line" aria-hidden="true" />
              Scroll to tour
            </span>
          </div>
        </div>
      </div>
    </>
  );
}
