import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { X } from 'lucide-react';
import { useState } from 'react';
import type { FormEvent } from 'react';
import toast from 'react-hot-toast';
import { TenantCardsSkeleton } from '../../components/ui/TenantSkeleton';
import { ViewTabs } from '../../components/ui/ViewTabs';
import { useLanguage } from '../../features/i18n/useLanguage';
import { ModalBackdrop } from '../../features/modal/ModalBackdrop';
import { TicketHistory } from '../../features/tickets/components/TicketHistory';
import { parseApiError } from '../../services/apiError';
import {
  createTenantTicket,
  fetchTenantTicketOptions,
  fetchTenantTickets,
  type TenantTicket,
  type TenantTicketOptions,
} from '../../services/tenantTicketService';
import { getTicketStatusLabel } from '../../utils/maintenancePayUtils';
import { formatCurrencyCompact, formatPaymentDate } from '../../utils/rentLedgerUtils';
import { formatPlace } from '../../utils/place';
import { EmptyMessage, LoadError, PageTitle, Status } from './TenantParts';
import type { StatusTone } from './tenantStatus';

const isFinished = (ticket: TenantTicket) =>
  ticket.status === 'resolved' || ticket.status === 'closed';

function getTone(ticket: TenantTicket): StatusTone {
  if (isFinished(ticket)) return 'success';
  return ticket.status === 'open' || ticket.status === 'reopened' ? 'pending' : 'neutral';
}

export default function TenantMaintenanceTickets() {
  const { tx } = useLanguage();
  const [view, setView] = useState<'open' | 'history'>('open');
  const [reporting, setReporting] = useState(false);
  const ticketsQuery = useQuery({
    queryKey: ['tenant', 'tickets'],
    queryFn: fetchTenantTickets,
  });
  const optionsQuery = useQuery({
    queryKey: ['tenant', 'ticket-options'],
    queryFn: fetchTenantTicketOptions,
  });

  const tickets = ticketsQuery.data ?? [];
  const open = tickets.filter((ticket) => !isFinished(ticket));
  const finished = tickets.filter(isFinished);
  const visible = view === 'open' ? open : finished;
  const options = optionsQuery.data;
  const canReport = Boolean(options?.leases.length && options.categories.length);
  const reportButton = canReport ? (
    <button
      type="button"
      className="ui-button ui-button--primary"
      onClick={() => setReporting(true)}
    >
      {tx('Report a problem', 'أبلغ عن مشكلة')}
    </button>
  ) : undefined;

  return (
    <>
      <PageTitle
        title={tx('Repairs', 'الصيانة')}
        description={tx(
          'Tell your landlord when something is broken and follow the repair.',
          'أخبر المالك عند حدوث عطل وتابع إصلاحه.'
        )}
        action={reportButton}
      />

      {ticketsQuery.isPending || optionsQuery.isPending ? (
        <TenantCardsSkeleton label={tx('Loading your repairs', 'جارٍ تحميل طلبات الصيانة')} />
      ) : ticketsQuery.isError || optionsQuery.isError ? (
        <LoadError
          message={parseApiError(ticketsQuery.error ?? optionsQuery.error).message}
          onRetry={() => {
            void ticketsQuery.refetch();
            void optionsQuery.refetch();
          }}
        />
      ) : tickets.length === 0 ? (
        <EmptyMessage title={tx('No repairs reported', 'لا توجد طلبات صيانة')}>
          {canReport
            ? tx(
                'If something in your home needs fixing, report it here.',
                'إذا احتاج شيء في منزلك إلى إصلاح، فأبلغ عنه هنا.'
              )
            : options?.leases.length
              ? tx(
                  'Reporting is not available right now. Please contact your landlord.',
                  'الإبلاغ غير متاح حالياً. تواصل مع المالك.'
                )
              : tx(
                  'You can report problems here once your lease has started.',
                  'يمكنك الإبلاغ عن الأعطال هنا بعد أن يبدأ عقدك.'
                )}
        </EmptyMessage>
      ) : (
        <>
          <ViewTabs
            label={tx('Repairs view', 'عرض طلبات الصيانة')}
            value={view}
            onChange={setView}
            tabs={[
              { id: 'open', label: tx('Open', 'مفتوحة'), count: open.length },
              { id: 'history', label: tx('History', 'السابقة'), count: finished.length },
            ]}
          />
          {visible.length === 0 && (
            <p className="tenant-none">
              {view === 'open'
                ? tx('You have no open repairs.', 'لا توجد طلبات صيانة مفتوحة.')
                : tx('No finished repairs yet.', 'لا توجد إصلاحات منتهية بعد.')}
            </p>
          )}
          {visible.map((ticket) => (
            <TicketCard key={ticket.id} ticket={ticket} />
          ))}
        </>
      )}

      {reporting && options && (
        <ReportProblemModal options={options} onClose={() => setReporting(false)} />
      )}
    </>
  );
}

function TicketCard({ ticket }: { ticket: TenantTicket }) {
  const { isRtl, tx } = useLanguage();
  return (
    <article className="tenant-card">
      <div className="tenant-card-head">
        <div>
          <h2>
            <bdi>{ticket.title}</bdi>
          </h2>
          <p>
            {formatPlace(ticket.buildingName, ticket.unitNumber, isRtl)}
          </p>
        </div>
        <Status label={getTicketStatusLabel(ticket.status, isRtl)} tone={getTone(ticket)} />
      </div>
      <p dir="auto">{ticket.description}</p>
      <Photos urls={ticket.imageUrls} label={tx('Your photo', 'صورتك')} />
      {ticket.resolutionNote && (
        <p className="tenant-quote">
          <strong>{tx("Technician's note:", 'ملاحظة الفني:')}</strong>{' '}
          <bdi>{ticket.resolutionNote}</bdi>
        </p>
      )}
      {ticket.repairCost !== null && (
        <p>
          {tx('Repair cost:', 'كلفة الإصلاح:')}{' '}
          <strong>{formatCurrencyCompact(ticket.repairCost)}</strong>
        </p>
      )}
      <Photos urls={ticket.afterImageUrls} label={tx('After the repair', 'بعد الإصلاح')} />
      <p className="tenant-small">
        {isRtl ? ticket.categoryNameAr || ticket.categoryName : ticket.categoryName}
        {tx(', sent ', '، أُرسل في ')}
        {formatPaymentDate(ticket.createdAt, isRtl)}
      </p>
      <TicketHistory ticketId={ticket.id} viewer="tenant" isRtl={isRtl} />
    </article>
  );
}

function Photos({ urls, label }: { urls: string[]; label: string }) {
  if (urls.length === 0) return null;
  return (
    <div className="tenant-photos">
      {urls.map((url, index) => (
        <a key={url} href={url} target="_blank" rel="noreferrer">
          <img src={url} alt={`${label} ${index + 1}`} loading="lazy" />
        </a>
      ))}
    </div>
  );
}

function ReportProblemModal({
  options,
  onClose,
}: {
  options: TenantTicketOptions;
  onClose: () => void;
}) {
  const { isRtl, tx } = useLanguage();
  const queryClient = useQueryClient();
  const [leaseId, setLeaseId] = useState(options.leases[0].id);
  const [categoryId, setCategoryId] = useState(options.categories[0].id);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [images, setImages] = useState<File[]>([]);
  const [imageError, setImageError] = useState('');

  const createMutation = useMutation({
    mutationFn: createTenantTicket,
    onSuccess: () => {
      toast.success(tx('Sent to your landlord.', 'تم الإرسال إلى المالك.'));
      void queryClient.invalidateQueries({ queryKey: ['tenant', 'tickets'] });
      onClose();
    },
  });

  function handleImages(files: FileList | null) {
    const selected = Array.from(files ?? []);
    const rejected = selected.some(
      (file) =>
        !['image/jpeg', 'image/png', 'image/webp'].includes(file.type) ||
        file.size > 5 * 1024 * 1024
    );
    if (selected.length > 5 || rejected) {
      setImages([]);
      setImageError(
        tx(
          'Choose up to 5 JPEG, PNG or WebP photos, 5 MB each at most.',
          'اختر حتى 5 صور بصيغة JPEG أو PNG أو WebP، بحجم أقصاه 5 ميغابايت لكل صورة.'
        )
      );
      return;
    }
    setImages(selected);
    setImageError('');
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    createMutation.mutate({
      leaseId,
      categoryId,
      title: title.trim(),
      description: description.trim(),
      priority: 'medium',
      images,
    });
  }

  return (
    <ModalBackdrop onClose={onClose} busy={createMutation.isPending}>
      <div
        className="ll-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="report-problem-title"
      >
        <div className="ll-modal-head">
          <h2 id="report-problem-title" className="ll-modal-title">
            {tx('Report a problem', 'أبلغ عن مشكلة')}
          </h2>
          <button
            type="button"
            className="ll-modal-close"
            onClick={onClose}
            disabled={createMutation.isPending}
            aria-label={tx('Close', 'إغلاق')}
          >
            <X size={20} aria-hidden="true" />
          </button>
        </div>

        <form className="ll-form" onSubmit={handleSubmit}>
          {options.leases.length > 1 && (
            <label className="ll-field">
              <span className="ll-field-label">{tx('Where?', 'أين؟')}</span>
              <select
                className="ll-select"
                value={leaseId}
                onChange={(event) => setLeaseId(event.target.value)}
              >
                {options.leases.map((lease) => (
                  <option key={lease.id} value={lease.id}>
                    {formatPlace(lease.buildingName, lease.unitNumber, isRtl)}
                  </option>
                ))}
              </select>
            </label>
          )}
          <label className="ll-field">
            <span className="ll-field-label">
              {tx('What kind of problem is it?', 'ما نوع المشكلة؟')}
            </span>
            <select
              className="ll-select"
              value={categoryId}
              onChange={(event) => setCategoryId(event.target.value)}
            >
              {options.categories.map((category) => (
                <option key={category.id} value={category.id}>
                  {isRtl ? category.nameAr || category.name : category.name}
                </option>
              ))}
            </select>
          </label>
          <label className="ll-field">
            <span className="ll-field-label">{tx('What is wrong?', 'ما المشكلة؟')}</span>
            <input
              className="ll-input"
              required
              dir="auto"
              minLength={4}
              maxLength={120}
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              placeholder={tx('For example: kitchen sink is leaking', 'مثال: تسرّب من مغسلة المطبخ')}
            />
          </label>
          <label className="ll-field">
            <span className="ll-field-label">{tx('Describe it', 'صِف المشكلة')}</span>
            <textarea
              className="ll-textarea"
              required
              dir="auto"
              minLength={5}
              maxLength={2000}
              rows={4}
              value={description}
              onChange={(event) => setDescription(event.target.value)}
            />
          </label>
          <label className="ll-field">
            <span className="ll-field-label">{tx('Photos (optional)', 'صور (اختياري)')}</span>
            <input
              className="ll-input"
              type="file"
              accept="image/jpeg,image/png,image/webp"
              multiple
              onChange={(event) => handleImages(event.target.files)}
            />
            <span className={imageError ? 'll-field-error' : 'll-field-help'}>
              {imageError || tx('Up to 5 photos, 5 MB each.', 'حتى 5 صور، 5 ميغابايت لكل صورة.')}
            </span>
          </label>
          {createMutation.isError && (
            <p className="ll-alert-error" role="alert">
              {parseApiError(createMutation.error).message}
            </p>
          )}
          <div className="ll-modal-foot">
            <button
              type="button"
              className="ui-button ui-button--secondary"
              onClick={onClose}
              disabled={createMutation.isPending}
            >
              {tx('Cancel', 'إلغاء')}
            </button>
            <button
              type="submit"
              className="ui-button ui-button--primary"
              disabled={createMutation.isPending || Boolean(imageError)}
            >
              {createMutation.isPending
                ? tx('Sending…', 'جارٍ الإرسال…')
                : tx('Send to landlord', 'إرسال إلى المالك')}
            </button>
          </div>
        </form>
      </div>
    </ModalBackdrop>
  );
}
