import { useState } from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2, Wrench, Building2 } from 'lucide-react';
import {
  HOME_FEATURES,
  INITIAL_SAMPLE_UNITS,
  ROLE_TABS,
  TICKET_STAGES,
} from '../../features/home/featuresCatalog';
import type { FeatureRole, SampleUnit } from '../../features/home/featuresCatalog';
import { useAuth } from '../../features/auth/useAuth';
import { ArrowRightIcon } from '../ui/Icons';

const NEXT_STATUS: Record<SampleUnit['status'], SampleUnit['status']> = {
  Paid: 'Due soon',
  'Due soon': 'Overdue',
  Overdue: 'Paid',
};

export function FeaturesSection() {
  const { user } = useAuth();
  const [activeRole, setActiveRole] = useState<FeatureRole>('all');
  const [ticketStageIndex, setTicketStageIndex] = useState(1);
  const [previewTab, setPreviewTab] = useState<'ticket' | 'rent'>('ticket');
  const [units, setUnits] = useState<SampleUnit[]>([...INITIAL_SAMPLE_UNITS]);

  const filteredFeatures =
    activeRole === 'all'
      ? HOME_FEATURES
      : HOME_FEATURES.filter((feature) => feature.roles.includes(activeRole));

  const currentStage = TICKET_STAGES[ticketStageIndex];

  function cycleUnitStatus(index: number) {
    setUnits((current) =>
      current.map((item, idx) =>
        idx === index ? { ...item, status: NEXT_STATUS[item.status] } : item
      )
    );
  }

  return (
    <section id="features" className="features-section" aria-labelledby="features-heading">
      <div className="features-inner">
        <header className="features-header">
          <p className="features-eyebrow">Organized for every role</p>
          <h2 id="features-heading" className="features-title">
            Everything your building needs, connected from day one.
          </h2>
          <p className="features-subtitle">
            Filter by your role or try the interactive workflow preview below before
            creating your Beit account.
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

        <div className="sandbox-card" aria-label="Interactive workflow preview">
          <div className="sandbox-head">
            <div>
              <p className="sandbox-eyebrow">Interactive preview</p>
              <h3 className="sandbox-title">Try how Beit updates in real time</h3>
            </div>
            <div className="sandbox-switch" role="tablist" aria-label="Preview mode">
              <button
                type="button"
                role="tab"
                aria-selected={previewTab === 'ticket'}
                className={`sandbox-tab${previewTab === 'ticket' ? ' sandbox-tab--active' : ''}`}
                onClick={() => setPreviewTab('ticket')}
              >
                <Wrench size={14} aria-hidden="true" />
                <span>Repair Ticket</span>
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={previewTab === 'rent'}
                className={`sandbox-tab${previewTab === 'rent' ? ' sandbox-tab--active' : ''}`}
                onClick={() => setPreviewTab('rent')}
              >
                <Building2 size={14} aria-hidden="true" />
                <span>Rent Ledger</span>
              </button>
            </div>
          </div>

          {previewTab === 'ticket' ? (
            <div className="sandbox-ticket">
              <div className="ticket-steps" role="group" aria-label="Ticket status steps">
                {TICKET_STAGES.map((stage, index) => {
                  const isDone = index <= ticketStageIndex;
                  const isCurrent = index === ticketStageIndex;
                  return (
                    <button
                      key={stage.id}
                      type="button"
                      className={`ticket-step${isDone ? ' ticket-step--done' : ''}${isCurrent ? ' ticket-step--current' : ''}`}
                      onClick={() => setTicketStageIndex(index)}
                    >
                      <CheckCircle2 size={15} aria-hidden="true" />
                      <span>{stage.label}</span>
                    </button>
                  );
                })}
              </div>

              <div className="ticket-detail">
                <div className="ticket-detail-meta">
                  <span className="ticket-badge">{currentStage.label}</span>
                  <span className="ticket-actor">{currentStage.actor}</span>
                </div>
                <p className="ticket-note">{currentStage.note}</p>
              </div>
            </div>
          ) : (
            <div className="sandbox-rent">
              <p className="rent-hint">Click any unit status pill to cycle its rent state:</p>
              <div className="rent-rows">
                {units.map((row, index) => (
                  <div key={row.unit} className="rent-row">
                    <div>
                      <strong>{row.unit}</strong>
                      <span>{row.tenant}</span>
                    </div>
                    <div className="rent-right">
                      <span className="rent-amount">{row.amount}</span>
                      <button
                        type="button"
                        className={`rent-status rent-status--${row.status.toLowerCase().replace(/\s+/g, '-')}`}
                        onClick={() => cycleUnitStatus(index)}
                        title="Click to toggle status"
                      >
                        {row.status}
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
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
                ? `Your ${user.role} account is ready. Use the profile menu at the top right anytime.`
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
