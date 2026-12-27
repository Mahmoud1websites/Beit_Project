import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ArrowRight, Building2, Search, Sparkles } from 'lucide-react';
import { useAuth } from '../../features/auth/useAuth';
import {
  fetchPublicBuildings,
  fetchTenantPortalData,
} from '../../features/home/discoverApi';
import type { PublicBuilding } from '../../features/home/discoverApi';
import { useLanguage } from '../../features/i18n/useLanguage';
import { BuildingListing } from '../discover/BuildingListing';
import { getPublicUnitTypeLabel } from '../discover/discoverText';
import { RentApartmentModal } from '../discover/RentApartmentModal';
import { SkeletonBlock } from '../ui/LandlordSkeleton';

function matchesSearch(building: PublicBuilding, search: string): boolean {
  const words = search.trim().toLowerCase();
  if (!words) return true;
  return [
    building.name,
    building.city,
    building.address,
    building.landlord_name,
    ...building.units.flatMap((unit) => [
      unit.unit_number,
      unit.unit_type,
      getPublicUnitTypeLabel(unit.unit_type, true),
    ]),
  ].some((text) => text.toLowerCase().includes(words));
}

export function DiscoverBuildingsSection() {
  const { user } = useAuth();
  const { tx } = useLanguage();
  const isTenant = user?.role === 'tenant';

  const [search, setSearch] = useState('');
  const [city, setCity] = useState('');
  const [availableOnly, setAvailableOnly] = useState(false);
  const [openBuildingId, setOpenBuildingId] = useState<string | null>(null);

  const buildingsQuery = useQuery({
    queryKey: ['public-buildings'],
    queryFn: fetchPublicBuildings,
  });
  const portalQuery = useQuery({
    queryKey: ['tenant', 'portal'],
    queryFn: fetchTenantPortalData,
    enabled: isTenant,
  });

  const buildings = useMemo(() => buildingsQuery.data ?? [], [buildingsQuery.data]);
  const cities = useMemo(
    () => [...new Set(buildings.map((building) => building.city).filter(Boolean))],
    [buildings]
  );
  const requestedUnitIds = useMemo(
    () =>
      new Set(
        (portalQuery.data?.requests ?? [])
          .filter((request) => request.status === 'pending')
          .map((request) => request.unitId)
      ),
    [portalQuery.data]
  );

  const visibleBuildings = buildings.filter(
    (building) =>
      (!city || building.city === city) &&
      (!availableOnly || building.vacant_units > 0) &&
      matchesSearch(building, search)
  );
  const openBuilding = buildings.find((building) => building.id === openBuildingId);
  const arrow = <ArrowRight size={15} aria-hidden="true" />;

  return (
    <section id="discover" className="discover-section" aria-labelledby="discover-heading">
      <div className="discover-inner">
        <header className="discover-header">
          <div>
            <p className="discover-eyebrow">
              <Sparkles size={13} aria-hidden="true" />
              <span>{tx('Live Landlord Listings', 'عروض مباشرة من المالكين')}</span>
            </p>
            <h2 id="discover-heading" className="discover-title">
              {tx(
                'Discover buildings & available apartments',
                'اكتشف المباني والشقق المتاحة'
              )}
            </h2>
            <p className="discover-subtitle">
              {tx(
                'Choose a building, review all apartment specs and lease rules upfront, and submit your rental request directly to the landlord.',
                'اختر مبنى، واطّلع على مواصفات الشقق وشروط العقد مسبقاً، ثم أرسل طلب الإيجار مباشرة إلى المالك.'
              )}
            </p>
          </div>

          {!user ? (
            <Link to="/register?role=tenant" className="discover-join-btn">
              <span>{tx('Join as Tenant', 'انضم كمستأجر')}</span>
              {arrow}
            </Link>
          ) : isTenant ? (
            <Link to="/tenant#requests" className="discover-join-btn">
              <span>{tx('My Rental Requests', 'طلبات الإيجار')}</span>
              {arrow}
            </Link>
          ) : null}
        </header>

        <div className="discover-toolbar">
          <label className="discover-search">
            <Search size={16} aria-hidden="true" />
            <input
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder={tx(
                'Search by building, city, landlord, or unit...',
                'ابحث عن مبنى أو مدينة أو مالك أو وحدة...'
              )}
              aria-label={tx('Search buildings', 'البحث في المباني')}
            />
          </label>

          <div className="discover-filters">
            {['', ...cities].map((name) => (
              <button
                key={name}
                type="button"
                aria-pressed={city === name}
                onClick={() => setCity(name)}
                className={`discover-chip${city === name ? ' discover-chip--active' : ''}`}
              >
                {name || tx('All cities', 'كل المدن')}
              </button>
            ))}
            <button
              type="button"
              aria-pressed={availableOnly}
              onClick={() => setAvailableOnly((current) => !current)}
              className={`discover-chip${availableOnly ? ' discover-chip--active' : ''}`}
            >
              {tx('Vacant only', 'الشاغرة فقط')}
            </button>
          </div>
        </div>

        {buildingsQuery.isPending ? (
          <div
            className="discover-grid"
            role="status"
            aria-label={tx('Loading buildings', 'جارٍ تحميل المباني')}
          >
            {[0, 1, 2].map((item) => (
              <div key={item} className="building-card">
                <SkeletonBlock className="building-media" />
                <div className="building-body ll-skeleton-stack">
                  <SkeletonBlock className="ll-sk-heading" />
                  <SkeletonBlock className="ll-sk-sub" />
                  <SkeletonBlock className="ll-sk-sub" />
                  <SkeletonBlock className="ll-sk-input" />
                </div>
              </div>
            ))}
          </div>
        ) : buildingsQuery.isError ? (
          <div className="discover-empty" role="alert">
            <p>{tx("We couldn't load the buildings.", 'تعذّر تحميل المباني.')}</p>
            <button
              type="button"
              className="discover-retry"
              onClick={() => void buildingsQuery.refetch()}
            >
              {tx('Try again', 'حاول مرة أخرى')}
            </button>
          </div>
        ) : visibleBuildings.length === 0 ? (
          <div className="discover-empty">
            <Building2 size={28} aria-hidden="true" />
            <p>
              {buildings.length === 0
                ? tx(
                    'No buildings have been published yet. Landlords can add buildings from their dashboard.',
                    'لم تُنشر أي مبانٍ بعد. يمكن للمالكين إضافة المباني من لوحة التحكم.'
                  )
                : tx(
                    'No buildings match your current filters.',
                    'لا توجد مبانٍ تطابق بحثك.'
                  )}
            </p>
          </div>
        ) : (
          <div className="discover-grid">
            {visibleBuildings.map((building) => (
              <BuildingListing
                key={building.id}
                building={building}
                onOpen={() => setOpenBuildingId(building.id)}
              />
            ))}
          </div>
        )}
      </div>

      {openBuilding && (
        <RentApartmentModal
          building={openBuilding}
          requestedUnitIds={requestedUnitIds}
          onClose={() => setOpenBuildingId(null)}
        />
      )}
    </section>
  );
}
