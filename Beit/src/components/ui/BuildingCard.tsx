import { Building2, MapPin } from 'lucide-react';
import type { Building } from '../../types/landlord';

interface BuildingCardProps {
  building: Building;
  isRtl: boolean;
}

export function BuildingCard({ building, isRtl }: BuildingCardProps) {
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
              <span>
                {building.address}, {building.city}
              </span>
            </p>
          </div>
        </div>
        <span className="ll-type-badge">
          {isRtl
            ? `${building.unitCount} وحدة`
            : `${building.unitCount} Units`}
        </span>
      </div>

      <div className="ll-building-meta">
        <div className="ll-meta-item">
          <span className="ll-meta-label">{isRtl ? 'الطوابق' : 'Floors'}</span>
          <span className="ll-meta-value">
            {building.floors !== null ? building.floors : '—'}
          </span>
        </div>
        <div className="ll-meta-item">
          <span className="ll-meta-label">{isRtl ? 'المدينة' : 'City'}</span>
          <span className="ll-meta-value">{building.city}</span>
        </div>
      </div>
    </article>
  );
}
