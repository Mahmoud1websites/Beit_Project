import { ArrowLeft } from 'lucide-react';
import { useLocation, useNavigate, useOutletContext } from 'react-router-dom';
import { LANDLORD_NAV_GROUPS } from '../../assets/landlordLayoutData';
import type { LandlordOutletContext } from '../../types/landlord';
import { LandlordIcon } from '../../components/layout/LandlordIcon';

/**
 * Clean workspace state for landlord sections still in progress
 * (`tickets`, `technicians`, `maintenance-pay`, `financial-report`, `settings`),
 * avoiding misleading fallback to the Dashboard.
 */
export function LandlordSectionPlaceholderPage() {
  const { isRtl } = useOutletContext<LandlordOutletContext>();
  const location = useLocation();
  const navigate = useNavigate();

  const currentItem = LANDLORD_NAV_GROUPS.flatMap((group) => group.items).find(
    (item) => item.route === location.pathname
  );

  const title = currentItem
    ? isRtl
      ? currentItem.labelAr
      : currentItem.label
    : isRtl
      ? 'القسم'
      : 'Section';

  return (
    <>
      <section className="ll-page-header">
        <div>
          <h1 className="ll-page-title">{title}</h1>
          <p className="ll-page-subtitle">
            {isRtl
              ? 'هذا القسم قيد الإعداد ضمن بوابة المالك.'
              : 'This landlord portal module is scheduled for the next milestone.'}
          </p>
        </div>
      </section>

      <section className="ll-surface-card ll-empty-state">
        <span className="ll-empty-icon" aria-hidden="true">
          {currentItem ? <LandlordIcon name={currentItem.icon} /> : null}
        </span>
        <h2 className="ll-empty-title">
          {isRtl ? `${title} — قريباً` : `${title} — Coming Soon`}
        </h2>
        <p className="ll-empty-desc">
          {isRtl
            ? 'يمكنك الآن إدارة المباني والوحدات وعقود الإيجار وسجل الإيجارات بالكامل من القائمة الجانبية.'
            : 'Buildings, Units, Leases, and Rent Ledger are active and connected to Supabase. Return to the Dashboard or manage properties from the sidebar.'}
        </p>
        <button
          type="button"
          className="ll-btn-primary"
          onClick={() => navigate('/landlord')}
        >
          <ArrowLeft size={16} strokeWidth={1.75} aria-hidden="true" />
          <span>{isRtl ? 'العودة للوحة التحكم' : 'Back to Dashboard'}</span>
        </button>
      </section>
    </>
  );
}
