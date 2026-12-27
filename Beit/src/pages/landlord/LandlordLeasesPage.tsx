import { Plus } from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate, useOutletContext, useSearchParams } from 'react-router-dom';
import { INITIAL_LEASE_FORM } from '../../assets/landlordLayoutData';
import { LeasesWorkspaceSkeleton } from '../../components/ui/LandlordSkeleton';
import {
  LeaseCreationWizard,
  type LeaseWizardPreset,
} from '../../components/ui/LeaseCreationWizard';
import { LeaseDetailsModal } from '../../components/ui/LeaseDetailsModal';
import { LeaseListCard } from '../../components/ui/LeaseListCard';
import { RentalRequestsCard } from '../../components/ui/RentalRequestsCard';
import { TerminateLeaseModal } from '../../components/ui/TerminateLeaseModal';
import {
  approveLandlordRentalRequest,
  createLandlordLease,
  fetchLandlordLeases,
  fetchLandlordRentalRequests,
  fetchLeaseTenants,
  rejectLandlordRentalRequest,
  renewLandlordLease,
  terminateLandlordLease,
} from '../../services/leaseService';
import { fetchLandlordBuildings } from '../../services/buildingService';
import { fetchLandlordUnits } from '../../services/unitService';
import type {
  LandlordOutletContext,
  Lease,
  LeaseFormValues,
  RentalRequest,
  TenantOption,
  Unit,
  Building,
} from '../../types/landlord';
import {
  addOneDayIso,
  computeOneYearEndDate,
} from '../../utils/leaseValidation';
import { formatCurrencyCompact } from '../../utils/rentLedgerUtils';

/**
 * Landlord Leases workspace (`/landlord/leases`):
 * displays Active & Expired leases alongside the 3-step Create New Lease wizard
 * with overlap conflict detection, lease rules, and contract PDF upload.
 */
export function LandlordLeasesPage() {
  const { isRtl, searchQuery } = useOutletContext<LandlordOutletContext>();
  const [searchParams] = useSearchParams();
  const unitIdParam = searchParams.get('unitId');
  const leaseIdParam = searchParams.get('leaseId');
  const tenantIdParam = searchParams.get('tenantId');
  const rentalRequestIdParam = searchParams.get('rentalRequestId');
  const navigate = useNavigate();

  const [leases, setLeases] = useState<Lease[]>([]);
  const [rentalRequests, setRentalRequests] = useState<RentalRequest[]>([]);
  const [buildings, setBuildings] = useState<Building[]>([]);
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
      const [leaseItems, unitItems, tenantItems, requestItems, buildingItems] =
        await Promise.all([
          fetchLandlordLeases(),
          fetchLandlordUnits(),
          fetchLeaseTenants(),
          fetchLandlordRentalRequests(),
          fetchLandlordBuildings(),
        ]);
      setLeases(leaseItems);
      setUnits(unitItems);
      setTenants(tenantItems);
      setRentalRequests(requestItems);
      setBuildings(buildingItems);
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

  // Initial parallel load of leases, selectable units, tenants, and incoming rent requests.
  useEffect(() => {
    let active = true;
    Promise.all([
      fetchLandlordLeases(),
      fetchLandlordUnits(),
      fetchLeaseTenants(),
      fetchLandlordRentalRequests(),
      fetchLandlordBuildings(),
    ])
      .then(([leaseItems, unitItems, tenantItems, requestItems, buildingItems]) => {
        if (!active) return;
        setLeases(leaseItems);
        setUnits(unitItems);
        setTenants(tenantItems);
        setRentalRequests(requestItems);
        setBuildings(buildingItems);
        setLoadError(null);

        if (leaseIdParam) {
          const targetLease = leaseItems.find((l) => l.id === leaseIdParam);
          if (targetLease) setViewingLease(targetLease);
        }

        if (unitIdParam) {
          const targetUnit = unitItems.find((u) => u.id === unitIdParam);
          if (targetUnit) {
            const today = new Date().toISOString().slice(0, 10);
            setWizardPreset({
              key: `unit-${targetUnit.id}`,
              initialStep: 1,
              values: {
                ...INITIAL_LEASE_FORM,
                buildingId: targetUnit.buildingId,
                unitId: targetUnit.id,
                tenantId:
                  tenantItems.find((tenant) => tenant.id === tenantIdParam)?.id ??
                  tenantItems[0]?.id ??
                  '',
                startDate: today,
                endDate: computeOneYearEndDate(today),
                monthlyRent: String(targetUnit.monthlyRent),
                deposit: String(targetUnit.monthlyRent * 2),
              },
            });
          }
        }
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
  }, [isRtl, leaseIdParam, tenantIdParam, unitIdParam]);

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
        buildingId: firstUnit?.buildingId ?? '',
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
      renewLeaseId: lease.id,
      values: {
        buildingId: lease.buildingId,
        unitId: lease.unitId,
        tenantId: lease.tenantId ?? '',
        startDate: nextStart,
        endDate: computeOneYearEndDate(nextStart),
        durationValue: '1',
        durationUnit: 'years',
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
    if (wizardPreset?.renewLeaseId) {
      const renewed = await renewLandlordLease(
        wizardPreset.renewLeaseId,
        values
      );
      setLeases((prev) =>
        prev.map((item) => (item.id === renewed.id ? renewed : item))
      );
      setWizardPreset(null);
      return;
    }
    const created = await createLandlordLease(
      values,
      rentalRequestIdParam ?? undefined
    );
    setLeases((prev) => [created, ...prev]);
    setWizardPreset(null);
    if (rentalRequestIdParam) {
      navigate('/landlord/leases', { replace: true });
    }
  };

  const filteredLeases = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    if (!query) return leases;
    return leases.filter(
      (lease) =>
        lease.tenantName?.toLowerCase().includes(query) ||
        lease.buildingName.toLowerCase().includes(query) ||
        lease.unitNumber.toLowerCase().includes(query)
    );
  }, [leases, searchQuery]);

  const leaseSummary = useMemo(() => {
    const activeList = leases.filter((l) => l.status === 'active');
    const signedCount = activeList.filter((l) => l.tenantAccepted).length;
    const awaitingCount = activeList.length - signedCount;
    const monthlyContracted = activeList.reduce(
      (sum, l) => sum + l.monthlyRent,
      0
    );
    return {
      activeCount: activeList.length,
      signedCount,
      awaitingCount,
      monthlyContracted,
    };
  }, [leases]);

  const handleTerminateConfirm = async (id: string) => {
    const updated = await terminateLandlordLease(id);
    setLeases((prev) =>
      prev.map((item) => (item.id === updated.id ? updated : item))
    );
  };

  const handleApproveAndRentRequest = async (req: RentalRequest) => {
    const result = await approveLandlordRentalRequest(req.id);
    setLeases((prev) => [result.lease, ...prev]);
    setRentalRequests((prev) =>
      prev.map((item) =>
        item.id === result.request.id
          ? result.request
          : item.unitId === req.unitId && item.status === 'pending'
            ? { ...item, status: 'rejected' }
            : item
      )
    );
  };

  const handleRejectRequest = async (req: RentalRequest) => {
    const updated = await rejectLandlordRentalRequest(req.id);
    setRentalRequests((prev) =>
      prev.map((item) => (item.id === updated.id ? updated : item))
    );
  };

  const handleOpenRequestInWizard = (req: RentalRequest) => {
    setWizardPreset({
      key: `req-${req.id}-${Date.now()}`,
      initialStep: 2,
      values: {
        buildingId: req.buildingId,
        unitId: req.unitId,
        tenantId: req.tenantId,
        startDate: req.startDate,
        endDate: req.endDate,
        durationValue: '1',
        durationUnit: 'years',
        monthlyRent: String(req.monthlyRent),
        deposit: String(req.deposit),
        paymentDueDay: String(req.paymentDueDay),
        rules: req.rules || INITIAL_LEASE_FORM.rules,
        documentFile: null,
      },
    });
    scrollToWizard();
  };

  const filteredRequests = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    if (!query) return rentalRequests;
    return rentalRequests.filter(
      (req) =>
        req.tenantName.toLowerCase().includes(query) ||
        req.buildingName.toLowerCase().includes(query) ||
        req.unitNumber.toLowerCase().includes(query)
    );
  }, [rentalRequests, searchQuery]);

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
          <section
            className="ll-summary-strip ll-summary-4"
            aria-label={isRtl ? 'ملخص العقود' : 'Lease summary'}
          >
            <article className="ll-surface-card ll-summary-card">
              <span className="ll-summary-label">
                {isRtl ? 'العقود النشطة' : 'Active Leases'}
              </span>
              <strong className="ll-summary-value is-deep">
                {leaseSummary.activeCount}
              </strong>
            </article>

            <article className="ll-surface-card ll-summary-card">
              <span className="ll-summary-label">
                {isRtl ? 'موقّعة من المستأجرين' : 'Signed Contracts'}
              </span>
              <strong className="ll-summary-value">
                {leaseSummary.signedCount}
              </strong>
            </article>

            <article className="ll-surface-card ll-summary-card">
              <span className="ll-summary-label">
                {isRtl ? 'بانتظار التوقيع' : 'Awaiting Signature'}
              </span>
              <strong
                className={`ll-summary-value${
                  leaseSummary.awaitingCount > 0 ? ' is-accent' : ''
                }`}
              >
                {leaseSummary.awaitingCount}
              </strong>
            </article>

            <article className="ll-surface-card ll-summary-card">
              <span className="ll-summary-label">
                {isRtl ? 'الإيجار الشهري المتعاقد' : 'Monthly Contracted'}
              </span>
              <strong className="ll-summary-value">
                {formatCurrencyCompact(leaseSummary.monthlyContracted)}
              </strong>
            </article>
          </section>

          <RentalRequestsCard
            requests={filteredRequests}
            isRtl={isRtl}
            onApproveAndRent={handleApproveAndRentRequest}
            onReject={handleRejectRequest}
            onOpenInWizard={handleOpenRequestInWizard}
          />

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
            buildings={buildings}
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
