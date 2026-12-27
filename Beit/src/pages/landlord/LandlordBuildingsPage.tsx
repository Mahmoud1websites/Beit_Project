import { Building2, Plus } from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate, useOutletContext } from 'react-router-dom';
import { AddBuildingModal } from '../../components/ui/AddBuildingModal';
import { BuildingCard } from '../../components/ui/BuildingCard';
import { DeleteBuildingModal } from '../../components/ui/DeleteBuildingModal';
import { BuildingsGridSkeleton } from '../../components/ui/LandlordSkeleton';
import {
  createLandlordBuilding,
  deleteLandlordBuilding,
  fetchLandlordBuildings,
  updateLandlordBuilding,
} from '../../services/buildingService';
import type {
  Building,
  BuildingFormValues,
  LandlordOutletContext,
} from '../../types/landlord';

export function LandlordBuildingsPage() {
  const { isRtl, searchQuery } = useOutletContext<LandlordOutletContext>();
  const navigate = useNavigate();
  const [buildings, setBuildings] = useState<Building[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [editingBuilding, setEditingBuilding] = useState<Building | null>(null);
  const [deletingBuilding, setDeletingBuilding] = useState<Building | null>(null);

  const refreshBuildings = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const items = await fetchLandlordBuildings();
      setBuildings(items);
    } catch {
      setLoadError(
        isRtl
          ? 'تعذّر تحميل المباني.'
          : 'Your buildings could not be loaded.'
      );
    } finally {
      setLoading(false);
    }
  }, [isRtl]);

  useEffect(() => {
    let active = true;
    fetchLandlordBuildings()
      .then((items) => {
        if (!active) return;
        setBuildings(items);
        setLoadError(null);
      })
      .catch(() => {
        if (!active) return;
        setLoadError(
          isRtl
            ? 'تعذّر تحميل المباني.'
            : 'Your buildings could not be loaded.'
        );
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [isRtl]);

  const openCreateModal = () => {
    setEditingBuilding(null);
    setFormOpen(true);
  };

  const openEditModal = (building: Building) => {
    setEditingBuilding(building);
    setFormOpen(true);
  };

  const closeFormModal = () => {
    setFormOpen(false);
    setEditingBuilding(null);
  };

  const handleSaveBuilding = async (values: BuildingFormValues) => {
    if (editingBuilding) {
      const updated = await updateLandlordBuilding(editingBuilding.id, values);
      setBuildings((prev) =>
        prev.map((item) => (item.id === updated.id ? updated : item))
      );
      return;
    }

    const created = await createLandlordBuilding(values);
    setBuildings((prev) => [created, ...prev]);
  };

  const filteredBuildings = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    if (!query) return buildings;
    return buildings.filter(
      (b) =>
        b.name.toLowerCase().includes(query) ||
        b.address.toLowerCase().includes(query) ||
        b.city.toLowerCase().includes(query)
    );
  }, [buildings, searchQuery]);

  const totalUnits = buildings.reduce((sum, b) => sum + b.unitCount, 0);

  const handleConfirmDelete = async (id: string) => {
    await deleteLandlordBuilding(id);
    setBuildings((prev) => prev.filter((item) => item.id !== id));
  };

  return (
    <>
      <section className="ll-page-header">
        <div>
          <h1 className="ll-page-title">{isRtl ? 'المباني' : 'Buildings'}</h1>
          <p className="ll-page-subtitle">
            {isRtl
              ? `المباني: ${buildings.length}، الوحدات: ${totalUnits}. افتح مبنى لترى وحداته.`
              : `${buildings.length} ${buildings.length === 1 ? 'building' : 'buildings'} with ${totalUnits} ${totalUnits === 1 ? 'unit' : 'units'}. Open a building to see its units.`}
          </p>
        </div>

        <div className="ll-header-actions">
          <button
            type="button"
            className="ll-btn-primary"
            onClick={openCreateModal}
          >
            <Plus size={18} strokeWidth={2} aria-hidden="true" />
            <span>{isRtl ? 'إضافة مبنى' : 'Add building'}</span>
          </button>
        </div>
      </section>

      {loadError && (
        <div className="ll-alert-error ll-alert-row" role="alert">
          <span>{loadError}</span>
          <button
            type="button"
            className="ll-btn-secondary"
            onClick={() => void refreshBuildings()}
          >
            {isRtl ? 'إعادة المحاولة' : 'Try again'}
          </button>
        </div>
      )}

      {loading ? (
        <BuildingsGridSkeleton />
      ) : buildings.length === 0 ? (
        <section className="ll-surface-card ll-empty-state">
          <span className="ll-empty-icon" aria-hidden="true">
            <Building2 size={26} strokeWidth={1.75} />
          </span>
          <h2 className="ll-empty-title">
            {isRtl ? 'لا توجد مبانٍ مضافة بعد' : 'No buildings added yet'}
          </h2>
          <p className="ll-empty-desc">
            {isRtl
              ? 'ابدأ بإضافة أول مبنى تملكه مع تفاصيل الموقع وعدد الطوابق.'
              : 'Start by adding the first building you own with its address, city, and floor count.'}
          </p>
          <button
            type="button"
            className="ll-btn-primary"
            onClick={openCreateModal}
          >
            <Plus size={18} strokeWidth={2} aria-hidden="true" />
            <span>{isRtl ? 'إضافة مبنى' : 'Add building'}</span>
          </button>
        </section>
      ) : filteredBuildings.length === 0 ? (
        <section className="ll-surface-card ll-empty-state">
          <h2 className="ll-empty-title">
            {isRtl ? 'لا توجد نتائج مطابقة' : 'No matching buildings'}
          </h2>
          <p className="ll-empty-desc">
            {isRtl
              ? 'جرّب تغيير عبارة البحث في الشريط العلوي.'
              : 'Try adjusting your search query in the top bar.'}
          </p>
        </section>
      ) : (
          <section
            className="ll-buildings-grid"
            aria-label={isRtl ? 'مبانيك' : 'Your buildings'}
          >
            {filteredBuildings.map((building) => (
              <BuildingCard
                key={building.id}
                building={building}
                isRtl={isRtl}
                onManageUnits={(target) =>
                  navigate(`/landlord/units?buildingId=${target.id}`)
                }
                onEdit={openEditModal}
                onDelete={setDeletingBuilding}
              />
            ))}
          </section>
      )}

      <AddBuildingModal
        key={editingBuilding?.id ?? (formOpen ? 'create' : 'closed')}
        isOpen={formOpen}
        isRtl={isRtl}
        initialBuilding={editingBuilding}
        onClose={closeFormModal}
        onSave={handleSaveBuilding}
      />

      <DeleteBuildingModal
        key={deletingBuilding?.id ?? 'no-delete'}
        building={deletingBuilding}
        isRtl={isRtl}
        onClose={() => setDeletingBuilding(null)}
        onConfirm={handleConfirmDelete}
      />
    </>
  );
}
