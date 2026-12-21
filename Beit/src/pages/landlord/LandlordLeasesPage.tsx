import { Plus } from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { useOutletContext } from 'react-router-dom';
import { INITIAL_LEASE_FORM } from '../../assets/landlordLayoutData';
import { LeasesWorkspaceSkeleton } from '../../components/ui/LandlordSkeleton';
import {
  LeaseCreationWizard,
  type LeaseWizardPreset,
} from '../../components/ui/LeaseCreationWizard';
import { LeaseDetailsModal } from '../../components/ui/LeaseDetailsModal';
import { LeaseListCard } from '../../components/ui/LeaseListCard';
import { TerminateLeaseModal } from '../../components/ui/TerminateLeaseModal';
import {
  createLandlordLease,
  fetchLandlordLeases,
  fetchLeaseTenants,
  terminateLandlordLease,
} from '../../services/leaseService';
import { fetchLandlordUnits } from '../../services/unitService';
import type {
  LandlordOutletContext,
  Lease,
  LeaseFormValues,
  TenantOption,
  Unit,
} from '../../types/landlord';
import {
  addOneDayIso,
  computeOneYearEndDate,
} from '../../utils/leaseValidation';

/**
 * Landlord Leases workspace (`/landlord/leases`):
 * displays Active & Expired leases alongside the 3-step Create New Lease wizard
 * with overlap conflict detection, lease rules, and contract PDF upload.
 */
export function LandlordLeasesPage() {
  const { isRtl, searchQuery } = useOutletContext<LandlordOutletContext>();

  const [leases, setLeases] = useState<Lease[]>([]);
  const [units, setUnits] = useState<Unit[]>([]);
  const [tenants, setTenants] = useState<TenantOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [wizardPreset, setWizardPreset] = useState<LeaseWizardPreset | null>(
    null
  );
  const [viewingLease, setViewingLease] = useState<Lease | null>(null);
  const [terminatingLease, setTerminatingLease] = useState<Lease | null>(null);

  const loadAll = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const [leaseItems, unitItems, tenantItems] = await Promise.all([
        fetchLandlordLeases(),
        fetchLandlordUnits(),
        fetchLeaseTenants(),
      ]);
      setLeases(leaseItems);
      setUnits(unitItems);
      setTenants(tenantItems);
    } catch {
      setLoadError(
        isRtl
          ? 'تعذر تحميل بيانات العقود من قاعدة البيانات.'
          : 'Unable to load leases data from the database.'
      );
    } finally {
      setLoading(false);
    }
  }, [isRtl]);

  // Initial parallel load of leases, selectable units, and active tenant accounts.
  useEffect(() => {
    let active = true;
    Promise.all([
      fetchLandlordLeases(),
      fetchLandlordUnits(),
      fetchLeaseTenants(),
    ])
      .then(([leaseItems, unitItems, tenantItems]) => {
        if (!active) return;
        setLeases(leaseItems);
        setUnits(unitItems);
        setTenants(tenantItems);
        setLoadError(null);
      })
      .catch(() => {
        if (!active) return;
        setLoadError(
          isRtl
            ? 'تعذر تحميل بيانات العقود من قاعدة البيانات.'
            : 'Unable to load leases data from the database.'
        );
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [isRtl]);

  const scrollToWizard = () => {
    document
      .getElementById('lease-wizard-section')
      ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const handleNewLeaseClick = () => {
    const firstUnit = units[0];
    const today = new Date().toISOString().slice(0, 10);
    setWizardPreset({
      key: `new-${Date.now()}`,
      initialStep: 1,
      values: {
        ...INITIAL_LEASE_FORM,
        unitId: firstUnit?.id ?? '',
        tenantId: tenants[0]?.id ?? '',
        startDate: today,
        endDate: computeOneYearEndDate(today),
        monthlyRent: firstUnit ? String(firstUnit.monthlyRent) : '',
        deposit: firstUnit ? String(firstUnit.monthlyRent * 2) : '0',
      },
    });
    scrollToWizard();
  };

  // Pre-fills the wizard starting on Step 2 with the day after the expiring lease ends.
  const handleRenewLease = (lease: Lease) => {
    const nextStart = addOneDayIso(lease.endDate);
    setWizardPreset({
      key: `renew-${lease.id}-${Date.now()}`,
      initialStep: 2,
      values: {
        unitId: lease.unitId,
        tenantId: lease.tenantId,
        startDate: nextStart,
        endDate: computeOneYearEndDate(nextStart),
        monthlyRent: String(lease.monthlyRent),
        deposit: String(lease.deposit),
        paymentDueDay: String(lease.paymentDueDay),
        rules: lease.rules || INITIAL_LEASE_FORM.rules,
        documentFile: null,
      },
    });
    scrollToWizard();
  };

  // Sends the new lease + rules + optional PDF to Supabase and prepends it to the list.
  const handleCreateLease = async (values: LeaseFormValues) => {
    const created = await createLandlordLease(values);
    setLeases((prev) => [created, ...prev]);
    setWizardPreset(null);
  };

  const filteredLeases = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    if (!query) return leases;
    return leases.filter(
      (lease) =>
        lease.tenantName.toLowerCase().includes(query) ||
        lease.buildingName.toLowerCase().includes(query) ||
        lease.unitNumber.toLowerCase().includes(query)
    );
  }, [leases, searchQuery]);

  const handleTerminateConfirm = async (id: string) => {
    const updated = await terminateLandlordLease(id);
    setLeases((prev) =>
      prev.map((item) => (item.id === updated.id ? updated : item))
    );
  };

  return (
    <>
      <section className="ll-page-header">
        <div>
          <h1 className="ll-page-title">
            {isRtl
              ? 'عقود الإيجار ومعالج الإنشاء'
              : 'Leases & Creation Wizard'}
          </h1>
          <p className="ll-page-subtitle">
            {isRtl
              ? 'أنشئ عقوداً متكاملة مع القواعد ليراجعها المستأجر ويوقّع عليها للقبول'
              : 'Create lease agreements with full rules for tenants to review and sign'}
          </p>
        </div>

        <div className="ll-header-actions">
          <button
            type="button"
            className="ll-btn-primary"
            onClick={handleNewLeaseClick}
          >
            <Plus size={18} strokeWidth={2} aria-hidden="true" />
            <span>{isRtl ? 'عقد جديد' : 'New Lease'}</span>
          </button>
        </div>
      </section>

      {loadError && (
        <div className="ll-alert-error ll-alert-row" role="alert">
          <span>{loadError}</span>
          <button
            type="button"
            className="ll-btn-secondary"
            onClick={() => void loadAll()}
          >
            {isRtl ? 'إعادة المحاولة' : 'Retry'}
          </button>
        </div>
      )}

      {loading ? (
        <LeasesWorkspaceSkeleton />
      ) : (
        <>
          <LeaseListCard
            leases={filteredLeases}
            loading={false}
            isRtl={isRtl}
            onView={setViewingLease}
            onRenew={handleRenewLease}
            onTerminate={setTerminatingLease}
          />

          <LeaseCreationWizard
            key={wizardPreset?.key ?? `default-${units.length}-${tenants.length}`}
            isRtl={isRtl}
            units={units}
            tenants={tenants}
            leases={leases}
            preset={wizardPreset}
            onCreateLease={handleCreateLease}
          />
        </>
      )}

      <LeaseDetailsModal
        lease={viewingLease}
        isRtl={isRtl}
        onClose={() => setViewingLease(null)}
      />

      <TerminateLeaseModal
        key={terminatingLease?.id ?? 'no-terminate'}
        lease={terminatingLease}
        isRtl={isRtl}
        onClose={() => setTerminatingLease(null)}
        onConfirm={handleTerminateConfirm}
      />
    </>
  );
}
