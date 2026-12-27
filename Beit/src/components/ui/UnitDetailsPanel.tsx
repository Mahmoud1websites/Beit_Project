import { FilePlus2, KeyRound, Pencil, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import type { RentalRequest, Unit } from '../../types/landlord';
import {
  formatCurrency,
  formatFloorLabel,
  formatMonthYear,
  formatShortDate,
  getUnitStatusLabel,
  getUnitTypeLabel,
} from '../../utils/unitValidation';

interface UnitDetailsPanelProps {
  unit: Unit | null;
  pendingRequest?: RentalRequest | null;
  isRtl: boolean;
  onEdit: (unit: Unit) => void;
  onDelete: (unit: Unit) => void;
  onApproveRequest?: (request: RentalRequest) => Promise<void>;
}

/**
 * Right-hand unit inspector showing building, unit type/specs, rent, current tenant,
 * pending tenant rental request (with Approve & Rent button), lease history, and actions.
 */
export function UnitDetailsPanel({
  unit,
  pendingRequest,
  isRtl,
  onEdit,
  onDelete,
  onApproveRequest,
}: UnitDetailsPanelProps) {
  const navigate = useNavigate();
  const [approving, setApproving] = useState(false);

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
  const specsParts = [
    floorLabel,
    unit.sizeM2 !== null ? `${unit.sizeM2} m²` : null,
    unit.bedrooms !== null
      ? isRtl
        ? `${unit.bedrooms} غرف`
        : `${unit.bedrooms} bd`
      : null,
  ].filter(Boolean);

  return (
    <aside className="ll-surface-card ll-unit-details-card">
      <div className="ll-unit-details-head">
        <div>
          <h2 className="ll-unit-details-title">
            {isRtl ? `وحدة ${unit.unitNumber}` : `Unit ${unit.unitNumber}`}
          </h2>
          <p className="ll-cell-secondary">
            {unit.buildingName} · {getUnitTypeLabel(unit.unitType, isRtl)}
          </p>
        </div>
        <span className={`ll-status-pill is-${unit.status}`}>
          {getUnitStatusLabel(unit.status, isRtl)}
        </span>
      </div>

      <dl className="ll-unit-dl">
        <div className="ll-unit-dl-item">
          <dt className="ll-unit-dt">
            {isRtl ? 'المواصفات' : 'Floor / Size / Beds'}
          </dt>
          <dd className="ll-unit-dd">{specsParts.join(' · ')}</dd>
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
          <dd className="ll-unit-dd">
            {unit.currentTenantName ??
              (isRtl ? 'متاحة للتأجير' : 'Available / Unassigned')}
          </dd>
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

      {unit.description ? (
        <div className="ll-unit-notes-box">{unit.description}</div>
      ) : null}

      {pendingRequest && onApproveRequest ? (
        <div className="ll-unit-request-box">
          <span className="ll-unit-request-title">
            {isRtl ? 'طلب إيجار جديد من مستأجر' : 'Pending Tenant Rent Request'}
          </span>
          <p className="ll-cell-primary">
            {pendingRequest.tenantName} ({pendingRequest.tenantEmail})
          </p>
          <p className="ll-cell-secondary">
            {formatShortDate(pendingRequest.startDate, isRtl)} –{' '}
            {formatShortDate(pendingRequest.endDate, isRtl)} ·{' '}
            {formatCurrency(pendingRequest.monthlyRent)}/mo
          </p>
          <button
            type="button"
            className="ll-btn-primary ll-view-lease-btn"
            disabled={approving}
            onClick={async () => {
              setApproving(true);
              try {
                await onApproveRequest(pendingRequest);
              } finally {
                setApproving(false);
              }
            }}
          >
            <KeyRound size={15} strokeWidth={2} aria-hidden="true" />
            <span>
              {approving
                ? isRtl
                  ? 'جاري التأجير...'
                  : 'Renting...'
                : isRtl
                  ? 'موافقة وتأجير الوحدة'
                  : 'Approve & Rent Unit'}
            </span>
          </button>
        </div>
      ) : null}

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
                  {formatMonthYear(lease.endDate, isRtl)}:{' '}
                  {lease.tenantName || (isRtl ? 'لا يوجد مستأجر' : 'No tenant assigned')} (
                  {statusLabel})
                </li>
              );
            })}
          </ul>
        )}
      </div>

      <div className="ll-unit-details-actions">
        {unit.activeLeaseId ? (
          <button
            type="button"
            className="ll-btn-secondary ll-view-lease-btn"
            onClick={() =>
              navigate(`/landlord/leases?leaseId=${unit.activeLeaseId}`)
            }
          >
            {isRtl ? 'عرض العقد النشط' : 'View Active Lease'}
          </button>
        ) : (
          <button
            type="button"
            className="ll-btn-primary ll-view-lease-btn"
            onClick={() => navigate(`/landlord/leases?unitId=${unit.id}`)}
          >
            <FilePlus2 size={15} strokeWidth={1.75} aria-hidden="true" />
            <span>{isRtl ? 'إنشاء عقد للوحدة' : 'Create Lease for Unit'}</span>
          </button>
        )}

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
