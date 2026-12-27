import { type FormEvent, useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  ArrowRight,
  BedDouble,
  Building2,
  Calendar,
  CheckCircle2,
  ExternalLink,
  Eye,
  FileText,
  Layers,
  Mail,
  MapPin,
  Maximize2,
  Phone,
  Search,
  Sparkles,
  UserCheck,
  X,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuth } from '../../features/auth/useAuth';
import {
  BUILDING_STOCK_PHOTOS,
  fetchPublicBuildings,
  fetchTenantPortalData,
  submitTenantRentalRequest,
} from '../../features/home/discoverApi';
import type { PublicBuilding, PublicUnit } from '../../features/home/discoverApi';
import { parseApiError } from '../../services/apiError';
import { resolveLeaseDocumentUrl } from '../../services/leaseService';

function computeEndDateFromMonths(startDate: string, months: number): string {
  const parts = startDate.split('-').map(Number);
  const year = parts[0] ?? 2026;
  const month = (parts[1] ?? 1) - 1;
  const day = parts[2] ?? 1;
  const dt = new Date(Date.UTC(year, month + months, day - 1));
  return dt.toISOString().slice(0, 10);
}

function normalizeCityName(value: string): string {
  const normalized = value
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim()
    .toLowerCase()
    .replace(/\s+/g, ' ');
  const aliases: Record<string, string[]> = {
    saida: ['saida', 'sidon', 'sayda', 'صيدا'],
    beirut: ['beirut', 'بيروت'],
    tripoli: ['tripoli', 'trablous', 'طرابلس'],
    tyre: ['tyre', 'tyros', 'sour', 'صور'],
  };
  for (const [canonical, variants] of Object.entries(aliases)) {
    if (variants.includes(normalized)) return canonical;
  }
  return normalized;
}

export function DiscoverBuildingsSection() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [searchParams, setSearchParams] = useSearchParams();

  function getInitialCity(): string {
    const city = searchParams.get('city')?.trim();
    return city && city.length <= 60 ? city : 'all';
  }

  function getInitialNumber(
    name: 'minRent' | 'maxRent' | 'bedrooms'
  ): number | null {
    const raw = searchParams.get(name)?.trim();
    if (!raw) return null;
    const value = Number(raw);
    if (!Number.isFinite(value)) return null;
    if (name === 'bedrooms') {
      return Number.isInteger(value) && value >= 0 && value <= 10 ? value : null;
    }
    return value >= 0 ? value : null;
  }

  function getInitialVacancy(): boolean {
    const raw = searchParams.get('vacantOnly')?.trim().toLowerCase();
    return raw === 'true';
  }

  const [search, setSearch] = useState('');
  const [selectedCity, setSelectedCity] = useState<string>(getInitialCity);
  const [vacantOnly, setVacantOnly] = useState<boolean>(getInitialVacancy);
  const [minRent, setMinRent] = useState<number | null>(() =>
    getInitialNumber('minRent')
  );
  const [maxRent, setMaxRent] = useState<number | null>(() =>
    getInitialNumber('maxRent')
  );
  const [bedrooms, setBedrooms] = useState<number | null>(() =>
    getInitialNumber('bedrooms')
  );
  const [chatGptBannerVisible, setChatGptBannerVisible] = useState(
    () => searchParams.get('utm_source')?.toLowerCase() === 'chatgpt'
  );
  const [selectedBuilding, setSelectedBuilding] =
    useState<PublicBuilding | null>(null);
  const [selectedUnitId, setSelectedUnitId] = useState<string | null>(null);

  const [startDate, setStartDate] = useState<string>(() =>
    new Date().toISOString().slice(0, 10)
  );
  const [durationMonths, setDurationMonths] = useState<number>(12);
  const [tenantSignature, setTenantSignature] = useState<string>('');
  const [tenantNote, setTenantNote] = useState<string>('');
  const [previewDocUrl, setPreviewDocUrl] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);

  const {
    data: buildings = [],
    isLoading,
    isError,
    refetch,
  } = useQuery({
    queryKey: ['public-buildings'],
    queryFn: fetchPublicBuildings,
  });

  useEffect(() => {
    const next = new URLSearchParams(window.location.search);
    if (selectedCity !== 'all') next.set('city', selectedCity);
    else next.delete('city');

    if (minRent !== null) next.set('minRent', String(minRent));
    else next.delete('minRent');

    if (maxRent !== null) next.set('maxRent', String(maxRent));
    else next.delete('maxRent');

    if (bedrooms !== null) next.set('bedrooms', String(bedrooms));
    else next.delete('bedrooms');

    if (vacantOnly) next.set('vacantOnly', 'true');
    else next.delete('vacantOnly');

    setSearchParams(next, { replace: true });
  }, [
    selectedCity,
    minRent,
    maxRent,
    bedrooms,
    vacantOnly,
    setSearchParams,
  ]);

  const isTenant = user?.role === 'tenant';

  const tenantPortalQuery = useQuery({
    queryKey: ['tenant', 'portal'],
    queryFn: fetchTenantPortalData,
    enabled: isTenant,
  });

  const pendingRequestUnitIds = useMemo(() => {
    const set = new Set<string>();
    for (const req of tenantPortalQuery.data?.requests ?? []) {
      if (req.status === 'pending') {
        set.add(req.unitId);
      }
    }
    return set;
  }, [tenantPortalQuery.data]);

  const rentMutation = useMutation({
    mutationFn: submitTenantRentalRequest,
    onSuccess: () => {
      toast.success(
        'Rental request sent! The landlord can now approve and rent this apartment to you.'
      );
      setTenantNote('');
      setFormError(null);
      void queryClient.invalidateQueries({ queryKey: ['public-buildings'] });
      void queryClient.invalidateQueries({ queryKey: ['tenant', 'portal'] });
    },
    onError: (err) => {
      setFormError(parseApiError(err).message);
    },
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
    const effectiveMinRent =
      minRent !== null &&
      maxRent !== null &&
      minRent > maxRent
        ? null
        : minRent;
    const effectiveMaxRent =
      minRent !== null &&
      maxRent !== null &&
      minRent > maxRent
        ? null
        : maxRent;

    return buildings.filter((b) => {
      if (
        selectedCity !== 'all' &&
        normalizeCityName(b.city) !== normalizeCityName(selectedCity)
      ) {
        return false;
      }
      if (vacantOnly && b.vacant_units === 0) {
        return false;
      }

      const candidateUnits = b.units.filter((unit) => {
        if (vacantOnly && unit.status !== 'vacant') return false;
        if (
          bedrooms !== null &&
          (unit.bedrooms === null || unit.bedrooms < bedrooms)
        ) {
          return false;
        }
        if (
          effectiveMinRent !== null &&
          unit.monthly_rent < effectiveMinRent
        ) {
          return false;
        }
        if (
          effectiveMaxRent !== null &&
          unit.monthly_rent > effectiveMaxRent
        ) {
          return false;
        }
        return true;
      });

      if (
        bedrooms !== null ||
        effectiveMinRent !== null ||
        effectiveMaxRent !== null
      ) {
        if (candidateUnits.length === 0) return false;
      }

      if (!q) return true;
      return (
        b.name.toLowerCase().includes(q) ||
        b.city.toLowerCase().includes(q) ||
        b.address.toLowerCase().includes(q) ||
        b.landlord_name.toLowerCase().includes(q) ||
        b.units.some(
          (u) =>
            u.unit_number.toLowerCase().includes(q) ||
            u.unit_type.toLowerCase().includes(q)
        )
      );
    });
  }, [
    buildings,
    search,
    selectedCity,
    vacantOnly,
    bedrooms,
    minRent,
    maxRent,
  ]);

  const selectedUnit: PublicUnit | null = useMemo(() => {
    if (!selectedBuilding || selectedBuilding.units.length === 0) return null;
    if (selectedUnitId) {
      const match = selectedBuilding.units.find((u) => u.id === selectedUnitId);
      if (match) return match;
    }
    return (
      selectedBuilding.units.find((u) => u.status === 'vacant') ??
      selectedBuilding.units[0] ??
      null
    );
  }, [selectedBuilding, selectedUnitId]);

  function openBuildingModal(building: PublicBuilding) {
    const defaultUnit =
      building.units.find((u) => u.status === 'vacant') ??
      building.units[0] ??
      null;
    setSelectedBuilding(building);
    setSelectedUnitId(defaultUnit?.id ?? null);
    setStartDate(new Date().toISOString().slice(0, 10));
    setDurationMonths(defaultUnit?.lease_preview.default_duration_months ?? 12);
    setTenantSignature(user?.full_name ?? '');
    setTenantNote('');
    setPreviewDocUrl(null);
    setFormError(null);
  }

  function closeModal() {
    setSelectedBuilding(null);
    setSelectedUnitId(null);
    setPreviewDocUrl(null);
    setFormError(null);
  }

  function handleSelectUnit(unit: PublicUnit) {
    setSelectedUnitId(unit.id);
    setDurationMonths(unit.lease_preview.default_duration_months || 12);
    setPreviewDocUrl(null);
    setFormError(null);
  }

  function handleRentSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!selectedUnit) return;
    setFormError(null);

    const cleanSignature = tenantSignature.trim();
    if (cleanSignature.length < 2) {
      setFormError('Please enter your full name as your signature to agree to the lease terms.');
      return;
    }

    rentMutation.mutate({
      unitId: selectedUnit.id,
      startDate,
      durationMonths,
      tenantSignature: cleanSignature,
      tenantNote: tenantNote.trim() || undefined,
    });
  }

  const computedEndDate = computeEndDateFromMonths(startDate, durationMonths);

  function clearDiscoveryFilters() {
    setSearch('');
    setSelectedCity('all');
    setVacantOnly(false);
    setMinRent(null);
    setMaxRent(null);
    setBedrooms(null);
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
              Discover buildings &amp; available apartments
            </h2>
            <p className="discover-subtitle">
              Choose a building, review all apartment specs and lease rules upfront,
              and submit your rental request directly to the landlord.
            </p>
          </div>

          {!user ? (
            <Link to="/register?role=tenant" className="discover-join-btn">
              <span>Join as Tenant</span>
              <ArrowRight size={15} aria-hidden="true" />
            </Link>
          ) : isTenant ? (
            <Link to="/tenant" className="discover-join-btn">
              <span>My Rental Requests</span>
              <ArrowRight size={15} aria-hidden="true" />
            </Link>
          ) : null}
        </header>

        {chatGptBannerVisible && (
          <div className="discover-chatgpt-banner" role="status">
            <span>
              Showing results for {selectedCity === 'all' ? 'Lebanon' : selectedCity} from your ChatGPT search.
            </span>
            <button
              type="button"
              onClick={() => setChatGptBannerVisible(false)}
              aria-label="Dismiss ChatGPT search banner"
            >
              <X size={16} aria-hidden="true" />
            </button>
          </div>
        )}

        <div className="discover-toolbar">
          <label className="discover-search">
            <Search size={16} aria-hidden="true" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by building, city, landlord, or unit..."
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

            <label className="discover-number-filter">
              <span>Bedrooms</span>
              <input
                type="number"
                min="0"
                max="10"
                step="1"
                value={bedrooms ?? ''}
                onChange={(event) => {
                  const value = event.target.value;
                  if (!value) {
                    setBedrooms(null);
                    return;
                  }
                  const parsed = Number(value);
                  setBedrooms(
                    Number.isInteger(parsed) && parsed >= 0 && parsed <= 10
                      ? parsed
                      : null
                  );
                }}
              />
            </label>

            <label className="discover-number-filter">
              <span>Min $</span>
              <input
                type="number"
                min="0"
                step="1"
                value={minRent ?? ''}
                onChange={(event) =>
                  setMinRent(
                    event.target.value === ''
                      ? null
                      : Math.max(0, Number(event.target.value) || 0)
                  )
                }
              />
            </label>

            <label className="discover-number-filter">
              <span>Max $</span>
              <input
                type="number"
                min="0"
                step="1"
                value={maxRent ?? ''}
                onChange={(event) =>
                  setMaxRent(
                    event.target.value === ''
                      ? null
                      : Math.max(0, Number(event.target.value) || 0)
                  )
                }
              />
            </label>
          </div>
        </div>

        <p className="discover-results-count" aria-live="polite">
          {!isLoading && !isError
            ? `${filteredBuildings.length} building${filteredBuildings.length === 1 ? '' : 's'} found`
            : ''}
        </p>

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
              {selectedCity !== 'all'
                ? `No buildings found in ${selectedCity}`
                : buildings.length === 0
                  ? 'No buildings have been published yet. Landlords can add buildings from their dashboard.'
                  : 'No buildings match your current filters.'}
            </p>
            {(selectedCity !== 'all' ||
              vacantOnly ||
              minRent !== null ||
              maxRent !== null ||
              bedrooms !== null) && (
              <button
                type="button"
                className="discover-retry"
                onClick={clearDiscoveryFilters}
              >
                Clear filters
              </button>
            )}
          </div>
        ) : (
          <div className="discover-grid">
            {filteredBuildings.map((building, index) => {
              const photo =
                BUILDING_STOCK_PHOTOS[index % BUILDING_STOCK_PHOTOS.length];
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
                        {building.total_units} units ({building.occupied_units}{' '}
                        occupied)
                      </span>
                    </div>

                    <p className="building-landlord-line">
                      Managed by <strong>{building.landlord_name}</strong>
                      {building.lease_documents.length > 0 && (
                        <span className="building-doc-pill">
                          <FileText size={12} aria-hidden="true" />
                          Lease PDF attached
                        </span>
                      )}
                    </p>

                    {building.units.length > 0 && (
                      <div className="building-unit-pills">
                        {building.units.slice(0, 3).map((unit) => (
                          <span
                            key={unit.id}
                            className={`unit-mini-pill${
                              unit.status === 'vacant'
                                ? ' unit-mini-pill--vacant'
                                : ''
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
                      onClick={() => openBuildingModal(building)}
                    >
                      <span>View Building, Units &amp; Lease Info</span>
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
          onClick={closeModal}
        >
          <div
            className="building-modal building-modal--wide"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="building-modal-head">
              <div>
                <p className="discover-eyebrow">
                  <MapPin size={13} aria-hidden="true" />
                  <span>
                    {selectedBuilding.city} · {selectedBuilding.address}
                  </span>
                </p>
                <h3>{selectedBuilding.name}</h3>
                <div className="building-modal-summary-pills">
                  <span>
                    <Layers size={13} aria-hidden="true" />
                    {selectedBuilding.floors} Floors
                  </span>
                  <span>
                    <Building2 size={13} aria-hidden="true" />
                    {selectedBuilding.total_units} Units (
                    {selectedBuilding.vacant_units} vacant ·{' '}
                    {selectedBuilding.occupied_units} occupied)
                  </span>
                  <span>
                    <UserCheck size={13} aria-hidden="true" />
                    Landlord: {selectedBuilding.landlord_name}
                  </span>
                  <span>
                    <Mail size={13} aria-hidden="true" />
                    {selectedBuilding.landlord_email}
                  </span>
                  {selectedBuilding.landlord_phone && (
                    <span>
                      <Phone size={13} aria-hidden="true" />
                      {selectedBuilding.landlord_phone}
                    </span>
                  )}
                </div>

                {selectedBuilding.lease_documents.length > 0 && (
                  <div className="building-modal-docs-bar">
                    <span className="building-modal-docs-label">
                      <FileText size={13} aria-hidden="true" />
                      Building Lease Document(s):
                    </span>
                    {selectedBuilding.lease_documents.map((doc) => {
                      const fullUrl = resolveLeaseDocumentUrl(doc.document_url);
                      const isPreviewing = previewDocUrl === fullUrl;
                      return (
                        <div key={doc.lease_id} className="building-doc-chip-group">
                          <button
                            type="button"
                            className={`building-doc-btn${
                              isPreviewing ? ' is-active' : ''
                            }`}
                            onClick={() =>
                              setPreviewDocUrl(isPreviewing ? null : fullUrl)
                            }
                          >
                            <Eye size={13} aria-hidden="true" />
                            <span>
                              {isPreviewing ? 'Hide PDF' : `View ${doc.document_name}`}
                            </span>
                          </button>
                          <a
                            href={fullUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="building-doc-ext"
                            aria-label={`Open ${doc.document_name} in new tab`}
                            title="Open PDF in new tab"
                          >
                            <ExternalLink size={13} aria-hidden="true" />
                          </a>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
              <button
                type="button"
                className="building-modal-close"
                onClick={closeModal}
                aria-label="Close"
              >
                <X size={18} />
              </button>
            </div>

            {previewDocUrl && (
              <div className="building-pdf-viewer">
                <div className="building-pdf-viewer-head">
                  <span>Landlord Assigned Lease Document (PDF)</span>
                  <div className="building-pdf-viewer-actions">
                    <a
                      href={previewDocUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="building-doc-btn"
                    >
                      <ExternalLink size={13} aria-hidden="true" />
                      <span>Open in New Tab</span>
                    </a>
                    <button
                      type="button"
                      className="building-doc-btn"
                      onClick={() => setPreviewDocUrl(null)}
                    >
                      Close Preview
                    </button>
                  </div>
                </div>
                <iframe
                  src={previewDocUrl}
                  title="Lease Document PDF Preview"
                  className="building-pdf-frame"
                />
              </div>
            )}

            {selectedBuilding.units.length === 0 ? (
              <p className="discover-empty-text">
                No apartments have been listed inside this building yet.
              </p>
            ) : (
              <div className="building-modal-split">
                {/* Left Column: All units in this building */}
                <div className="building-modal-unit-list">
                  <h4 className="modal-section-title">
                    Apartments in {selectedBuilding.name} (
                    {selectedBuilding.units.length})
                  </h4>

                  <div className="building-modal-units">
                    {selectedBuilding.units.map((unit) => {
                      const isVacant = unit.status === 'vacant';
                      const isSelected = selectedUnit?.id === unit.id;
                      const alreadyRequested = pendingRequestUnitIds.has(unit.id);

                      return (
                        <button
                          key={unit.id}
                          type="button"
                          onClick={() => handleSelectUnit(unit)}
                          className={`modal-unit-card${
                            isSelected ? ' is-selected' : ''
                          }`}
                        >
                          <div className="modal-unit-card-top">
                            <div className="modal-unit-title">
                              <strong>Unit {unit.unit_number}</strong>
                              <span className="modal-unit-type">
                                {unit.unit_type}
                              </span>
                            </div>
                            <span
                              className={`modal-unit-status${
                                isVacant ? ' modal-unit-status--vacant' : ''
                              }`}
                            >
                              {alreadyRequested ? 'requested' : unit.status}
                            </span>
                          </div>

                          <div className="modal-unit-specs">
                            <span>
                              <Layers size={13} aria-hidden="true" />
                              Floor {unit.floor}
                            </span>
                            {unit.bedrooms !== null && (
                              <span>
                                <BedDouble size={13} aria-hidden="true" />
                                {unit.bedrooms} bd
                              </span>
                            )}
                            {unit.size_m2 !== null && (
                              <span>
                                <Maximize2 size={13} aria-hidden="true" />
                                {unit.size_m2} m²
                              </span>
                            )}
                            <strong className="modal-unit-card-price">
                              ${unit.monthly_rent}/mo
                            </strong>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Right Column: Full Unit Info, Lease Terms Preview, and Renting Action */}
                {selectedUnit && (
                  <div className="modal-unit-inspector">
                    <div className="modal-inspector-header">
                      <div>
                        <h4 className="modal-section-title">
                          Unit {selectedUnit.unit_number} — Full Details &amp;
                          Lease
                        </h4>
                        <p className="modal-inspector-sub">
                          Review apartment specs and lease agreement before
                          renting
                        </p>
                      </div>
                      <span className="modal-unit-rent">
                        ${selectedUnit.monthly_rent}
                        <small>/mo</small>
                      </span>
                    </div>

                    <div className="modal-info-grid">
                      <div>
                        <span className="modal-info-label">Type</span>
                        <strong className="capitalize">
                          {selectedUnit.unit_type}
                        </strong>
                      </div>
                      <div>
                        <span className="modal-info-label">Floor</span>
                        <strong>Floor {selectedUnit.floor}</strong>
                      </div>
                      <div>
                        <span className="modal-info-label">Bedrooms</span>
                        <strong>
                          {selectedUnit.bedrooms !== null
                            ? `${selectedUnit.bedrooms} Bedrooms`
                            : 'Studio / Open'}
                        </strong>
                      </div>
                      <div>
                        <span className="modal-info-label">Area</span>
                        <strong>
                          {selectedUnit.size_m2 !== null
                            ? `${selectedUnit.size_m2} m²`
                            : '—'}
                        </strong>
                      </div>
                      <div>
                        <span className="modal-info-label">
                          Security Deposit
                        </span>
                        <strong>
                          ${selectedUnit.lease_preview.suggested_deposit}
                        </strong>
                      </div>
                      <div>
                        <span className="modal-info-label">Payment Due Day</span>
                        <strong>
                          Day {selectedUnit.lease_preview.payment_due_day} of
                          month
                        </strong>
                      </div>
                    </div>

                    {selectedUnit.description && (
                      <div className="modal-desc-box">
                        <span className="modal-info-label">
                          Apartment Description
                        </span>
                        <p>{selectedUnit.description}</p>
                      </div>
                    )}

                    <div className="modal-lease-box">
                      <div className="modal-lease-box-head">
                        <span className="modal-lease-title">
                          <FileText size={14} aria-hidden="true" />
                          Lease Rules &amp; Availability
                        </span>
                        <span className="modal-lease-avail">
                          {selectedUnit.status === 'vacant'
                            ? 'Available immediately'
                            : selectedUnit.lease_preview.current_lease_end_date
                              ? `Occupied until ${selectedUnit.lease_preview.current_lease_end_date}`
                              : `Currently ${selectedUnit.status}`}
                        </span>
                      </div>
                      <pre className="modal-lease-rules">
                        {selectedUnit.lease_preview.rules}
                      </pre>

                      {selectedUnit.lease_preview.document_url && (
                        <div className="modal-lease-doc-row">
                          <span className="modal-lease-doc-name">
                            <FileText size={13} aria-hidden="true" />
                            {selectedUnit.lease_preview.document_name ||
                              'Assigned Lease Agreement.pdf'}
                          </span>
                          <div className="building-doc-chip-group">
                            <button
                              type="button"
                              className="building-doc-btn"
                              onClick={() => {
                                const url = resolveLeaseDocumentUrl(
                                  selectedUnit.lease_preview.document_url!
                                );
                                setPreviewDocUrl(
                                  previewDocUrl === url ? null : url
                                );
                              }}
                            >
                              <Eye size={13} aria-hidden="true" />
                              <span>
                                {previewDocUrl ===
                                resolveLeaseDocumentUrl(
                                  selectedUnit.lease_preview.document_url
                                )
                                  ? 'Hide PDF'
                                  : 'Preview PDF'}
                              </span>
                            </button>
                            <a
                              href={resolveLeaseDocumentUrl(
                                selectedUnit.lease_preview.document_url
                              )}
                              target="_blank"
                              rel="noreferrer"
                              className="building-doc-btn"
                            >
                              <ExternalLink size={13} aria-hidden="true" />
                              <span>Open PDF</span>
                            </a>
                          </div>
                        </div>
                      )}
                    </div>

                    {selectedUnit.status !== 'vacant' ? (
                      <div className="modal-status-banner is-muted">
                        This apartment is currently{' '}
                        <strong>{selectedUnit.status}</strong> and unavailable for
                        new rentals.
                      </div>
                    ) : pendingRequestUnitIds.has(selectedUnit.id) ? (
                      <div className="modal-status-banner is-ok">
                        <CheckCircle2 size={18} aria-hidden="true" />
                        <div>
                          <strong>Rental request sent to landlord!</strong>
                          <p>
                            The landlord now sees your application and can click{' '}
                            <em>Approve &amp; Rent</em> to finalize your lease.{' '}
                            <Link to="/tenant" className="underline font-semibold">
                              Track in My Portal
                            </Link>
                          </p>
                        </div>
                      </div>
                    ) : !user ? (
                      <div className="modal-guest-cta">
                        <p>
                          Sign in or create a free Tenant account to submit a
                          rental request for Unit {selectedUnit.unit_number}.
                        </p>
                        <div className="modal-guest-actions">
                          <Link
                            to="/login"
                            className="modal-unit-btn"
                            onClick={closeModal}
                          >
                            Sign in to Rent
                          </Link>
                          <Link
                            to="/register?role=tenant"
                            className="modal-unit-btn modal-unit-btn--secondary"
                            onClick={closeModal}
                          >
                            Register as Tenant
                          </Link>
                        </div>
                      </div>
                    ) : !isTenant ? (
                      <div className="modal-status-banner is-muted">
                        You are signed in as <strong>{user.role}</strong>. Sign
                        in with a tenant account to rent an apartment.
                      </div>
                    ) : (
                      <form
                        className="modal-rent-form"
                        onSubmit={handleRentSubmit}
                        noValidate
                      >
                        <div className="modal-rent-grid">
                          <label className="modal-rent-field">
                            <span>Move-in Start Date</span>
                            <div className="modal-date-wrap">
                              <Calendar size={14} aria-hidden="true" />
                              <input
                                type="date"
                                value={startDate}
                                onChange={(e) => setStartDate(e.target.value)}
                                required
                              />
                            </div>
                          </label>

                          <label className="modal-rent-field">
                            <span>Lease Duration</span>
                            <select
                              value={durationMonths}
                              onChange={(e) =>
                                setDurationMonths(Number(e.target.value))
                              }
                            >
                              <option value={6}>6 Months</option>
                              <option value={12}>12 Months (1 Year)</option>
                              <option value={24}>24 Months (2 Years)</option>
                            </select>
                          </label>
                        </div>

                        <p className="modal-rent-term-summary">
                          Proposed term: <strong>{startDate}</strong> to{' '}
                          <strong>{computedEndDate}</strong> · Monthly rent{' '}
                          <strong>${selectedUnit.monthly_rent}</strong> ·
                          Deposit{' '}
                          <strong>
                            ${selectedUnit.lease_preview.suggested_deposit}
                          </strong>
                        </p>

                        <label className="modal-rent-field">
                          <span>Digital Signature (Agreeing to Lease Rules)</span>
                          <input
                            type="text"
                            value={tenantSignature}
                            onChange={(e) => setTenantSignature(e.target.value)}
                            placeholder="Type your full name to sign"
                            required
                          />
                        </label>

                        <label className="modal-rent-field">
                          <span>Message to Landlord (Optional)</span>
                          <textarea
                            rows={2}
                            value={tenantNote}
                            onChange={(e) => setTenantNote(e.target.value)}
                            placeholder="e.g., Preferred move-in time or questions..."
                          />
                        </label>

                        {formError && (
                          <div className="modal-form-error" role="alert">
                            {formError}
                          </div>
                        )}

                        <button
                          type="submit"
                          className="building-cta"
                          disabled={rentMutation.isPending}
                        >
                          <span>
                            {rentMutation.isPending
                              ? 'Submitting Rental Request...'
                              : `Rent Unit ${selectedUnit.unit_number} ($${selectedUnit.monthly_rent}/mo)`}
                          </span>
                          <ArrowRight size={15} aria-hidden="true" />
                        </button>
                      </form>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
