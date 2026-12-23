import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  ArrowRight,
  BedDouble,
  Building2,
  CheckCircle2,
  Layers,
  MapPin,
  Maximize2,
  Search,
  Sparkles,
  X,
} from 'lucide-react';
import { useAuth } from '../../features/auth/useAuth';
import {
  BUILDING_STOCK_PHOTOS,
  fetchPublicBuildings,
} from '../../features/home/discoverApi';
import type { PublicBuilding, PublicUnit } from '../../features/home/discoverApi';
import { createTenantRentalRequest } from '../../services/rentalRequestService';

export function DiscoverBuildingsSection() {
  const { user } = useAuth();
  const [search, setSearch] = useState('');
  const [selectedCity, setSelectedCity] = useState<string>('all');
  const [vacantOnly, setVacantOnly] = useState<boolean>(false);
  const [selectedBuilding, setSelectedBuilding] = useState<PublicBuilding | null>(null);
  const [requestedUnitIds, setRequestedUnitIds] = useState<Set<string>>(
    () => new Set()
  );
  const [requestingUnitId, setRequestingUnitId] = useState<string | null>(null);
  const [requestError, setRequestError] = useState<string | null>(null);
  const [failedUnitId, setFailedUnitId] = useState<string | null>(null);

  const { data: buildings = [], isLoading, isError, refetch } = useQuery({
    queryKey: ['public-buildings'],
    queryFn: fetchPublicBuildings,
  });

  const cities = useMemo(() => {
    const set = new Set<string>();
    for (const b of buildings) {
      if (b.city) set.add(b.city);
    }
    return ['all', ...Array.from(set)];
  }, [buildings]);

  const filteredBuildings = useMemo(() => {
    const q = search.trim().toLowerCase();
    return buildings.filter((b) => {
      if (selectedCity !== 'all' && b.city.toLowerCase() !== selectedCity.toLowerCase()) {
        return false;
      }
      if (vacantOnly && b.vacant_units === 0) {
        return false;
      }
      if (!q) return true;
      return (
        b.name.toLowerCase().includes(q) ||
        b.city.toLowerCase().includes(q) ||
        b.address.toLowerCase().includes(q) ||
        b.units.some(
          (u) => u.unit_number.toLowerCase().includes(q) || u.unit_type.toLowerCase().includes(q)
        )
      );
    });
  }, [buildings, search, selectedCity, vacantOnly]);

  async function handleRentRequest(unit: PublicUnit) {
    if (user?.role !== 'tenant') return;
    setRequestingUnitId(unit.id);
    setRequestError(null);
    setFailedUnitId(null);
    try {
      await createTenantRentalRequest(unit.id);
      setRequestedUnitIds((current) => new Set(current).add(unit.id));
    } catch {
      setFailedUnitId(unit.id);
      setRequestError(
        'We could not submit your request. The unit may no longer be available; please refresh and try again.'
      );
    } finally {
      setRequestingUnitId(null);
    }
  }

  return (
    <section
      id="discover"
      className="discover-section"
      aria-labelledby="discover-heading"
    >
      <div className="discover-inner">
        <header className="discover-header">
          <div>
            <p className="discover-eyebrow">
              <Sparkles size={13} aria-hidden="true" />
              <span>Live Landlord Listings</span>
            </p>
            <h2 id="discover-heading" className="discover-title">
              Discover buildings &amp; available units
            </h2>
            <p className="discover-subtitle">
              Browse real buildings published by verified landlords, inspect available units,
              and request your next home.
            </p>
          </div>

          {!user && (
            <Link to="/register?role=tenant" className="discover-join-btn">
              <span>Join as Tenant</span>
              <ArrowRight size={15} aria-hidden="true" />
            </Link>
          )}
        </header>

        <div className="discover-toolbar">
          <label className="discover-search">
            <Search size={16} aria-hidden="true" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by building, city, or unit..."
              aria-label="Search buildings"
            />
          </label>

          <div className="discover-filters">
            {cities.map((city) => {
              const active = selectedCity === city;
              return (
                <button
                  key={city}
                  type="button"
                  onClick={() => setSelectedCity(city)}
                  className={`discover-chip${active ? ' discover-chip--active' : ''}`}
                >
                  {city === 'all' ? 'All cities' : city}
                </button>
              );
            })}

            <button
              type="button"
              onClick={() => setVacantOnly((v) => !v)}
              className={`discover-chip${vacantOnly ? ' discover-chip--active' : ''}`}
            >
              Vacant only
            </button>
          </div>
        </div>

        {isLoading ? (
          <div className="discover-grid">
            {[0, 1, 2].map((skeleton) => (
              <div key={skeleton} className="building-card building-card--skeleton" />
            ))}
          </div>
        ) : isError ? (
          <div className="discover-empty">
            <p>
              Could not load live buildings right now. Make sure the backend server is running.
            </p>
            <button type="button" className="discover-retry" onClick={() => refetch()}>
              Try again
            </button>
          </div>
        ) : filteredBuildings.length === 0 ? (
          <div className="discover-empty">
            <Building2 size={28} aria-hidden="true" />
            <p>
              {buildings.length === 0
                ? 'No buildings have been published yet. Landlords can add buildings from their dashboard.'
                : 'No buildings match your current filters.'}
            </p>
          </div>
        ) : (
          <div className="discover-grid">
            {filteredBuildings.map((building, index) => {
              const photo = BUILDING_STOCK_PHOTOS[index % BUILDING_STOCK_PHOTOS.length];
              return (
                <article key={building.id} className="building-card">
                  <div className="building-media">
                    <img src={photo} alt={building.name} loading="lazy" />
                    <span
                      className={`building-badge${
                        building.vacant_units > 0
                          ? ' building-badge--ok'
                          : ' building-badge--full'
                      }`}
                    >
                      {building.vacant_units > 0
                        ? `${building.vacant_units} vacant`
                        : 'Fully occupied'}
                    </span>
                    {building.starting_rent !== null && (
                      <span className="building-price">
                        From ${building.starting_rent}/mo
                      </span>
                    )}
                  </div>

                  <div className="building-body">
                    <div className="building-top">
                      <h3>{building.name}</h3>
                      <p className="building-loc">
                        <MapPin size={14} aria-hidden="true" />
                        <span>
                          {building.city} · {building.address}
                        </span>
                      </p>
                    </div>

                    <div className="building-meta">
                      <span>
                        <Layers size={14} aria-hidden="true" />
                        {building.floors} floors
                      </span>
                      <span>
                        <Building2 size={14} aria-hidden="true" />
                        {building.total_units} units
                      </span>
                    </div>

                    {building.units.length > 0 && (
                      <div className="building-unit-pills">
                        {building.units.slice(0, 3).map((unit) => (
                          <span
                            key={unit.id}
                            className={`unit-mini-pill${
                              unit.status === 'vacant' ? ' unit-mini-pill--vacant' : ''
                            }`}
                          >
                            #{unit.unit_number} · ${unit.monthly_rent}
                          </span>
                        ))}
                      </div>
                    )}

                    <button
                      type="button"
                      className="building-cta"
                      onClick={() => {
                        setRequestError(null);
                        setFailedUnitId(null);
                        setSelectedBuilding(building);
                      }}
                    >
                      <span>Inspect units &amp; rent</span>
                      <ArrowRight size={15} aria-hidden="true" />
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>

      {selectedBuilding && (
        <div
          className="building-modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label={selectedBuilding.name}
          onClick={() => setSelectedBuilding(null)}
        >
          <div className="building-modal" onClick={(e) => e.stopPropagation()}>
            <div className="building-modal-head">
              <div>
                <p className="discover-eyebrow">
                  <MapPin size={13} aria-hidden="true" />
                  <span>
                    {selectedBuilding.city} · {selectedBuilding.address}
                  </span>
                </p>
                <h3>{selectedBuilding.name}</h3>
              </div>
              <button
                type="button"
                className="building-modal-close"
                onClick={() => setSelectedBuilding(null)}
                aria-label="Close"
              >
                <X size={18} />
              </button>
            </div>

            <div className="building-modal-units">
              {selectedBuilding.units.length === 0 ? (
                <p className="discover-empty-text">No units listed in this building yet.</p>
              ) : (
                selectedBuilding.units.map((unit) => {
                  const isVacant = unit.status === 'vacant';
                  const isRequested = requestedUnitIds.has(unit.id);

                  return (
                    <div key={unit.id} className="modal-unit-row">
                      <div className="modal-unit-info">
                        <div className="modal-unit-title">
                          <strong>Unit {unit.unit_number}</strong>
                          <span className="modal-unit-type">{unit.unit_type}</span>
                          <span
                            className={`modal-unit-status${
                              isVacant ? ' modal-unit-status--vacant' : ''
                            }`}
                          >
                            {unit.status}
                          </span>
                        </div>

                        <div className="modal-unit-specs">
                          <span>
                            <Layers size={13} aria-hidden="true" />
                            Floor {unit.floor}
                          </span>
                          <span>
                            <BedDouble size={13} aria-hidden="true" />
                            {unit.bedrooms} bed
                          </span>
                          <span>
                            <Maximize2 size={13} aria-hidden="true" />
                            {unit.size_m2} m²
                          </span>
                        </div>

                        {unit.description && (
                          <p className="modal-unit-desc">{unit.description}</p>
                        )}
                      </div>

                      <div className="modal-unit-action">
                        <span className="modal-unit-rent">
                          ${unit.monthly_rent}
                          <small>/mo</small>
                        </span>

                        {!isVacant ? (
                          <span className="modal-unit-taken">Occupied</span>
                        ) : isRequested ? (
                          <span className="modal-unit-sent">
                            <CheckCircle2 size={15} aria-hidden="true" />
                            Request sent
                          </span>
                        ) : user?.role === 'tenant' ? (
                          <button
                            type="button"
                            className="modal-unit-btn"
                            disabled={requestingUnitId === unit.id}
                            onClick={() => void handleRentRequest(unit)}
                          >
                            {requestingUnitId === unit.id
                              ? 'Sending…'
                              : 'Request to rent'}
                          </button>
                        ) : user ? (
                          <span className="modal-unit-taken">
                            Tenant account required
                          </span>
                        ) : (
                          <Link
                            to="/register?role=tenant"
                            className="modal-unit-btn"
                            onClick={() => setSelectedBuilding(null)}
                          >
                            Sign up to rent
                          </Link>
                        )}
                        {requestError && failedUnitId === unit.id && (
                          <span className="modal-unit-error" role="alert">
                            {requestError}
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
