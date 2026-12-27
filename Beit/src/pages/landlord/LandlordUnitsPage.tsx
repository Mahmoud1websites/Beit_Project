import { Building2, Plus } from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useOutletContext, useSearchParams } from 'react-router-dom';
import { AddUnitModal } from '../../components/ui/AddUnitModal';
import { DeleteUnitModal } from '../../components/ui/DeleteUnitModal';
import {
  UnitsTableRowsSkeleton,
  UnitsWorkspaceSkeleton,
} from '../../components/ui/LandlordSkeleton';
import { UnitDetailsPanel } from '../../components/ui/UnitDetailsPanel';
import { ViewTabs } from '../../components/ui/ViewTabs';
import { fetchLandlordBuildings } from '../../services/buildingService';
import {
  fetchLandlordRentalRequests,
} from '../../services/leaseService';
import {
  createLandlordUnit,
  deleteLandlordUnit,
  fetchLandlordUnits,
  updateLandlordUnit,
} from '../../services/unitService';
import type {
  Building,
  LandlordOutletContext,
  RentalRequest,
  Unit,
  UnitFormValues,
} from '../../types/landlord';
import { joinFacts } from '../../utils/place';
import {
  formatCurrency,
  formatFloorLabel,
  formatShortDate,
  getUnitDisplayStatus,
  getUnitStatusLabel,
  getUnitTypeLabel,
  type UnitDisplayStatus,
} from '../../utils/unitValidation';

/** Landlord units (`/landlord/units`, or one building with `?buildingId=`): list and unit details. */
export function LandlordUnitsPage() {
  const { isRtl, searchQuery } = useOutletContext<LandlordOutletContext>();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const initialBuildingParam = searchParams.get('buildingId') ?? 'all';

  const [buildings, setBuildings] = useState<Building[]>([]);
  const [selectedBuildingId, setSelectedBuildingId] =
    useState<string>(initialBuildingParam);
  const [statusFilter, setStatusFilter] = useState<UnitDisplayStatus | 'all'>('all');
  const [units, setUnits] = useState<Unit[]>([]);
  const [rentalRequests, setRentalRequests] = useState<RentalRequest[]>([]);
  const [selectedUnitId, setSelectedUnitId] = useState<string | null>(null);
  const [loadingBuildings, setLoadingBuildings] = useState(true);
  const [loadingUnits, setLoadingUnits] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const detailsRef = useRef<HTMLDivElement>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [editingUnit, setEditingUnit] = useState<Unit | null>(null);
  const [deletingUnit, setDeletingUnit] = useState<Unit | null>(null);

  // Load owned buildings first, honoring `?buildingId=` if valid, otherwise showing All Buildings.
  useEffect(() => {
    let active = true;
    fetchLandlordBuildings()
      .then((items) => {
        if (!active) return;
        setBuildings(items);
        if (items.length > 0) {
          setLoadingUnits(true);
          setSelectedBuildingId((prev) =>
            prev !== 'all' && items.some((b) => b.id === prev) ? prev : 'all'
          );
        }
        setError(null);
      })
      .catch(() => {
        if (!active) return;
        setError(
          isRtl
            ? 'تعذّر تحميل المباني.'
            : 'Your buildings could not be loaded.'
        );
      })
      .finally(() => {
        if (active) setLoadingBuildings(false);
      });

    return () => {
      active = false;
    };
  }, [isRtl]);

  const buildingQueryParam =
    selectedBuildingId === 'all' ? undefined : selectedBuildingId;

  // Fetch units & pending rental requests whenever the active building scope changes.
  useEffect(() => {
    if (loadingBuildings || buildings.length === 0) return;
    let active = true;
    Promise.all([
      fetchLandlordUnits(buildingQueryParam),
      fetchLandlordRentalRequests(),
    ])
      .then(([items, reqs]) => {
        if (!active) return;
        setUnits(items);
        setRentalRequests(reqs);
        setError(null);
        setSelectedUnitId((prev) =>
          prev && items.some((u) => u.id === prev) ? prev : items[0]?.id ?? null
        );
      })
      .catch(() => {
        if (!active) return;
        setError(
          isRtl
            ? 'تعذّر تحميل الوحدات.'
            : 'Your units could not be loaded.'
        );
      })
      .finally(() => {
        if (active) setLoadingUnits(false);
      });

    return () => {
      active = false;
    };
  }, [buildingQueryParam, buildings.length, isRtl, loadingBuildings]);

  const retryLoadUnits = useCallback(async () => {
    setLoadingUnits(true);
    setError(null);
    try {
      const items = await fetchLandlordUnits(buildingQueryParam);
      setUnits(items);
      setSelectedUnitId((prev) =>
        prev && items.some((u) => u.id === prev) ? prev : items[0]?.id ?? null
      );
    } catch {
      setError(
        isRtl
          ? 'تعذّر تحميل الوحدات.'
          : 'Your units could not be loaded.'
      );
    } finally {
      setLoadingUnits(false);
    }
  }, [buildingQueryParam, isRtl]);

  const unitCounts = useMemo(() => {
    const count = (status: UnitDisplayStatus) =>
      units.filter((u) => getUnitDisplayStatus(u) === status).length;
    return {
      total: units.length,
      occupied: count('occupied'),
      reserved: count('reserved'),
      vacant: count('vacant'),
      maintenance: count('under_maintenance'),
    };
  }, [units]);

  const filteredUnits = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return units.filter((u) => {
      if (statusFilter !== 'all' && getUnitDisplayStatus(u) !== statusFilter) return false;
      if (!query) return true;
      return (
        u.unitNumber.toLowerCase().includes(query) ||
        (u.currentTenantName ?? '').toLowerCase().includes(query) ||
        u.buildingName.toLowerCase().includes(query) ||
        u.unitType.toLowerCase().includes(query)
      );
    });
  }, [searchQuery, statusFilter, units]);

  const selectedUnit = useMemo(
    () =>
      filteredUnits.find((u) => u.id === selectedUnitId) ??
      filteredUnits[0] ??
      null,
    [filteredUnits, selectedUnitId]
  );

  const handleBuildingChange = (nextBuildingId: string) => {
    setLoadingUnits(true);
    setSelectedBuildingId(nextBuildingId);
    if (nextBuildingId === 'all') {
      searchParams.delete('buildingId');
    } else {
      searchParams.set('buildingId', nextBuildingId);
    }
    setSearchParams(searchParams, { replace: true });
  };

  // On narrow screens the details sit below the list, so bring them into view.
  const handleSelectUnit = (unitId: string) => {
    setSelectedUnitId(unitId);
    if (window.matchMedia('(max-width: 1100px)').matches) {
      detailsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const openCreateModal = () => {
    setEditingUnit(null);
    setFormOpen(true);
  };

  const openEditModal = (unit: Unit) => {
    setEditingUnit(unit);
    setFormOpen(true);
  };

  const closeFormModal = () => {
    setFormOpen(false);
    setEditingUnit(null);
  };

  const handleSaveUnit = async (values: UnitFormValues) => {
    if (editingUnit) {
      const updated = await updateLandlordUnit(editingUnit.id, values);
      if (
        selectedBuildingId !== 'all' &&
        updated.buildingId !== selectedBuildingId
      ) {
        handleBuildingChange(updated.buildingId);
        setSelectedUnitId(updated.id);
        return;
      }
      setUnits((prev) =>
        prev.map((item) => (item.id === updated.id ? updated : item))
      );
      setSelectedUnitId(updated.id);
      return;
    }

    const created = await createLandlordUnit(values);
    if (
      selectedBuildingId !== 'all' &&
      created.buildingId !== selectedBuildingId
    ) {
      handleBuildingChange(created.buildingId);
      setSelectedUnitId(created.id);
      return;
    }

    setUnits((prev) => [...prev, created]);
    setSelectedUnitId(created.id);
  };

  const handleConfirmDelete = async (id: string) => {
    await deleteLandlordUnit(id);
    setUnits((prev) => {
      const remaining = prev.filter((item) => item.id !== id);
      if (selectedUnitId === id) {
        setSelectedUnitId(remaining[0]?.id ?? null);
      }
      return remaining;
    });
  };

  const pendingRequestForSelectedUnit = useMemo(() => {
    if (!selectedUnit) return null;
    return (
      rentalRequests.find(
        (r) => r.unitId === selectedUnit.id && r.status === 'pending'
      ) ?? null
    );
  }, [rentalRequests, selectedUnit]);

  const defaultModalBuildingId =
    selectedBuildingId === 'all' ? buildings[0]?.id ?? '' : selectedBuildingId;

  return (
    <>
      <section className="ll-page-header">
        <div>
          <h1 className="ll-page-title">
            {isRtl ? 'الوحدات السكنية' : 'Units'}
          </h1>
          <p className="ll-page-subtitle">
            {isRtl
              ? 'اختر وحدة لترى تفاصيلها أو تعدّلها أو تنشئ لها عقداً.'
              : 'Choose a unit to see its details, edit it or create a lease for it.'}
          </p>
        </div>

        {buildings.length > 0 && (
          <button
            type="button"
            className="ll-btn-primary"
            onClick={openCreateModal}
          >
            <Plus size={18} strokeWidth={2} aria-hidden="true" />
            <span>{isRtl ? 'إضافة وحدة' : 'Add unit'}</span>
          </button>
        )}
      </section>

      {error && (
        <div className="ll-alert-error ll-alert-row" role="alert">
          <span>{error}</span>
          <button
            type="button"
            className="ll-btn-secondary"
            onClick={() => void retryLoadUnits()}
          >
            {isRtl ? 'إعادة المحاولة' : 'Try again'}
          </button>
        </div>
      )}

      {loadingBuildings ? (
        <UnitsWorkspaceSkeleton />
      ) : buildings.length === 0 ? (
        <section className="ll-surface-card ll-empty-state">
          <span className="ll-empty-icon" aria-hidden="true">
            <Building2 size={26} strokeWidth={1.75} />
          </span>
          <h2 className="ll-empty-title">
            {isRtl ? 'أضف مبنى أولاً' : 'Add a building first'}
          </h2>
          <p className="ll-empty-desc">
            {isRtl
              ? 'أضف مبنى أولاً من صفحة المباني لتتمكن من إضافة الوحدات إليه.'
              : 'Units belong to a building. Once you add one, you can add its units here.'}
          </p>
          <button
            type="button"
            className="ll-btn-primary"
            onClick={() => navigate('/landlord/buildings')}
          >
            <span>{isRtl ? 'الانتقال إلى المباني' : 'Go to buildings'}</span>
          </button>
        </section>
      ) : (
        <>
          <div className="ll-toolbar">
            <ViewTabs
              label={isRtl ? 'تصفية حسب الحالة' : 'Filter by status'}
              value={statusFilter}
              onChange={setStatusFilter}
              tabs={[
                { id: 'all', label: isRtl ? 'الكل' : 'All', count: unitCounts.total },
                {
                  id: 'occupied',
                  label: getUnitStatusLabel('occupied', isRtl),
                  count: unitCounts.occupied,
                },
                ...(unitCounts.reserved > 0
                  ? [
                      {
                        id: 'reserved' as const,
                        label: getUnitStatusLabel('reserved', isRtl),
                        count: unitCounts.reserved,
                      },
                    ]
                  : []),
                {
                  id: 'vacant',
                  label: getUnitStatusLabel('vacant', isRtl),
                  count: unitCounts.vacant,
                },
                {
                  id: 'under_maintenance',
                  label: getUnitStatusLabel('under_maintenance', isRtl),
                  count: unitCounts.maintenance,
                },
              ]}
            />
            <label className="ll-building-picker">
              <span className="ll-building-picker-label">
                {isRtl ? 'المبنى' : 'Building'}
              </span>
              <select
                className="ll-select ll-select-compact"
                value={selectedBuildingId}
                onChange={(e) => handleBuildingChange(e.target.value)}
              >
                <option value="all">{isRtl ? 'جميع المباني' : 'All buildings'}</option>
                {buildings.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <section
            className="ll-units-split"
            aria-label={isRtl ? 'الوحدات' : 'Units'}
          >
            <div className="ll-surface-card ll-units-table-card">
              {loadingUnits ? (
                <UnitsTableRowsSkeleton />
              ) : filteredUnits.length === 0 ? (
                <div className="ll-units-empty-table">
                  <p>
                    {isRtl
                      ? 'لا توجد وحدات هنا. اختر مبنى أو حالة أخرى.'
                      : 'No units here. Choose another building or status.'}
                  </p>
                </div>
              ) : (
                <div className="ll-table-wrap">
                  <table className="ll-units-table">
                    <thead>
                      <tr>
                        <th>{isRtl ? 'الوحدة' : 'Unit'}</th>
                        <th>{isRtl ? 'المستأجر' : 'Tenant'}</th>
                        <th className="is-end">
                          {isRtl ? 'الإيجار الشهري' : 'Monthly rent'}
                        </th>
                        <th>{isRtl ? 'الحالة' : 'Status'}</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredUnits.map((unit) => {
                        const isSelected = selectedUnit?.id === unit.id;
                        const facts = joinFacts(
                          [
                            selectedBuildingId === 'all' && unit.buildingName,
                            getUnitTypeLabel(unit.unitType, isRtl),
                            formatFloorLabel(unit.floor, isRtl),
                          ],
                          isRtl
                        );

                        return (
                          <tr
                            key={unit.id}
                            className={isSelected ? 'is-selected' : undefined}
                            onClick={() => handleSelectUnit(unit.id)}
                          >
                            <td>
                              <div className="ll-cell-stack">
                                <button
                                  type="button"
                                  className="ll-cell-primary ll-link-cell"
                                  aria-pressed={isSelected}
                                >
                                  {isRtl
                                    ? `وحدة ${unit.unitNumber}`
                                    : `Unit ${unit.unitNumber}`}
                                </button>
                                <span className="ll-cell-secondary">
                                  {facts}
                                </span>
                              </div>
                            </td>
                            <td data-label={isRtl ? 'المستأجر' : 'Tenant'}>
                              <div className="ll-cell-stack">
                                <span className="ll-cell-primary">
                                  <bdi>
                                    {unit.currentTenantName ??
                                      (isRtl ? 'لا يوجد مستأجر' : 'No tenant')}
                                  </bdi>
                                </span>
                                {unit.leaseEndsAt && (
                                  <span className="ll-cell-secondary">
                                    {isRtl
                                      ? `ينتهي العقد ${formatShortDate(unit.leaseEndsAt, true)}`
                                      : `Lease ends ${formatShortDate(unit.leaseEndsAt, false)}`}
                                  </span>
                                )}
                              </div>
                            </td>
                            <td
                              className="is-end is-num"
                              data-label={isRtl ? 'الإيجار الشهري' : 'Monthly rent'}
                            >
                              {formatCurrency(unit.monthlyRent)}
                            </td>
                            <td data-label={isRtl ? 'الحالة' : 'Status'}>
                              <span
                                className={`ll-status-pill is-${getUnitDisplayStatus(unit)}`}
                              >
                                {getUnitStatusLabel(getUnitDisplayStatus(unit), isRtl)}
                              </span>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            <div ref={detailsRef} className="ll-unit-details">
              <UnitDetailsPanel
                unit={selectedUnit}
                pendingRequest={pendingRequestForSelectedUnit}
                isRtl={isRtl}
                onEdit={openEditModal}
                onDelete={setDeletingUnit}
              />
            </div>
          </section>
        </>
      )}

      <AddUnitModal
        key={
          editingUnit?.id ??
          (formOpen ? `open-${defaultModalBuildingId}` : 'closed')
        }
        isOpen={formOpen}
        isRtl={isRtl}
        buildings={buildings}
        defaultBuildingId={defaultModalBuildingId}
        initialUnit={editingUnit}
        onClose={closeFormModal}
        onSave={handleSaveUnit}
      />

      <DeleteUnitModal
        key={deletingUnit?.id ?? 'no-unit-delete'}
        unit={deletingUnit}
        isRtl={isRtl}
        onClose={() => setDeletingUnit(null)}
        onConfirm={handleConfirmDelete}
      />
    </>
  );
}
