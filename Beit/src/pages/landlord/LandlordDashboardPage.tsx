import { useLocation, useOutletContext } from 'react-router-dom';
import {
  LANDLORD_KPI_SLOTS,
  LANDLORD_NAV_ITEMS,
} from '../../assets/landlordLayoutData';
import type { LandlordOutletContext } from '../../types/landlord';

export function LandlordDashboardPage() {
  const { isRtl } = useOutletContext<LandlordOutletContext>();
  const location = useLocation();
  const currentItem =
    LANDLORD_NAV_ITEMS.find((item) => item.route === location.pathname) ??
    LANDLORD_NAV_ITEMS[0];

  return (
    <>
      <section className="ll-page-header">
        <div>
          <h1 className="ll-page-title">
            {isRtl ? currentItem.labelAr : currentItem.label}
          </h1>
          <p className="ll-page-subtitle">
            {isRtl ? 'هيكل مساحة عمل المالك' : 'Landlord workspace layout shell'}
          </p>
        </div>
        <div className="ll-header-actions">
          <button type="button" className="ll-btn-secondary">
            {isRtl ? 'إجراء ثانوي' : 'Secondary Action'}
          </button>
          <button type="button" className="ll-btn-primary">
            {isRtl ? 'إجراء رئيسي' : 'Primary Action'}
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
            {isRtl ? 'قسم الرسم البياني الرئيسي' : 'Primary chart / workspace section'}
          </div>
        </div>
        <div className="ll-surface-card ll-col-4">
          <div className="ll-slot-bar is-short" />
          <div className="ll-panel-placeholder">
            {isRtl ? 'قسم التفصيل الثانوي' : 'Secondary breakdown section'}
          </div>
        </div>
      </section>

      <section className="ll-row-split" aria-label="Secondary layout panels">
        <div className="ll-surface-card ll-col-6">
          <div className="ll-slot-bar is-short" />
          <div className="ll-panel-placeholder">
            {isRtl ? 'لوحة الجدول / القائمة أ' : 'Table / list panel A'}
          </div>
        </div>
        <div className="ll-surface-card ll-col-6">
          <div className="ll-slot-bar is-short" />
          <div className="ll-panel-placeholder">
            {isRtl ? 'لوحة الجدول / القائمة ب' : 'Table / list panel B'}
          </div>
        </div>
      </section>
    </>
  );
}
