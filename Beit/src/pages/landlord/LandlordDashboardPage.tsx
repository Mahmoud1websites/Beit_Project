import { useState } from 'react';
import {
  LANDLORD_KPI_SLOTS,
  LANDLORD_NAV_ITEMS,
} from '../../assets/landlordLayoutData';
import { LandlordLayout } from '../../components/layout/LandlordLayout';
import type { LandlordNavId } from '../../types/landlord';

export function LandlordDashboardPage() {
  const [activeNav, setActiveNav] = useState<LandlordNavId>('dashboard');
  const currentItem =
    LANDLORD_NAV_ITEMS.find((item) => item.id === activeNav) ??
    LANDLORD_NAV_ITEMS[0];

  return (
    <LandlordLayout activeNav={activeNav} onSelectNav={setActiveNav}>
      <section className="ll-page-header">
        <div>
          <h1 className="ll-page-title">{currentItem.label}</h1>
          <p className="ll-page-subtitle">
            Landlord workspace layout shell
          </p>
        </div>
        <div className="ll-header-actions">
          <button type="button" className="ll-btn-secondary">
            Secondary Action
          </button>
          <button type="button" className="ll-btn-primary">
            Primary Action
          </button>
        </div>
      </section>

      <section className="ll-kpi-grid" aria-label="Summary layout slots">
        {LANDLORD_KPI_SLOTS.map((slot) => (
          <div key={slot} className="ll-surface-card ll-kpi-slot">
            <div className="ll-slot-bar is-short" />
            <div className="ll-slot-bar is-value" />
            <div className="ll-slot-bar is-chip" />
          </div>
        ))}
      </section>

      <section className="ll-row-split" aria-label="Primary layout panels">
        <div className="ll-surface-card ll-col-8">
          <div className="ll-slot-bar is-short" />
          <div className="ll-panel-placeholder">
            Primary chart / workspace section
          </div>
        </div>
        <div className="ll-surface-card ll-col-4">
          <div className="ll-slot-bar is-short" />
          <div className="ll-panel-placeholder">
            Secondary breakdown section
          </div>
        </div>
      </section>

      <section className="ll-row-split" aria-label="Secondary layout panels">
        <div className="ll-surface-card ll-col-6">
          <div className="ll-slot-bar is-short" />
          <div className="ll-panel-placeholder">
            Table / list panel A
          </div>
        </div>
        <div className="ll-surface-card ll-col-6">
          <div className="ll-slot-bar is-short" />
          <div className="ll-panel-placeholder">
            Table / list panel B
          </div>
        </div>
      </section>
    </LandlordLayout>
  );
}
