import { useState } from 'react';
import { Link } from 'react-router-dom';
import { HOME_FEATURES, ROLE_TABS } from '../../features/home/featuresCatalog';
import type { FeatureRole } from '../../features/home/featuresCatalog';
import { translateHome } from '../../features/home/homeArabic';
import { useLanguage } from '../../features/i18n/useLanguage';
import { useAuth } from '../../features/auth/useAuth';
import { ArrowRightIcon } from '../ui/Icons';

export function FeaturesSection() {
  const { user } = useAuth();
  const { lang, tx } = useLanguage();
  const [activeRole, setActiveRole] = useState<FeatureRole>('all');

  const filteredFeatures =
    activeRole === 'all'
      ? HOME_FEATURES
      : HOME_FEATURES.filter((feature) => feature.roles.includes(activeRole));

  return (
    <section id="features" className="features-section" aria-labelledby="features-heading">
      <div className="features-inner">
        <header className="features-header">
          <h2 id="features-heading" className="features-title">
            {tx(
              'Everything your building needs, in one place',
              'كل ما يحتاجه مبناك في مكان واحد'
            )}
          </h2>
          <p className="features-subtitle">
            {tx(
              'Choose your role to see what you can do in Beit.',
              'اختر دورك لترى ما يمكنك فعله في بيت.'
            )}
          </p>
        </header>

        <div className="role-tabs" role="tablist" aria-label={tx('Filter features by role', 'عرض المزايا حسب الدور')}>
          {ROLE_TABS.map((tab) => {
            const isSelected = activeRole === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={isSelected}
                className={`role-tab${isSelected ? ' role-tab--active' : ''}`}
                onClick={() => setActiveRole(tab.id)}
              >
                {translateHome(tab.label, lang)}
              </button>
            );
          })}
        </div>

        <div className="features-grid">
          {filteredFeatures.map((feature) => (
            <article key={feature.id} className="feature-card">
              <h3 className="feature-title">{translateHome(feature.title, lang)}</h3>
              <p className="feature-desc">{translateHome(feature.description, lang)}</p>
              <ul className="feature-list">
                {feature.highlights.map((item) => (
                  <li key={item}>{translateHome(item, lang)}</li>
                ))}
              </ul>
              <Link to={feature.to} className="feature-link">
                <span>{translateHome(feature.ctaLabel, lang)}</span>
                <ArrowRightIcon size={16} />
              </Link>
            </article>
          ))}
        </div>

        <div className="features-banner">
          <div>
            <h3>
              {user
                ? tx(`Signed in as ${user.full_name}`, `أنت مسجّل باسم ${user.full_name}`)
                : tx('Ready to manage or find a home?', 'هل أنت مستعد لإدارة عقارك أو إيجاد منزلك؟')}
            </h3>
            <p>
              {user
                ? tx('Your account is ready to use.', 'حسابك جاهز للاستخدام.')
                : tx('Sign up with your email or Google.', 'سجّل ببريدك الإلكتروني أو عبر Google.')}
            </p>
          </div>
          <div className="hero-actions">
            {user ? (
              <Link to="/discover" className="hero-cta hero-cta--primary">
                {tx('Find an apartment', 'ابحث عن شقة')}
                <ArrowRightIcon size={16} />
              </Link>
            ) : (
              <>
                <Link to="/register" className="hero-cta hero-cta--primary">
                  {tx('Create your account', 'أنشئ حسابك')}
                  <ArrowRightIcon size={16} />
                </Link>
                <Link to="/login" className="hero-cta hero-cta--secondary">
                  {tx('Sign in', 'تسجيل الدخول')}
                </Link>
              </>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
