import { Link } from 'react-router-dom';
import { ArrowRight, Building2 } from 'lucide-react';
import { HERO_DOT_CHAPTERS } from '../../assets/alpineTowerMedia';
import { useAuth } from '../../features/auth/useAuth';
import { getRoleDashboardPath } from '../../features/auth/roleRoutes';
import { translateHome } from '../../features/home/homeArabic';
import { useLanguage } from '../../features/i18n/useLanguage';
import { scrollToTourTime } from '../../utils/rideMath';

export function HeroOverlay() {
  const { user } = useAuth();
  const { lang, tx } = useLanguage();
  const firstName = user?.full_name.trim().split(/\s+/)[0];

  return (
    <>
      <div className="dots" aria-label={tx('Tour chapters', 'أقسام الجولة')}>
        {HERO_DOT_CHAPTERS.map((chapter, index) => (
          <button
            key={chapter.id}
            type="button"
            className={`dot-btn${index === 0 ? ' on' : ''}`}
            onClick={() => scrollToTourTime(chapter.t)}
            aria-label={tx(`Jump to ${chapter.label}`, `انتقل إلى ${translateHome(chapter.label, lang)}`)}
            title={translateHome(chapter.label, lang)}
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
                ? tx(`Welcome back, ${firstName}`, `أهلاً بعودتك، ${firstName}`)
                : tx('Beit Residence Platform', 'منصة بيت للسكن')}
            </span>
          </div>

          <h1 className="hero-title">
            {tx('Buildings, rent & repairs', 'المباني والإيجار والصيانة')}{' '}
            <span className="hero-title-accent">{tx('in one place.', 'في مكان واحد.')}</span>
          </h1>

          <p className="hero-copy">
            {tx(
              'Discover available homes, manage leases, and track maintenance in one calm workspace.',
              'اكتشف المنازل المتاحة، وأدِر عقودك، وتابع الصيانة بسهولة.'
            )}
          </p>

          <div className="hero-actions">
            {user ? (
              <>
                <Link to="/discover" className="hero-cta hero-cta--primary">
                  <Building2 className="hero-cta-arrow" aria-hidden="true" />
                  <span>{tx('Browse buildings', 'تصفّح المباني')}</span>
                </Link>
                <Link
                  to={getRoleDashboardPath(user.role)}
                  className="hero-cta hero-cta--secondary"
                >
                  <span>{tx('Open portal', 'افتح بوابتي')}</span>
                  <ArrowRight className="hero-cta-arrow" aria-hidden="true" />
                </Link>
              </>
            ) : (
              <>
                <Link to="/register" className="hero-cta hero-cta--primary">
                  <span>{tx('Get started', 'ابدأ الآن')}</span>
                  <ArrowRight className="hero-cta-arrow" aria-hidden="true" />
                </Link>
                <Link to="/discover" className="hero-cta hero-cta--secondary">
                  <span>{tx('Browse buildings', 'تصفّح المباني')}</span>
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
            <span>{tx('Scroll to tour the tower', 'مرّر للأسفل لبدء الجولة')}</span>
          </button>
        </div>
      </div>
    </>
  );
}
