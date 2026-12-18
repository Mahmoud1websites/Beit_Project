import { Pencil, Trash2 } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import type { Unit } from '../../types/landlord';
import {
  formatCurrency,
  formatFloorLabel,
  formatMonthYear,
  formatShortDate,
  getUnitStatusLabel,
} from '../../utils/unitValidation';

interface UnitDetailsPanelProps {
  unit: Unit | null;
  isRtl: boolean;
  onEdit: (unit: Unit) => void;
  onDelete: (unit: Unit) => void;
}

/**
 * Right-hand unit inspector showing floor/area, rent, current tenant,
 * lease end date, chronological lease history, and edit/delete actions.
 */
export function UnitDetailsPanel({
  unit,
  isRtl,
  onEdit,
  onDelete,
}: UnitDetailsPanelProps) {
  const navigate = useNavigate();

  if (!unit) {
    return (
      <aside className="ll-surface-card ll-unit-details-card">
        <p className="ll-unit-details-empty">
          {isRtl
            ? 'اختر وحدة من الجدول لعرض تفاصيلها وسجل عقودها.'
            : 'Select a unit from the list to view its details and lease history.'}
        </p>
      </aside>
    );
  }

  const floorLabel = formatFloorLabel(unit.floor, isRtl);
  const floorAreaText =
    unit.sizeM2 !== null ? `${floorLabel} · ${unit.sizeM2} m²` : floorLabel;

  return (
    <aside className="ll-surface-card ll-unit-details-card">
      <div className="ll-unit-details-head">
        <h2 className="ll-unit-details-title">
          {isRtl
            ? `تفاصيل الوحدة ${unit.unitNumber}`
            : `Unit ${unit.unitNumber} Details`}
        </h2>
        <span className={`ll-status-pill is-${unit.status}`}>
          {getUnitStatusLabel(unit.status, isRtl)}
        </span>
      </div>

      <dl className="ll-unit-dl">
        <div className="ll-unit-dl-item">
          <dt className="ll-unit-dt">
            {isRtl ? 'الطابق / المساحة' : 'Floor / Area'}
          </dt>
          <dd className="ll-unit-dd">{floorAreaText}</dd>
        </div>

        <div className="ll-unit-dl-item">
          <dt className="ll-unit-dt">
            {isRtl ? 'الإيجار الشهري' : 'Monthly Rent'}
          </dt>
          <dd className="ll-unit-dd is-num">
            {formatCurrency(unit.monthlyRent)}
          </dd>
        </div>

        <div className="ll-unit-dl-item">
          <dt className="ll-unit-dt">
            {isRtl ? 'المستأجر الحالي' : 'Current Tenant'}
          </dt>
          <dd className="ll-unit-dd">{unit.currentTenantName ?? '—'}</dd>
        </div>

        <div className="ll-unit-dl-item">
          <dt className="ll-unit-dt">
            {isRtl ? 'انتهاء العقد' : 'Lease Ends'}
          </dt>
          <dd className="ll-unit-dd is-num">
            {unit.leaseEndsAt ? formatShortDate(unit.leaseEndsAt, isRtl) : '—'}
          </dd>
        </div>
      </dl>

      <div className="ll-lease-history">
        <h3 className="ll-lease-history-title">
          {isRtl ? 'سجل العقود' : 'Lease History'}
        </h3>

        {unit.leaseHistory.length === 0 ? (
          <p className="ll-lease-history-empty">
            {isRtl ? 'لا يوجد سجل عقود لهذه الوحدة بعد.' : 'No lease history yet.'}
          </p>
        ) : (
          <ul className="ll-lease-history-list">
            {unit.leaseHistory.map((lease) => {
              const statusLabel =
                lease.status.charAt(0).toUpperCase() + lease.status.slice(1);
              return (
                <li key={lease.id}>
                  • {formatMonthYear(lease.startDate, isRtl)} –{' '}
                  {formatMonthYear(lease.endDate, isRtl)}: {lease.tenantName} (
                  {statusLabel})
                </li>
              );
            })}
          </ul>
        )}
      </div>

      <div className="ll-unit-details-actions">
        <button
          type="button"
          className="ll-btn-secondary ll-view-lease-btn"
          disabled={!unit.activeLeaseId}
          onClick={() => navigate('/landlord/leases')}
        >
          {isRtl ? 'عرض العقد النشط' : 'View Active Lease'}
        </button>

        <div className="ll-unit-crud-row">
          <button
            type="button"
            className="ll-card-action-btn"
            onClick={() => onEdit(unit)}
          >
            <Pencil size={14} strokeWidth={1.75} aria-hidden="true" />
            <span>{isRtl ? 'تعديل' : 'Edit'}</span>
          </button>
          <button
            type="button"
            className="ll-card-action-btn is-danger"
            onClick={() => onDelete(unit)}
          >
            <Trash2 size={14} strokeWidth={1.75} aria-hidden="true" />
            <span>{isRtl ? 'حذف' : 'Delete'}</span>
          </button>
        </div>
      </div>
    </aside>
  );
}
