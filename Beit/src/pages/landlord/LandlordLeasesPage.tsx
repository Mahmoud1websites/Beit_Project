import { ArrowLeft, Plus } from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import toast from 'react-hot-toast';
import {
  useNavigate,
  useOutletContext,
  useSearchParams,
} from 'react-router-dom';
import { INITIAL_LEASE_FORM } from '../../assets/landlordLayoutData';
import { LeasesWorkspaceSkeleton } from '../../components/ui/LandlordSkeleton';
import {
  LeaseCreationWizard,
  type LeaseWizardPreset,
} from '../../components/ui/LeaseCreationWizard';
import { LeaseDetailsModal } from '../../components/ui/LeaseDetailsModal';
import { LeaseListCard } from '../../components/ui/LeaseListCard';
import { OfferedTermsCard } from '../../components/ui/OfferedTermsCard';
import { TerminateLeaseModal } from '../../components/ui/TerminateLeaseModal';
import {
  createLandlordBuildingLeases,
  createLandlordLease,
  deleteLeaseTerms,
  fetchLandlordLeases,
  fetchLandlordRentalRequests,
  fetchLeaseTenants,
  fetchLeaseTerms,
  renewLandlordLease,
  saveLeaseTerms,
  terminateLandlordLease,
} from '../../services/leaseService';
import { fetchLandlordBuildings } from '../../services/buildingService';
import { fetchLandlordUnits } from '../../services/unitService';
import type {
  LandlordOutletContext,
  Lease,
  LeaseFormValues,
  LeaseTerms,
  RentalRequest,
  TenantOption,
  Unit,
  Building,
} from '../../types/landlord';
import {
  addOneDayIso,
  computeOneYearEndDate,
} from '../../utils/leaseValidation';
import { createLeaseForm, toDurationFields } from '../../utils/leaseForm';
import { formatCurrencyCompact } from '../../utils/rentLedgerUtils';

interface LeasesWorkspace {
  leases: Lease[];
  units: Unit[];
  tenants: TenantOption[];
  rentalRequests: RentalRequest[];
  buildings: Building[];
  terms: LeaseTerms[];
}

const EMPTY_WORKSPACE: LeasesWorkspace = {
  leases: [],
  units: [],
  tenants: [],
  rentalRequests: [],
  buildings: [],
  terms: [],
};

async function fetchWorkspace(): Promise<LeasesWorkspace> {
  const [leases, units, tenants, rentalRequests, buildings, terms] =
    await Promise.all([
      fetchLandlordLeases(),
      fetchLandlordUnits(),
      fetchLeaseTenants(),
      fetchLandlordRentalRequests(),
      fetchLandlordBuildings(),
      fetchLeaseTerms(),
    ]);
  return { leases, units, tenants, rentalRequests, buildings, terms };
}

/** Opens a tenant's request in the wizard with their move-in date and the offered terms. */
function createRequestPreset(req: RentalRequest): LeaseWizardPreset {
  return {
    key: `req-${req.id}`,
    initialStep: 2,
    rentalRequestId: req.id,
    documentName: req.documentName,
    values: {
      ...INITIAL_LEASE_FORM,
      buildingId: req.buildingId,
      unitId: req.unitId,
      tenantId: req.tenantId,
      startDate: req.startDate,
      endDate: req.endDate,
      ...toDurationFields(req.durationMonths),
      monthlyRent: String(req.monthlyRent),
      deposit: String(req.deposit),
      paymentDueDay: String(req.paymentDueDay),
      rules: req.rules || INITIAL_LEASE_FORM.rules,
    },
  };
}

/**
 * Leases (`/landlord/leases`): the list of leases and offered terms. Creating, renewing or
 * answering a request opens the lease form in place of the list.
 */
export function LandlordLeasesPage() {
  const { isRtl, searchQuery } = useOutletContext<LandlordOutletContext>();
  const [searchParams] = useSearchParams();
  const unitIdParam = searchParams.get('unitId');
  const leaseIdParam = searchParams.get('leaseId');
  const rentalRequestIdParam = searchParams.get('rentalRequestId');
  const navigate = useNavigate();

  const [workspace, setWorkspace] = useState<LeasesWorkspace>(EMPTY_WORKSPACE);
  const { leases, units, tenants, buildings, terms } = workspace;
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [wizardPreset, setWizardPreset] = useState<LeaseWizardPreset | null>(
    null,
  );
  const [viewingLease, setViewingLease] = useState<Lease | null>(null);
  const [terminatingLease, setTerminatingLease] = useState<Lease | null>(null);

  const refresh = useCallback(async () => {
    try {
      setWorkspace(await fetchWorkspace());
      setLoadError(null);
    } catch {
      setLoadError(
        isRtl
          ? 'تعذّر تحميل العقود.'
          : 'Your leases could not be loaded.',
      );
    }
  }, [isRtl]);

  const loadAll = async () => {
    setLoading(true);
    await refresh();
    setLoading(false);
  };

  // Initial parallel load of leases, selectable units, tenants, and incoming rent requests.
  useEffect(() => {
    let active = true;
    fetchWorkspace()
      .then((data) => {
        if (!active) return;
        setWorkspace(data);
        setLoadError(null);

        const targetLease = data.leases.find((l) => l.id === leaseIdParam);
        if (targetLease) setViewingLease(targetLease);

        const targetRequest = data.rentalRequests.find(
          (r) => r.id === rentalRequestIdParam && r.status === 'pending',
        );
        const targetUnit = data.units.find((u) => u.id === unitIdParam);
        if (targetRequest) {
          setWizardPreset(createRequestPreset(targetRequest));
        } else if (targetUnit) {
          setWizardPreset({
            key: `unit-${targetUnit.id}`,
            initialStep: 1,
            values: createLeaseForm(data.units, targetUnit),
          });
        }
      })
      .catch(() => {
        if (!active) return;
        setLoadError(
          isRtl
            ? 'تعذّر تحميل العقود.'
            : 'Your leases could not be loaded.',
        );
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [isRtl, leaseIdParam, rentalRequestIdParam, unitIdParam]);

  const hasWizardParam = Boolean(unitIdParam || rentalRequestIdParam);

  useEffect(() => {
    window.scrollTo({ top: 0 });
  }, [wizardPreset]);

  const closeWizard = () => {
    setWizardPreset(null);
    if (hasWizardParam) navigate('/landlord/leases', { replace: true });
  };

  const handleNewLeaseClick = () => {
    setWizardPreset({
      key: `new-${Date.now()}`,
      initialStep: 1,
      values: createLeaseForm(units),
    });
  };

  // Pre-fills the wizard starting on Step 2 with the day after the expiring lease ends.
  const handleRenewLease = (lease: Lease) => {
    const nextStart = addOneDayIso(lease.endDate);
    setWizardPreset({
      key: `renew-${lease.id}-${Date.now()}`,
      initialStep: 2,
      renewLeaseId: lease.id,
      values: {
        ...INITIAL_LEASE_FORM,
        buildingId: lease.buildingId,
        unitId: lease.unitId,
        tenantId: lease.tenantId ?? '',
        startDate: nextStart,
        endDate: computeOneYearEndDate(nextStart),
        monthlyRent: String(lease.monthlyRent),
        deposit: String(lease.deposit),
        paymentDueDay: String(lease.paymentDueDay),
        rules: lease.rules || INITIAL_LEASE_FORM.rules,
      },
    });
  };

  // Loads existing terms back into the wizard; saving replaces them.
  const handleEditTerms = (item: LeaseTerms) => {
    const unit = units.find((u) => u.id === item.unitId);
    setWizardPreset({
      key: `terms-${item.id}-${Date.now()}`,
      initialStep: 2,
      values: {
        ...createLeaseForm(units, unit),
        scope: item.unitId ? 'unit' : 'building',
        mode: 'offer',
        buildingId: item.buildingId,
        ...toDurationFields(item.durationMonths),
        ...(item.deposit === null ? {} : { deposit: String(item.deposit) }),
        ...(item.depositMonths === null
          ? {}
          : { depositMonths: String(item.depositMonths) }),
        paymentDueDay: String(item.paymentDueDay),
        rules: item.rules,
      },
    });
  };

  const handleRemoveTerms = async (item: LeaseTerms) => {
    await deleteLeaseTerms(item.id);
    await refresh();
  };

  // Saves whatever the wizard describes: offered terms, a renewal, a building or one unit.
  const handleSubmitLease = async (values: LeaseFormValues) => {
    let message: string;
    if (values.mode === 'offer') {
      await saveLeaseTerms(values);
      message = isRtl
        ? 'أصبحت الشروط معروضة على المستأجرين.'
        : 'Terms are now offered to tenants.';
    } else if (wizardPreset?.renewLeaseId) {
      await renewLandlordLease(wizardPreset.renewLeaseId, values);
      message = isRtl
        ? 'تم إرسال عقد التجديد إلى المستأجر ليقبله أو يرفضه.'
        : 'Renewal sent. The tenant can now accept or deny it.';
    } else if (values.scope === 'building') {
      const created = await createLandlordBuildingLeases(values);
      message = isRtl
        ? `تم إرسال ${created.length} عقود إلى المستأجر.`
        : `${created.length} leases sent to the tenant, one for each unit.`;
    } else {
      await createLandlordLease(values, wizardPreset?.rentalRequestId);
      message = isRtl
        ? 'تم إرسال العقد إلى المستأجر ليقبله أو يرفضه.'
        : 'Lease sent. The tenant can now accept or deny it.';
    }

    toast.success(message);
    await refresh();
    closeWizard();
  };

  const filteredLeases = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    if (!query) return leases;
    return leases.filter(
      (lease) =>
        lease.tenantName?.toLowerCase().includes(query) ||
        lease.buildingName.toLowerCase().includes(query) ||
        lease.unitNumber.toLowerCase().includes(query),
    );
  }, [leases, searchQuery]);

  const leaseSummary = useMemo(() => {
    const running = leases.filter(
      (lease) => lease.status === 'active' && !lease.awaitingTenant,
    );
    return {
      count: running.length,
      monthlyRent: running.reduce((sum, lease) => sum + lease.monthlyRent, 0),
    };
  }, [leases]);

  const handleTerminateConfirm = async (id: string) => {
    await terminateLandlordLease(id);
    await refresh();
  };

  if (wizardPreset && !loading) {
    return (
      <>
        <button type="button" className="ll-back-btn" onClick={closeWizard}>
          <ArrowLeft size={16} strokeWidth={2} aria-hidden="true" />
          <span>{isRtl ? 'العودة إلى العقود' : 'Back to leases'}</span>
        </button>
        <LeaseCreationWizard
          key={wizardPreset.key}
          isRtl={isRtl}
          buildings={buildings}
          units={units}
          tenants={tenants}
          leases={leases}
          preset={wizardPreset}
          onSubmitLease={handleSubmitLease}
        />
      </>
    );
  }

  return (
    <>
      <section className="ll-page-header">
        <div>
          <h1 className="ll-page-title">
            {isRtl ? 'العقود' : 'Leases'}
          </h1>
          <p className="ll-page-subtitle">
            {isRtl
              ? `العقود السارية: ${leaseSummary.count}، بإيجار شهري ${formatCurrencyCompact(leaseSummary.monthlyRent)}.`
              : `${leaseSummary.count} active ${leaseSummary.count === 1 ? 'lease brings' : 'leases bring'} in ${formatCurrencyCompact(leaseSummary.monthlyRent)} a month.`}
          </p>
        </div>

        <div className="ll-header-actions">
          <button
            type="button"
            className="ll-btn-primary"
            disabled={loading || units.length === 0}
            onClick={handleNewLeaseClick}
          >
            <Plus size={18} strokeWidth={2} aria-hidden="true" />
            <span>{isRtl ? 'عقد جديد' : 'New lease'}</span>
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
            {isRtl ? 'إعادة المحاولة' : 'Try again'}
          </button>
        </div>
      )}

      {loading ? (
        <LeasesWorkspaceSkeleton />
      ) : (
        <>
          <LeaseListCard
            leases={filteredLeases}
            isRtl={isRtl}
            onView={setViewingLease}
            onRenew={handleRenewLease}
            onTerminate={setTerminatingLease}
          />

          <OfferedTermsCard
            terms={terms}
            isRtl={isRtl}
            onEdit={handleEditTerms}
            onRemove={handleRemoveTerms}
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
