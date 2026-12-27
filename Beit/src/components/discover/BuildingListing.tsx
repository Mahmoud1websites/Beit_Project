import { ArrowRight, Building2, FileText, Layers, MapPin } from 'lucide-react';
import type { PublicBuilding } from '../../features/home/discoverApi';
import { useLanguage } from '../../features/i18n/useLanguage';
import { resolveBuildingImageUrl } from '../../services/buildingService';
import { keepAmountOrder } from '../../utils/place';

interface BuildingListingProps {
  building: PublicBuilding;
  onOpen: () => void;
}

/** One building card on the Discover page. */
export function BuildingListing({ building, onOpen }: BuildingListingProps) {
  const { tx } = useLanguage();
  const imageUrl = resolveBuildingImageUrl(building.image_url);
  const startingRent = keepAmountOrder(`$${building.starting_rent}`);

  return (
    <article className="building-card">
      <div className="building-media">
        {imageUrl ? (
          <img src={imageUrl} alt={building.name} loading="lazy" />
        ) : (
          <div className="building-media-empty" aria-hidden="true">
            <Building2 size={40} />
          </div>
        )}
        <span
          className={`building-badge${
            building.vacant_units > 0 ? ' building-badge--ok' : ' building-badge--full'
          }`}
        >
          {building.vacant_units > 0
            ? tx(`${building.vacant_units} vacant`, `شاغرة: ${building.vacant_units}`)
            : tx('Fully occupied', 'مؤجر بالكامل')}
        </span>
        {building.starting_rent !== null && (
          <span className="building-price">
            {tx(`From ${startingRent}/mo`, `من ${startingRent} شهرياً`)}
          </span>
        )}
      </div>

      <div className="building-body">
        <div className="building-top">
          <h3>
            <bdi>{building.name}</bdi>
          </h3>
          <p className="building-loc">
            <MapPin size={14} aria-hidden="true" />
            <span>
              <bdi>{building.city}</bdi> · <bdi>{building.address}</bdi>
            </span>
          </p>
        </div>

        <div className="building-meta">
          <span>
            <Layers size={14} aria-hidden="true" />
            {tx(`${building.floors} floors`, `الطوابق: ${building.floors}`)}
          </span>
          <span>
            <Building2 size={14} aria-hidden="true" />
            {tx(
              `${building.total_units} units (${building.occupied_units} occupied)`,
              `الوحدات: ${building.total_units} (المؤجرة: ${building.occupied_units})`
            )}
          </span>
        </div>

        <p className="building-landlord-line">
          <span>
            {tx('Managed by', 'بإدارة')}{' '}
            <strong>
              <bdi>{building.landlord_name}</bdi>
            </strong>
          </span>
          {building.lease_documents.length > 0 && (
            <span className="building-doc-pill">
              <FileText size={12} aria-hidden="true" />
              {tx('Lease PDF attached', 'عقد PDF مرفق')}
            </span>
          )}
        </p>

        {building.units.length > 0 && (
          <div className="building-unit-pills">
            {building.units.slice(0, 3).map((unit) => (
              <span
                key={unit.id}
                dir="ltr"
                className={`unit-mini-pill${
                  unit.status === 'vacant' ? ' unit-mini-pill--vacant' : ''
                }`}
              >
                #{unit.unit_number} · ${unit.monthly_rent}
              </span>
            ))}
          </div>
        )}

        <button type="button" className="building-cta" onClick={onOpen}>
          <span>
            {tx('View Building, Units & Lease Info', 'عرض المبنى والوحدات ومعلومات العقد')}
          </span>
          <ArrowRight size={15} aria-hidden="true" />
        </button>
      </div>
    </article>
  );
}
