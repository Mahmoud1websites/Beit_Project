import { ArrowRight, Building2, MapPin, Pencil, Trash2 } from 'lucide-react';
import type { Building } from '../../types/landlord';

interface BuildingCardProps {
  building: Building;
  isRtl: boolean;
  onManageUnits: (building: Building) => void;
  onEdit: (building: Building) => void;
  onDelete: (building: Building) => void;
}

/** Formats singular/plural unit counts cleanly in English and Arabic. */
function formatUnitBadge(count: number, isRtl: boolean): string {
  if (isRtl) {
    if (count === 1) return 'وحدة واحدة';
    if (count === 2) return 'وحدتان';
    return `${count} وحدات`;
  }
  return count === 1 ? '1 Unit' : `${count} Units`;
}

/**
 * Property card presenting street address, city, floor count, unit count,
 * a direct Manage Units link, and Edit/Delete actions without duplicate city text.
 */
export function BuildingCard({
  building,
  isRtl,
  onManageUnits,
  onEdit,
  onDelete,
}: BuildingCardProps) {
  return (
    <article className="ll-surface-card ll-building-card">
      <div className="ll-building-card-head">
        <div className="ll-building-title-group">
          <span className="ll-building-icon" aria-hidden="true">
            <Building2 size={20} strokeWidth={1.75} />
          </span>
          <div>
            <h2 className="ll-building-name">{building.name}</h2>
            <p className="ll-building-location">
              <MapPin size={14} strokeWidth={1.75} aria-hidden="true" />
              <span>{building.address}</span>
            </p>
          </div>
        </div>
        <span className="ll-type-badge">
          {formatUnitBadge(building.unitCount, isRtl)}
        </span>
      </div>

      <div className="ll-building-meta ll-building-meta-3">
        <div className="ll-meta-item">
          <span className="ll-meta-label">{isRtl ? 'المدينة' : 'City'}</span>
          <span className="ll-meta-value">{building.city}</span>
        </div>
        <div className="ll-meta-item">
          <span className="ll-meta-label">{isRtl ? 'الطوابق' : 'Floors'}</span>
          <span className="ll-meta-value">
            {building.floors !== null ? building.floors : '—'}
          </span>
        </div>
        <div className="ll-meta-item">
          <span className="ll-meta-label">{isRtl ? 'الوحدات' : 'Units'}</span>
          <span className="ll-meta-value">{building.unitCount}</span>
        </div>
      </div>

      <div className="ll-building-actions">
        <button
          type="button"
          className="ll-building-units-btn"
          onClick={() => onManageUnits(building)}
        >
          <span>{isRtl ? 'إدارة الوحدات' : 'Manage Units'}</span>
          <ArrowRight size={14} strokeWidth={2} aria-hidden="true" />
        </button>

        <div className="ll-building-actions-right">
          <button
            type="button"
            className="ll-card-action-btn"
            onClick={() => onEdit(building)}
          >
            <Pencil size={14} strokeWidth={1.75} aria-hidden="true" />
            <span>{isRtl ? 'تعديل' : 'Edit'}</span>
          </button>
          <button
            type="button"
            className="ll-card-action-btn is-danger"
            onClick={() => onDelete(building)}
          >
            <Trash2 size={14} strokeWidth={1.75} aria-hidden="true" />
            <span>{isRtl ? 'حذف' : 'Delete'}</span>
          </button>
        </div>
      </div>
    </article>
  );
}
