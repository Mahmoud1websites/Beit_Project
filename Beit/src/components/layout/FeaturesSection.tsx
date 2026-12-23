import { useState } from 'react';
import { Link } from 'react-router-dom';
import { HOME_FEATURES, ROLE_TABS } from '../../features/home/featuresCatalog';
import type { FeatureRole } from '../../features/home/featuresCatalog';
import { useAuth } from '../../features/auth/useAuth';
import { ArrowRightIcon } from '../ui/Icons';

export function FeaturesSection() {
  const { user } = useAuth();
  const [activeRole, setActiveRole] = useState<FeatureRole>('all');

  const filteredFeatures =
    activeRole === 'all'
      ? HOME_FEATURES
      : HOME_FEATURES.filter((feature) => feature.roles.includes(activeRole));

  return (
    <section id="features" className="features-section" aria-labelledby="features-heading">
      <div className="features-inner">
        <header className="features-header">
          <p className="features-eyebrow">Organized for every role</p>
          <h2 id="features-heading" className="features-title">
            Everything your building needs, connected from day one.
          </h2>
          <p className="features-subtitle">
            Filter by your role to see the tools available in your Beit workspace.
          </p>
        </header>

        <div className="role-tabs" role="tablist" aria-label="Filter features by role">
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
                {tab.label}
              </button>
            );
          })}
        </div>

        <div className="features-grid">
          {filteredFeatures.map((feature) => (
            <article key={feature.id} className="feature-card">
              <p className="feature-eyebrow">{feature.eyebrow}</p>
              <h3 className="feature-title">{feature.title}</h3>
              <p className="feature-desc">{feature.description}</p>
              <ul className="feature-list">
                {feature.highlights.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
              <Link to={feature.to} className="feature-link">
                <span>{feature.ctaLabel}</span>
                <ArrowRightIcon size={16} />
              </Link>
            </article>
          ))}
        </div>

        <div className="features-banner">
          <div>
            <h3>
              {user
                ? `Signed in as ${user.full_name}`
                : 'Ready to manage or move into your property?'}
            </h3>
            <p>
              {user
                ? `Your ${user.role} account is ready. Open your role-specific workspace to continue.`
                : 'Sign up in seconds with email or Google Sign-In.'}
            </p>
          </div>
          <div className="hero-actions">
            {user ? (
              <Link to="/discover" className="hero-cta hero-cta--primary">
                Discover buildings
                <ArrowRightIcon size={16} />
              </Link>
            ) : (
              <>
                <Link to="/register" className="hero-cta hero-cta--primary">
                  Create your account
                  <ArrowRightIcon size={16} />
                </Link>
                <Link to="/login" className="hero-cta hero-cta--secondary">
                  Sign in
                </Link>
              </>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
