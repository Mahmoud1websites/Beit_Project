import { Building2, Plus } from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate, useOutletContext } from 'react-router-dom';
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
  createLandlordUnit,
  deleteLandlordUnit,
  fetchLandlordUnits,
  updateLandlordUnit,
} from '../../services/unitService';
import type {
  Building,
  LandlordOutletContext,
  Unit,
  UnitFormValues,
  UnitStatus,
} from '../../types/landlord';
import { formatCurrency, getUnitStatusLabel } from '../../utils/unitValidation';

/**
 * Landlord Units workspace (`/landlord/units`):
 * lets the landlord switch between owned buildings, filter units by status,
 * inspect unit details/lease history, and add, edit, or delete units in Supabase.
 */
export function LandlordUnitsPage() {
  const { isRtl, searchQuery } = useOutletContext<LandlordOutletContext>();
  const navigate = useNavigate();

  const [buildings, setBuildings] = useState<Building[]>([]);
  const [selectedBuildingId, setSelectedBuildingId] = useState<string>('');
  const [statusFilter, setStatusFilter] = useState<UnitStatus | 'all'>('all');
  const [units, setUnits] = useState<Unit[]>([]);
  const [selectedUnitId, setSelectedUnitId] = useState<string | null>(null);
  const [loadingBuildings, setLoadingBuildings] = useState(true);
  const [loadingUnits, setLoadingUnits] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [editingUnit, setEditingUnit] = useState<Unit | null>(null);
  const [deletingUnit, setDeletingUnit] = useState<Unit | null>(null);

  const selectedBuilding = useMemo(
    () => buildings.find((b) => b.id === selectedBuildingId) ?? null,
    [buildings, selectedBuildingId]
  );

  const filteredUnits = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    if (!query) return units;
    return units.filter(
      (u) =>
        u.unitNumber.toLowerCase().includes(query) ||
        (u.currentTenantName ?? '').toLowerCase().includes(query) ||
        u.buildingName.toLowerCase().includes(query)
    );
  }, [searchQuery, units]);

  const selectedUnit = useMemo(
    () =>
      filteredUnits.find((u) => u.id === selectedUnitId) ??
      filteredUnits[0] ??
      null,
    [filteredUnits, selectedUnitId]
  );

  // Load owned buildings once so the landlord can select which building's units to manage.
  useEffect(() => {
    let active = true;
    fetchLandlordBuildings()
      .then((items) => {
        if (!active) return;
        setBuildings(items);
        if (items.length > 0) {
          setLoadingUnits(true);
          setSelectedBuildingId((prev) => prev || items[0].id);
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

  // Manual retry handler triggered from the error banner.
  const retryLoadUnits = useCallback(async () => {
    if (!selectedBuildingId) return;
    setLoadingUnits(true);
    setError(null);
    try {
      const items = await fetchLandlordUnits(selectedBuildingId, statusFilter);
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
  }, [selectedBuildingId, statusFilter, isRtl]);

  // Fetch units whenever the active building or status filter changes.
  useEffect(() => {
    if (!selectedBuildingId) return;
    let active = true;
    fetchLandlordUnits(selectedBuildingId, statusFilter)
      .then((items) => {
        if (!active) return;
        setUnits(items);
        setError(null);
        // Keep the current unit selected if it is still in the filtered result.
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
  }, [selectedBuildingId, statusFilter, isRtl]);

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
      // If moved to another building, switch to that building so the updated unit stays visible.
      if (updated.buildingId !== selectedBuildingId) {
        setSelectedBuildingId(updated.buildingId);
        setSelectedUnitId(updated.id);
        return;
      }
      if (statusFilter === 'all' || statusFilter === updated.status) {
        setUnits((prev) =>
          prev.map((item) => (item.id === updated.id ? updated : item))
        );
      } else {
        setUnits((prev) => prev.filter((item) => item.id !== updated.id));
      }
      setSelectedUnitId(updated.id);
      return;
    }

    const created = await createLandlordUnit(values);
    if (created.buildingId !== selectedBuildingId) {
      setSelectedBuildingId(created.buildingId);
      setSelectedUnitId(created.id);
      return;
    }

    if (statusFilter === 'all' || statusFilter === created.status) {
      setUnits((prev) => [...prev, created]);
      setSelectedUnitId(created.id);
    } else {
      // Reset filter to 'all' if the newly added unit has a different status than the active filter.
      setStatusFilter('all');
      setSelectedUnitId(created.id);
    }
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

  return (
    <>
      <section className="ll-page-header">
        <div>
          <h1 className="ll-page-title">
            {isRtl ? 'الوحدات السكنية' : 'Units'}
          </h1>
          <p className="ll-page-subtitle">
            {isRtl
              ? 'إدارة الوحدات داخل المباني التي تملكها'
              : 'Manage units inside the buildings you own'}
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
                onChange={(e) => {
                  setLoadingUnits(true);
                  setSelectedBuildingId(e.target.value);
                }}
              >
                {buildings.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name}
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
          {selectedBuildingId && (
            <button
              type="button"
              className="ll-btn-secondary"
              onClick={() => void retryLoadUnits()}
            >
              {isRtl ? 'إعادة المحاولة' : 'Retry'}
            </button>
          )}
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
        <section className="ll-units-split" aria-label="Building units workspace">
          <div className="ll-surface-card ll-units-table-card">
            <div className="ll-units-toolbar">
              <h2 className="ll-units-heading">
                {isRtl
                  ? `الوحدات — ${selectedBuilding?.name ?? ''}`
                  : `Units — ${selectedBuilding?.name ?? ''}`}
              </h2>

              <div className="ll-units-controls">
                <select
                  className="ll-select ll-select-compact"
                  aria-label={isRtl ? 'تصفية حسب الحالة' : 'Filter by status'}
                  value={statusFilter}
                  onChange={(e) => {
                    setLoadingUnits(true);
                    setStatusFilter(e.target.value as UnitStatus | 'all');
                  }}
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
                    ? 'لا توجد وحدات مطابقة في هذا المبنى.'
                    : 'No units found for this building.'}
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
                        {isRtl ? 'الإيجار الشهري' : 'Monthly Rent'}
                      </th>
                      <th>{isRtl ? 'الحالة' : 'Status'}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredUnits.map((unit) => {
                      const isSelected = selectedUnit?.id === unit.id;
                      return (
                        <tr
                          key={unit.id}
                          className={isSelected ? 'is-selected' : undefined}
                          onClick={() => setSelectedUnitId(unit.id)}
                        >
                          <td className="ll-unit-name-cell">
                            {isRtl
                              ? `وحدة ${unit.unitNumber}`
                              : `Unit ${unit.unitNumber}`}
                          </td>
                          <td>{unit.currentTenantName ?? '—'}</td>
                          <td className="is-end is-num">
                            {formatCurrency(unit.monthlyRent)}
                          </td>
                          <td>
                            <span className={`ll-status-pill is-${unit.status}`}>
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
            isRtl={isRtl}
            onEdit={openEditModal}
            onDelete={setDeletingUnit}
          />
        </section>
      )}

      <AddUnitModal
        key={editingUnit?.id ?? (formOpen ? `open-${selectedBuildingId}` : 'closed')}
        isOpen={formOpen}
        isRtl={isRtl}
        buildings={buildings}
        defaultBuildingId={selectedBuildingId}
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
