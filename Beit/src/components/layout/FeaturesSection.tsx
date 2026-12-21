import { Link } from 'react-router-dom';
import { HOME_FEATURES } from '../../features/home/featuresCatalog';
import { ArrowRightIcon } from '../ui/Icons';

export function FeaturesSection() {
  return (
    <section id="features" className="features-section" aria-labelledby="features-heading">
      <div className="features-inner">
        <header className="features-header">
          <p className="features-eyebrow">Organized for every role</p>
          <h2 id="features-heading" className="features-title">
            Everything your building needs, connected from day one.
          </h2>
          <p className="features-subtitle">
            Explore the core Beit modules below and create your account to get
            started as a landlord or tenant.
          </p>
        </header>

        <div className="features-grid">
          {HOME_FEATURES.map((feature) => (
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
            <h3>Ready to manage or move into your property?</h3>
            <p>Sign up in seconds with email or Google Sign-In.</p>
          </div>
          <div className="hero-actions">
            <Link to="/register" className="hero-cta hero-cta--primary">
              Create your account
              <ArrowRightIcon size={16} />
            </Link>
            <Link to="/login" className="hero-cta hero-cta--secondary">
              Sign in
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
