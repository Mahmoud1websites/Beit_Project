import { FilePlus2, KeyRound, Pencil, Trash2 } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import type { RentalRequest, Unit } from '../../types/landlord';
import { getLeaseStateLabel } from '../../utils/leaseState';
import { joinFacts } from '../../utils/place';
import {
  formatCurrency,
  formatFloorLabel,
  formatMonthYear,
  formatShortDate,
  getUnitDisplayStatus,
  getUnitStatusLabel,
  getUnitTypeLabel,
} from '../../utils/unitValidation';

interface UnitDetailsPanelProps {
  unit: Unit | null;
  pendingRequest?: RentalRequest | null;
  isRtl: boolean;
  onEdit: (unit: Unit) => void;
  onDelete: (unit: Unit) => void;
}

/**
 * Right-hand unit inspector showing building, unit type/specs, rent, current tenant,
 * pending tenant rental request (with a button to accept it and set the lease), lease history, and actions.
 */
export function UnitDetailsPanel({
  unit,
  pendingRequest,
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

  const displayStatus = getUnitDisplayStatus(unit);
  const facts = joinFacts(
    [
      formatFloorLabel(unit.floor, isRtl),
      unit.sizeM2 !== null && (isRtl ? `${unit.sizeM2} م²` : `${unit.sizeM2} m²`),
      unit.bedrooms !== null &&
        (isRtl
          ? `غرف النوم: ${unit.bedrooms}`
          : `${unit.bedrooms} ${unit.bedrooms === 1 ? 'bedroom' : 'bedrooms'}`),
    ],
    isRtl
  );

  return (
    <aside className="ll-surface-card ll-unit-details-card">
      <div className="ll-unit-details-head">
        <div>
          <h2 className="ll-unit-details-title">
            {isRtl ? `وحدة ${unit.unitNumber}` : `Unit ${unit.unitNumber}`}
          </h2>
          <p className="ll-cell-secondary">
            {joinFacts([unit.buildingName, getUnitTypeLabel(unit.unitType, isRtl)], isRtl)}
          </p>
        </div>
        <span className={`ll-status-pill is-${displayStatus}`}>
          {getUnitStatusLabel(displayStatus, isRtl)}
        </span>
      </div>

      <dl className="ll-unit-dl">
        <div className="ll-unit-dl-item">
          <dt className="ll-unit-dt">
            {isRtl ? 'التفاصيل' : 'Details'}
          </dt>
          <dd className="ll-unit-dd">{facts}</dd>
        </div>

        <div className="ll-unit-dl-item">
          <dt className="ll-unit-dt">
            {isRtl ? 'الإيجار الشهري' : 'Monthly rent'}
          </dt>
          <dd className="ll-unit-dd is-num">
            {formatCurrency(unit.monthlyRent)}
          </dd>
        </div>

        <div className="ll-unit-dl-item">
          <dt className="ll-unit-dt">
            {unit.awaitingTenant
              ? isRtl
                ? 'محجوزة للمستأجر'
                : 'Held for'
              : isRtl
                ? 'المستأجر'
                : 'Tenant'}
          </dt>
          <dd className="ll-unit-dd">
            <bdi>
              {unit.currentTenantName ?? (isRtl ? 'لا يوجد مستأجر' : 'No tenant')}
            </bdi>
          </dd>
        </div>

        {unit.leaseEndsAt && (
          <div className="ll-unit-dl-item">
            <dt className="ll-unit-dt">{isRtl ? 'ينتهي العقد' : 'Lease ends'}</dt>
            <dd className="ll-unit-dd is-num">
              {formatShortDate(unit.leaseEndsAt, isRtl)}
            </dd>
          </div>
        )}
      </dl>

      {unit.description ? (
        <div className="ll-unit-notes-box" dir="auto">{unit.description}</div>
      ) : null}

      {pendingRequest && !pendingRequest.unitOnHold ? (
        <div className="ll-unit-request-box">
          <span className="ll-unit-request-title">
            {isRtl ? 'مستأجر يريد هذه الوحدة' : 'A tenant wants this unit'}
          </span>
          <p className="ll-cell-primary">
            <bdi>{pendingRequest.tenantName}</bdi>
          </p>
          <p className="ll-cell-secondary">
            {isRtl ? 'تاريخ الانتقال:' : 'Move-in:'}{' '}
            {formatShortDate(pendingRequest.startDate, isRtl)}
          </p>
          <button
            type="button"
            className="ll-btn-primary ll-view-lease-btn"
            onClick={() =>
              navigate(
                `/landlord/leases?unitId=${unit.id}&rentalRequestId=${pendingRequest.id}`
              )
            }
          >
            <KeyRound size={15} strokeWidth={2} aria-hidden="true" />
            <span>
              {isRtl ? 'قبول وإعداد العقد' : 'Accept and set lease'}
            </span>
          </button>
        </div>
      ) : null}

      <div className="ll-lease-history">
        <h3 className="ll-lease-history-title">
          {isRtl ? 'العقود السابقة والحالية' : 'Past and current leases'}
        </h3>

        {unit.leaseHistory.length === 0 ? (
          <p className="ll-lease-history-empty">
            {isRtl ? 'لا توجد عقود لهذه الوحدة بعد.' : 'No leases yet.'}
          </p>
        ) : (
          <ul className="ll-lease-history-list">
            {unit.leaseHistory.map((lease) => (
              <li key={lease.id}>
                <strong>
                  <bdi>
                    {lease.tenantName || (isRtl ? 'لا يوجد مستأجر' : 'No tenant')}
                  </bdi>
                </strong>
                <span>
                  {isRtl
                    ? `من ${formatMonthYear(lease.startDate, true)} إلى ${formatMonthYear(lease.endDate, true)}`
                    : `${formatMonthYear(lease.startDate, false)} to ${formatMonthYear(lease.endDate, false)}`}
                </span>
                <span>{getLeaseStateLabel(lease, isRtl)}</span>
              </li>
            ))}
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
            {unit.awaitingTenant
              ? isRtl
                ? 'عرض العقد المرسل'
                : 'See the sent lease'
              : isRtl
                ? 'عرض العقد'
                : 'See the lease'}
          </button>
        ) : (
          <button
            type="button"
            className="ll-btn-primary ll-view-lease-btn"
            onClick={() => navigate(`/landlord/leases?unitId=${unit.id}`)}
          >
            <FilePlus2 size={15} strokeWidth={1.75} aria-hidden="true" />
            <span>{isRtl ? 'إنشاء عقد' : 'Create a lease'}</span>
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
