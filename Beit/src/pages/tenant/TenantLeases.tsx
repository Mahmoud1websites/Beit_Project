import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { CheckCircle2, ExternalLink, FileText } from 'lucide-react';
import { useState } from 'react';
import toast from 'react-hot-toast';
import { showLeaseRules } from '../../components/discover/discoverText';
import { TenantCardsSkeleton } from '../../components/ui/TenantSkeleton';
import { ViewTabs } from '../../components/ui/ViewTabs';
import { useAuth } from '../../features/auth/useAuth';
import {
  denyTenantLease,
  fetchTenantPortalData,
  signTenantLeaseAgreement,
} from '../../features/home/discoverApi';
import { useLanguage } from '../../features/i18n/useLanguage';
import { ModalBackdrop } from '../../features/modal/ModalBackdrop';
import { parseApiError } from '../../services/apiError';
import { resolveLeaseDocumentUrl } from '../../services/leaseService';
import type { Lease } from '../../types/landlord';
import { formatLeaseDate } from '../../utils/leaseValidation';
import { formatCurrencyCompact } from '../../utils/rentLedgerUtils';
import { formatPlace } from '../../utils/place';
import { EmptyMessage, Fact, LoadError, PageTitle, Status } from './TenantParts';
import { getLeaseStatus } from './tenantStatus';

export default function TenantLeases() {
  const { tx } = useLanguage();
  const [view, setView] = useState<'current' | 'history'>('current');
  const portalQuery = useQuery({
    queryKey: ['tenant', 'portal'],
    queryFn: fetchTenantPortalData,
  });

  const leases = portalQuery.data?.leases ?? [];
  // A lease that needs an answer comes first.
  const current = leases
    .filter((lease) => lease.status === 'active')
    .sort((a, b) => Number(b.awaitingTenant) - Number(a.awaitingTenant));
  const past = leases.filter((lease) => lease.status !== 'active');
  const visible = view === 'current' ? current : past;

  return (
    <>
      <PageTitle
        title={tx('My leases', 'عقودي')}
        description={tx(
          'Read the leases landlords send you, then accept or deny them.',
          'اقرأ العقود التي يرسلها المالك، ثم اقبلها أو ارفضها.'
        )}
      />

      {portalQuery.isPending ? (
        <TenantCardsSkeleton label={tx('Loading your leases', 'جارٍ تحميل عقودك')} />
      ) : portalQuery.isError ? (
        <LoadError
          message={tx("We couldn't load your leases.", 'تعذّر تحميل عقودك.')}
          onRetry={() => void portalQuery.refetch()}
        />
      ) : leases.length === 0 ? (
        <EmptyMessage title={tx('No leases yet', 'لا توجد عقود بعد')}>
          {tx(
            'When a landlord accepts your request, the lease appears here for you to accept or deny.',
            'عندما يوافق المالك على طلبك، يظهر العقد هنا لتقبله أو ترفضه.'
          )}
        </EmptyMessage>
      ) : (
        <>
          <ViewTabs
            label={tx('Leases view', 'عرض العقود')}
            value={view}
            onChange={setView}
            tabs={[
              { id: 'current', label: tx('Current', 'الحالية'), count: current.length },
              { id: 'history', label: tx('History', 'السابقة'), count: past.length },
            ]}
          />
          {visible.length === 0 && (
            <p className="tenant-none">
              {view === 'current'
                ? tx('You have no current lease.', 'ليس لديك عقد حالي.')
                : tx('No past leases yet.', 'لا توجد عقود سابقة بعد.')}
            </p>
          )}
          {visible.map((lease) => (
            <LeaseCard key={lease.id} lease={lease} />
          ))}
        </>
      )}
    </>
  );
}

function LeaseCard({ lease }: { lease: Lease }) {
  const { isRtl, tx } = useLanguage();
  const needsAnswer = lease.status === 'active' && !lease.tenantAccepted;

  return (
    <article className={`tenant-card${needsAnswer ? ' needs-answer' : ''}`}>
      <div className="tenant-card-head">
        <h2>
          {formatPlace(lease.buildingName, lease.unitNumber, isRtl)}
        </h2>
        <Status {...getLeaseStatus(lease, tx)} />
      </div>

      <dl className="tenant-facts">
        <Fact label={tx('Starts', 'يبدأ')}>{formatLeaseDate(lease.startDate, isRtl)}</Fact>
        <Fact label={tx('Ends', 'ينتهي')}>{formatLeaseDate(lease.endDate, isRtl)}</Fact>
        <Fact label={tx('Rent each month', 'الإيجار الشهري')}>
          {formatCurrencyCompact(lease.monthlyRent)}
        </Fact>
        <Fact label={tx('Rent is due', 'موعد الدفع')}>
          {tx(
            `Day ${lease.paymentDueDay} of the month`,
            `اليوم ${lease.paymentDueDay} من الشهر`
          )}
        </Fact>
        <Fact label={tx('Deposit', 'التأمين')}>{formatCurrencyCompact(lease.deposit)}</Fact>
      </dl>

      {lease.rules && (
        <div className="tenant-rules">
          <h3>{tx('Lease rules', 'شروط العقد')}</h3>
          <p dir="auto">{showLeaseRules(lease.rules, isRtl)}</p>
        </div>
      )}
      {lease.documentUrl && (
        <a
          href={resolveLeaseDocumentUrl(lease.documentUrl)}
          target="_blank"
          rel="noreferrer"
          className="tenant-link"
        >
          <FileText size={16} aria-hidden="true" />
          {tx('Read the lease document (PDF)', 'اقرأ وثيقة العقد (PDF)')}
          <ExternalLink size={14} aria-hidden="true" />
        </a>
      )}
      {lease.declineReason && (
        <p className="tenant-quote">
          <strong>{tx('Your reason:', 'السبب الذي ذكرته:')}</strong>{' '}
          <bdi>{lease.declineReason}</bdi>
        </p>
      )}

      {lease.tenantAccepted ? (
        <p className="tenant-signed">
          <CheckCircle2 size={16} aria-hidden="true" />
          <span>
            {tx('Signed by', 'وقّعه')} <bdi>{lease.tenantSignature}</bdi>
          </span>
        </p>
      ) : needsAnswer ? (
        <LeaseAnswerForm lease={lease} />
      ) : null}
    </article>
  );
}

function LeaseAnswerForm({ lease }: { lease: Lease }) {
  const { user } = useAuth();
  const { tx } = useLanguage();
  const queryClient = useQueryClient();
  const [signature, setSignature] = useState(user?.full_name ?? '');
  const [denying, setDenying] = useState(false);

  const signMutation = useMutation({
    mutationFn: () => signTenantLeaseAgreement(lease.id, signature.trim()),
    onSuccess: () => {
      toast.success(tx('Lease accepted and signed.', 'تم قبول العقد وتوقيعه.'));
      // Accepting also starts the rent bills and lets the tenant report problems.
      void queryClient.invalidateQueries({ queryKey: ['tenant'] });
    },
    onError: (error) => {
      toast.error(parseApiError(error).message);
      void queryClient.invalidateQueries({ queryKey: ['tenant', 'portal'] });
    },
  });

  return (
    <form
      className="tenant-answer"
      onSubmit={(event) => {
        event.preventDefault();
        signMutation.mutate();
      }}
    >
      {lease.awaitingTenant && (
        <p>
          {tx(
            'The apartment is held for you until you answer. No rent is charged before you accept.',
            'الشقة محجوزة لك حتى تردّ. لا يُحتسب أي إيجار قبل أن تقبل.'
          )}
        </p>
      )}
      <label htmlFor={`sign-${lease.id}`}>
        {tx('Type your full name to sign', 'اكتب اسمك الكامل للتوقيع')}
      </label>
      <input
        id={`sign-${lease.id}`}
        type="text"
        dir="auto"
        value={signature}
        onChange={(event) => setSignature(event.target.value)}
      />
      <div className="tenant-actions">
        <button
          type="submit"
          className="ui-button ui-button--primary"
          disabled={signMutation.isPending}
        >
          {tx('Accept and sign', 'قبول وتوقيع')}
        </button>
        {lease.awaitingTenant && (
          <button
            type="button"
            className="ui-button ui-button--danger"
            disabled={signMutation.isPending}
            onClick={() => setDenying(true)}
          >
            {tx('Deny lease', 'رفض العقد')}
          </button>
        )}
      </div>
      {denying && <DenyLeaseModal lease={lease} onClose={() => setDenying(false)} />}
    </form>
  );
}

function DenyLeaseModal({ lease, onClose }: { lease: Lease; onClose: () => void }) {
  const { tx } = useLanguage();
  const queryClient = useQueryClient();
  const [reason, setReason] = useState('');

  const denyMutation = useMutation({
    mutationFn: () => denyTenantLease(lease.id, reason.trim()),
    onSuccess: () => {
      toast.success(
        tx('Lease denied. The landlord has been told.', 'تم رفض العقد وإبلاغ المالك.')
      );
      onClose();
      void queryClient.invalidateQueries({ queryKey: ['tenant', 'portal'] });
      void queryClient.invalidateQueries({ queryKey: ['public-buildings'] });
    },
  });

  return (
    <ModalBackdrop onClose={onClose} busy={denyMutation.isPending}>
      <div
        className="ll-modal ll-modal-sm"
        role="dialog"
        aria-modal="true"
        aria-labelledby="deny-lease-title"
      >
        <div>
          <h2 id="deny-lease-title" className="ll-modal-title">
            {tx('Deny this lease?', 'هل تريد رفض هذا العقد؟')}
          </h2>
          <p className="ll-modal-subtitle">
            {tx(
              'The apartment will no longer be held for you.',
              'لن تبقى الشقة محجوزة لك.'
            )}
          </p>
        </div>
        <label className="ll-field">
          <span className="ll-field-label">
            {tx('Tell the landlord why (optional)', 'أخبر المالك بالسبب (اختياري)')}
          </span>
          <textarea
            className="ll-textarea"
            rows={3}
            dir="auto"
            maxLength={500}
            value={reason}
            onChange={(event) => setReason(event.target.value)}
          />
        </label>
        {denyMutation.isError && (
          <p className="ll-alert-error" role="alert">
            {parseApiError(denyMutation.error).message}
          </p>
        )}
        <div className="ll-modal-foot">
          <button
            type="button"
            className="ui-button ui-button--secondary"
            disabled={denyMutation.isPending}
            onClick={onClose}
          >
            {tx('Go back', 'رجوع')}
          </button>
          <button
            type="button"
            className="ui-button ui-button--danger"
            disabled={denyMutation.isPending}
            onClick={() => denyMutation.mutate()}
          >
            {tx('Yes, deny it', 'نعم، أرفضه')}
          </button>
        </div>
      </div>
    </ModalBackdrop>
  );
}
