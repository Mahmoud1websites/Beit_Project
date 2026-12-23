import { Building2, Plus } from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate, useOutletContext, useSearchParams } from 'react-router-dom';
import { UNIT_STATUS_OPTIONS } from '../../assets/landlordLayoutData';
import { AddUnitModal } from '../../components/ui/AddUnitModal';
import { DeleteUnitModal } from '../../components/ui/DeleteUnitModal';
import {
  UnitsTableRowsSkeleton,
  UnitsWorkspaceSkeleton,
} from '../../components/ui/LandlordSkeleton';
import { UnitDetailsPanel } from '../../components/ui/UnitDetailsPanel';
import { fetchLandlordBuildings } from '../../services/buildingService';
import {
  approveLandlordRentalRequest,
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
  UnitStatus,
} from '../../types/landlord';
import {
  formatCurrency,
  formatFloorLabel,
  formatShortDate,
  getUnitStatusLabel,
  getUnitTypeLabel,
} from '../../utils/unitValidation';

/**
 * Landlord Units workspace (`/landlord/units`):
 * defaults to showing all owned units (or a specific building via `?buildingId=...`),
 * provides clickable status KPI filters, clear multi-line unit rows, and the unit details inspector.
 */
export function LandlordUnitsPage() {
  const { isRtl, searchQuery } = useOutletContext<LandlordOutletContext>();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const initialBuildingParam = searchParams.get('buildingId') ?? 'all';

  const [buildings, setBuildings] = useState<Building[]>([]);
  const [selectedBuildingId, setSelectedBuildingId] =
    useState<string>(initialBuildingParam);
  const [statusFilter, setStatusFilter] = useState<UnitStatus | 'all'>('all');
  const [units, setUnits] = useState<Unit[]>([]);
  const [rentalRequests, setRentalRequests] = useState<RentalRequest[]>([]);
  const [selectedUnitId, setSelectedUnitId] = useState<string | null>(null);
  const [loadingBuildings, setLoadingBuildings] = useState(true);
  const [loadingUnits, setLoadingUnits] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [editingUnit, setEditingUnit] = useState<Unit | null>(null);
  const [deletingUnit, setDeletingUnit] = useState<Unit | null>(null);

  const selectedBuilding = useMemo(
    () =>
      selectedBuildingId === 'all'
        ? null
        : buildings.find((b) => b.id === selectedBuildingId) ?? null,
    [buildings, selectedBuildingId]
  );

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
            ? 'تعذر تحميل المباني من قاعدة البيانات.'
            : 'Unable to load buildings from the database.'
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
            ? 'تعذر تحميل الوحدات من قاعدة البيانات.'
            : 'Unable to load units from the database.'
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
          ? 'تعذر تحميل الوحدات من قاعدة البيانات.'
          : 'Unable to load units from the database.'
      );
    } finally {
      setLoadingUnits(false);
    }
  }, [buildingQueryParam, isRtl]);

  const unitCounts = useMemo(() => {
    const occupied = units.filter((u) => u.status === 'occupied').length;
    const vacant = units.filter((u) => u.status === 'vacant').length;
    const maintenance = units.filter(
      (u) => u.status === 'under_maintenance'
    ).length;
    return {
      total: units.length,
      occupied,
      vacant,
      maintenance,
    };
  }, [units]);

  const filteredUnits = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return units.filter((u) => {
      if (statusFilter !== 'all' && u.status !== statusFilter) return false;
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

  const handleApproveUnitRequest = async (req: RentalRequest) => {
    await approveLandlordRentalRequest(req.id);
    await retryLoadUnits();
    const updatedReqs = await fetchLandlordRentalRequests();
    setRentalRequests(updatedReqs);
  };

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
            {selectedBuilding
              ? isRtl
                ? `عرض وحدات مبنى ${selectedBuilding.name}`
                : `Viewing units inside ${selectedBuilding.name}`
              : isRtl
                ? `عرض جميع الوحدات عبر ${buildings.length} مبانٍ`
                : `Viewing all units across ${buildings.length} buildings`}
          </p>
        </div>

        {buildings.length > 0 && (
          <div className="ll-header-actions">
            <label className="ll-building-picker">
              <span className="ll-building-picker-label">
                {isRtl ? 'المبنى:' : 'Building:'}
              </span>
              <select
                className="ll-select ll-select-compact"
                value={selectedBuildingId}
                onChange={(e) => handleBuildingChange(e.target.value)}
              >
                <option value="all">
                  {isRtl ? 'جميع المباني' : 'All Buildings'}
                </option>
                {buildings.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name} ({b.unitCount})
                  </option>
                ))}
              </select>
            </label>
          </div>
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
            {isRtl ? 'إعادة المحاولة' : 'Retry'}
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
            {isRtl ? 'لا توجد مبانٍ مملوكة بعد' : 'No buildings found'}
          </h2>
          <p className="ll-empty-desc">
            {isRtl
              ? 'أضف مبنى أولاً من صفحة المباني لتتمكن من إضافة الوحدات إليه.'
              : 'Add a building first so you can create and manage units inside it.'}
          </p>
          <button
            type="button"
            className="ll-btn-primary"
            onClick={() => navigate('/landlord/buildings')}
          >
            <span>{isRtl ? 'الانتقال إلى المباني' : 'Go to Buildings'}</span>
          </button>
        </section>
      ) : (
        <>
          <section
            className="ll-summary-strip ll-summary-4"
            aria-label={isRtl ? 'ملخص الوحدات' : 'Units summary'}
          >
            <button
              type="button"
              className={`ll-surface-card ll-summary-btn${
                statusFilter === 'all' ? ' is-active' : ''
              }`}
              onClick={() => setStatusFilter('all')}
            >
              <span className="ll-summary-label">
                {isRtl ? 'إجمالي الوحدات' : 'Total Units'}
              </span>
              <strong className="ll-summary-value">{unitCounts.total}</strong>
            </button>

            <button
              type="button"
              className={`ll-surface-card ll-summary-btn${
                statusFilter === 'occupied' ? ' is-active' : ''
              }`}
              onClick={() => setStatusFilter('occupied')}
            >
              <span className="ll-summary-label">
                {getUnitStatusLabel('occupied', isRtl)}
              </span>
              <strong className="ll-summary-value is-deep">
                {unitCounts.occupied}
              </strong>
            </button>

            <button
              type="button"
              className={`ll-surface-card ll-summary-btn${
                statusFilter === 'vacant' ? ' is-active' : ''
              }`}
              onClick={() => setStatusFilter('vacant')}
            >
              <span className="ll-summary-label">
                {getUnitStatusLabel('vacant', isRtl)}
              </span>
              <strong className="ll-summary-value">{unitCounts.vacant}</strong>
            </button>

            <button
              type="button"
              className={`ll-surface-card ll-summary-btn${
                statusFilter === 'under_maintenance' ? ' is-active' : ''
              }`}
              onClick={() => setStatusFilter('under_maintenance')}
            >
              <span className="ll-summary-label">
                {getUnitStatusLabel('under_maintenance', isRtl)}
              </span>
              <strong className="ll-summary-value is-accent">
                {unitCounts.maintenance}
              </strong>
            </button>
          </section>

          <section
            className="ll-units-split"
            aria-label="Building units workspace"
          >
            <div className="ll-surface-card ll-units-table-card">
              <div className="ll-units-toolbar">
                <h2 className="ll-units-heading">
                  {selectedBuilding
                    ? isRtl
                      ? `الوحدات — ${selectedBuilding.name}`
                      : `Units — ${selectedBuilding.name}`
                    : isRtl
                      ? 'جميع الوحدات'
                      : 'All Units'}
                </h2>

                <div className="ll-units-controls">
                  <select
                    className="ll-select ll-select-compact"
                    aria-label={isRtl ? 'تصفية حسب الحالة' : 'Filter by status'}
                    value={statusFilter}
                    onChange={(e) =>
                      setStatusFilter(e.target.value as UnitStatus | 'all')
                    }
                  >
                    <option value="all">
                      {isRtl ? 'كل الحالات' : 'All Statuses'}
                    </option>
                    {UNIT_STATUS_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {isRtl ? opt.labelAr : opt.label}
                      </option>
                    ))}
                  </select>

                  <button
                    type="button"
                    className="ll-btn-primary"
                    onClick={openCreateModal}
                  >
                    <Plus size={16} strokeWidth={2} aria-hidden="true" />
                    <span>{isRtl ? 'إضافة وحدة' : 'Add Unit'}</span>
                  </button>
                </div>
              </div>

              {loadingUnits ? (
                <UnitsTableRowsSkeleton />
              ) : filteredUnits.length === 0 ? (
                <div className="ll-units-empty-table">
                  <p>
                    {isRtl
                      ? 'لا توجد وحدات مطابقة لهذا المبنى أو الفلتر.'
                      : 'No units found for this building or filter.'}
                  </p>
                </div>
              ) : (
                <div className="ll-table-wrap">
                  <table className="ll-units-table">
                    <thead>
                      <tr>
                        <th>{isRtl ? 'الوحدة والمواصفات' : 'Unit & Specs'}</th>
                        <th>{isRtl ? 'المستأجر' : 'Tenant'}</th>
                        <th className="is-end">
                          {isRtl ? 'الإيجار الشهري' : 'Monthly Rent'}
                        </th>
                        <th>{isRtl ? 'الحالة' : 'Status'}</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredUnits.map((unit) => {
                        const isSelected = selectedUnit?.id === unit.id;
                        const subSpecs = [
                          selectedBuildingId === 'all' ? unit.buildingName : null,
                          getUnitTypeLabel(unit.unitType, isRtl),
                          formatFloorLabel(unit.floor, isRtl),
                          unit.sizeM2 !== null ? `${unit.sizeM2} m²` : null,
                        ]
                          .filter(Boolean)
                          .join(' · ');

                        return (
                          <tr
                            key={unit.id}
                            className={isSelected ? 'is-selected' : undefined}
                            onClick={() => setSelectedUnitId(unit.id)}
                          >
                            <td>
                              <div className="ll-cell-stack">
                                <span className="ll-cell-primary">
                                  {isRtl
                                    ? `وحدة ${unit.unitNumber}`
                                    : `Unit ${unit.unitNumber}`}
                                </span>
                                <span className="ll-cell-secondary">
                                  {subSpecs}
                                </span>
                              </div>
                            </td>
                            <td>
                              <div className="ll-cell-stack">
                                <span className="ll-cell-primary">
                                  {unit.currentTenantName ??
                                    (isRtl ? 'بدون مستأجر' : 'Unassigned')}
                                </span>
                                <span className="ll-cell-secondary">
                                  {unit.leaseEndsAt
                                    ? isRtl
                                      ? `ينتهي ${formatShortDate(unit.leaseEndsAt, true)}`
                                      : `Lease ends ${formatShortDate(unit.leaseEndsAt, false)}`
                                    : isRtl
                                      ? 'جاهزة للتأجير'
                                      : 'Ready for lease'}
                                </span>
                              </div>
                            </td>
                            <td className="is-end is-num">
                              <div className="ll-cell-stack">
                                <span className="ll-cell-primary">
                                  {formatCurrency(unit.monthlyRent)}
                                </span>
                                <span className="ll-cell-secondary">
                                  {isRtl ? 'شهرياً' : 'per month'}
                                </span>
                              </div>
                            </td>
                            <td>
                              <span
                                className={`ll-status-pill is-${unit.status}`}
                              >
                                {getUnitStatusLabel(unit.status, isRtl)}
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

            <UnitDetailsPanel
              unit={selectedUnit}
              pendingRequest={pendingRequestForSelectedUnit}
              isRtl={isRtl}
              onEdit={openEditModal}
              onDelete={setDeletingUnit}
              onApproveRequest={handleApproveUnitRequest}
            />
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
