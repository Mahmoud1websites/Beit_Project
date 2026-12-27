import { MapPin, Pencil, Trash2 } from 'lucide-react';
import type { Building } from '../../types/landlord';
import { resolveBuildingImageUrl } from '../../services/buildingService';

interface BuildingCardProps {
  building: Building;
  isRtl: boolean;
  onManageUnits: (building: Building) => void;
  onEdit: (building: Building) => void;
  onDelete: (building: Building) => void;
}

/** One building: its picture, where it is, how big it is, and what can be done with it. */
export function BuildingCard({
  building,
  isRtl,
  onManageUnits,
  onEdit,
  onDelete,
}: BuildingCardProps) {
  return (
    <article className="ll-surface-card ll-building-card">
      {building.imageUrl && (
        <img
          className="ll-building-card-image"
          src={resolveBuildingImageUrl(building.imageUrl) ?? ''}
          alt={building.name}
          loading="lazy"
        />
      )}
      <div>
        <h2 className="ll-building-name">
          <bdi>{building.name}</bdi>
        </h2>
        <p className="ll-building-location">
          <MapPin size={14} strokeWidth={1.75} aria-hidden="true" />
          <bdi>
            {building.address}, {building.city}
          </bdi>
        </p>
      </div>

      <dl className="ll-building-meta">
        <div className="ll-meta-item">
          <dt className="ll-meta-label">{isRtl ? 'الوحدات' : 'Units'}</dt>
          <dd className="ll-meta-value">{building.unitCount}</dd>
        </div>
        <div className="ll-meta-item">
          <dt className="ll-meta-label">{isRtl ? 'الطوابق' : 'Floors'}</dt>
          <dd className="ll-meta-value">
            {building.floors ?? (isRtl ? 'غير محدد' : 'Not set')}
          </dd>
        </div>
      </dl>

      <div className="ll-building-actions">
        <button
          type="button"
          className="ll-building-units-btn"
          onClick={() => onManageUnits(building)}
        >
          <span>{isRtl ? 'عرض الوحدات' : 'See units'}</span>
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
