import { Building2, Plus } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { useOutletContext } from 'react-router-dom';
import { AddBuildingModal } from '../../components/ui/AddBuildingModal';
import { BuildingCard } from '../../components/ui/BuildingCard';
import {
  createLandlordBuilding,
  fetchLandlordBuildings,
} from '../../services/buildingService';
import type {
  Building,
  BuildingFormValues,
  LandlordOutletContext,
} from '../../types/landlord';

export function LandlordBuildingsPage() {
  const { isRtl } = useOutletContext<LandlordOutletContext>();
  const [buildings, setBuildings] = useState<Building[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);

  const refreshBuildings = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const items = await fetchLandlordBuildings();
      setBuildings(items);
    } catch {
      setLoadError(
        isRtl
          ? 'تعذر تحميل المباني من قاعدة البيانات.'
          : 'Unable to load buildings from the database.'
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
            ? 'تعذر تحميل المباني من قاعدة البيانات.'
            : 'Unable to load buildings from the database.'
        );
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [isRtl]);

  const handleSaveBuilding = async (values: BuildingFormValues) => {
    const created = await createLandlordBuilding(values);
    setBuildings((prev) => [created, ...prev]);
  };

  return (
    <>
      <section className="ll-page-header">
        <div>
          <h1 className="ll-page-title">{isRtl ? 'المباني' : 'Buildings'}</h1>
          <p className="ll-page-subtitle">
            {isRtl
              ? `إدارة المباني المملوكة (${buildings.length})`
              : `Manage the buildings you own (${buildings.length})`}
          </p>
        </div>

        <div className="ll-header-actions">
          <button
            type="button"
            className="ll-btn-primary"
            onClick={() => setModalOpen(true)}
          >
            <Plus size={18} strokeWidth={2} aria-hidden="true" />
            <span>{isRtl ? 'إضافة مبنى' : 'Add Building'}</span>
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
            {isRtl ? 'إعادة المحاولة' : 'Retry'}
          </button>
        </div>
      )}

      {loading ? (
        <section className="ll-surface-card ll-empty-state">
          <p className="ll-empty-desc">
            {isRtl ? 'جاري تحميل المباني...' : 'Loading buildings...'}
          </p>
        </section>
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
              ? 'ابدأ بإضافة أول مبنى تملكه مع تفاصيل الموقع وعدد الطوابق والوحدات.'
              : 'Start by adding the first building you own with its address, floor count, and total units.'}
          </p>
          <button
            type="button"
            className="ll-btn-primary"
            onClick={() => setModalOpen(true)}
          >
            <Plus size={18} strokeWidth={2} aria-hidden="true" />
            <span>{isRtl ? 'إضافة مبنى' : 'Add Building'}</span>
          </button>
        </section>
      ) : (
        <section className="ll-buildings-grid" aria-label="Owned buildings">
          {buildings.map((building) => (
            <BuildingCard
              key={building.id}
              building={building}
              isRtl={isRtl}
            />
          ))}
        </section>
      )}

      <AddBuildingModal
        isOpen={modalOpen}
        isRtl={isRtl}
        onClose={() => setModalOpen(false)}
        onSave={handleSaveBuilding}
      />
    </>
  );
}
