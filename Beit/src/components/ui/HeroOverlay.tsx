import { Link } from 'react-router-dom';
import { ArrowRight, Building2 } from 'lucide-react';
import { HERO_DOT_CHAPTERS } from '../../assets/alpineTowerMedia';
import { useAuth } from '../../features/auth/useAuth';
import { getRoleDashboardPath } from '../../features/auth/roleRoutes';
import { scrollToTourTime } from '../../utils/rideMath';

export function HeroOverlay() {
  const { user } = useAuth();
  const firstName = user?.full_name.trim().split(/\s+/)[0];

  return (
    <>
      <div className="dots" aria-label="Tour chapters">
        {HERO_DOT_CHAPTERS.map((chapter, index) => (
          <button
            key={chapter.id}
            type="button"
            className={`dot-btn${index === 0 ? ' on' : ''}`}
            onClick={() => scrollToTourTime(chapter.t)}
            aria-label={`Jump to ${chapter.label}`}
            title={chapter.label}
          >
            <i />
          </button>
        ))}
      </div>

      <div className="hero-overlay">
        <div className="hero-card">
          <div className="hero-badge">
            <span className="hero-badge-dot" aria-hidden="true" />
            <span>
              {firstName
                ? `Welcome back, ${firstName}`
                : 'Beit Residence Platform'}
            </span>
          </div>

          <h1 className="hero-title">
            Buildings, rent &amp; repairs{' '}
            <span className="hero-title-accent">in one place.</span>
          </h1>

          <p className="hero-copy">
            Discover available homes, manage leases, and track maintenance in one calm workspace.
          </p>

          <div className="hero-actions">
            {user ? (
              <>
                <Link to="/discover" className="hero-cta hero-cta--primary">
                  <Building2 className="hero-cta-arrow" aria-hidden="true" />
                  <span>Browse buildings</span>
                </Link>
                <Link
                  to={getRoleDashboardPath(user.role)}
                  className="hero-cta hero-cta--secondary"
                >
                  <span>Open portal</span>
                  <ArrowRight className="hero-cta-arrow" aria-hidden="true" />
                </Link>
              </>
            ) : (
              <>
                <Link to="/register" className="hero-cta hero-cta--primary">
                  <span>Get started</span>
                  <ArrowRight className="hero-cta-arrow" aria-hidden="true" />
                </Link>
                <Link to="/discover" className="hero-cta hero-cta--secondary">
                  <span>Browse buildings</span>
                </Link>
              </>
            )}
          </div>

          <button
            type="button"
            className="hero-scroll-hint"
            onClick={() => scrollToTourTime(2.3)}
          >
            <span className="hero-scroll-line" aria-hidden="true" />
            <span>Scroll to tour the tower</span>
          </button>
        </div>
      </div>
    </>
  );
}
