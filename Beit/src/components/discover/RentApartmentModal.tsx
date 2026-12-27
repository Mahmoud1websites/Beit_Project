import { useRef, useState } from 'react';
import type { FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { CheckCircle2, ExternalLink, FileText, Mail, MapPin, Phone, X } from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuth } from '../../features/auth/useAuth';
import { getRoleName } from '../../features/auth/roleRoutes';
import { submitTenantRentalRequest } from '../../features/home/discoverApi';
import type { PublicBuilding, PublicUnit } from '../../features/home/discoverApi';
import { useLanguage } from '../../features/i18n/useLanguage';
import { ModalBackdrop } from '../../features/modal/ModalBackdrop';
import { parseApiError } from '../../services/apiError';
import { resolveLeaseDocumentUrl } from '../../services/leaseService';
import { formatLeaseDate } from '../../utils/leaseValidation';
import { formatCurrencyCompact } from '../../utils/rentLedgerUtils';
import { formatFloorLabel } from '../../utils/unitValidation';
import {
  getBedroomsLabel,
  getPublicUnitTypeLabel,
  isAvailable,
  showLeaseRules,
} from './discoverText';

interface RentApartmentModalProps {
  building: PublicBuilding;
  /** Apartments this tenant already asked for and has no answer on yet. */
  requestedUnitIds: ReadonlySet<string>;
  onClose: () => void;
}

const today = () => new Date().toISOString().slice(0, 10);

/** Pick an apartment in the building, read its details, then ask to rent it. */
export function RentApartmentModal({
  building,
  requestedUnitIds,
  onClose,
}: RentApartmentModalProps) {
  const { tx } = useLanguage();
  const detailsRef = useRef<HTMLDivElement>(null);
  const firstChoice = building.units.find(isAvailable) ?? building.units[0];
  const [unitId, setUnitId] = useState(firstChoice?.id);
  const unit = building.units.find((item) => item.id === unitId);

  function chooseUnit(id: string) {
    setUnitId(id);
    // On a phone the details sit under the list, out of sight.
    if (window.matchMedia('(max-width: 820px)').matches) {
      detailsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }

  return (
    <ModalBackdrop className="rent-backdrop" onClose={onClose}>
      <div
        className="rent-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="rent-modal-title"
      >
        <header className="rent-head">
          <div>
            <h2 id="rent-modal-title">
              <bdi>{building.name}</bdi>
            </h2>
            <p className="listing-place">
              <MapPin size={15} aria-hidden="true" />
              <span>
                {building.address}, {building.city}
              </span>
            </p>
          </div>
          <button
            type="button"
            className="rent-close"
            onClick={onClose}
            aria-label={tx('Close', 'إغلاق')}
          >
            <X size={20} aria-hidden="true" />
          </button>
        </header>

        {!unit ? (
          <p className="rent-empty">
            {tx(
              'No apartments have been added to this building yet.',
              'لم تُضف أي شقق إلى هذا المبنى بعد.'
            )}
          </p>
        ) : (
          <div className="rent-columns">
            <section className="rent-choices" aria-labelledby="rent-choose-title">
              <h3 id="rent-choose-title">{tx('Choose an apartment', 'اختر شقة')}</h3>
              <ul>
                {building.units.map((item) => (
                  <li key={item.id}>
                    <UnitChoice
                      unit={item}
                      selected={item.id === unit.id}
                      requested={requestedUnitIds.has(item.id)}
                      onChoose={() => chooseUnit(item.id)}
                    />
                  </li>
                ))}
              </ul>
              <LandlordContact building={building} />
            </section>

            <div className="rent-details" ref={detailsRef}>
              <UnitDetails unit={unit} />
              <RentAction
                key={unit.id}
                unit={unit}
                requested={requestedUnitIds.has(unit.id)}
              />
            </div>
          </div>
        )}
      </div>
    </ModalBackdrop>
  );
}

function UnitChoice({
  unit,
  selected,
  requested,
  onChoose,
}: {
  unit: PublicUnit;
  selected: boolean;
  requested: boolean;
  onChoose: () => void;
}) {
  const { isRtl, tx } = useLanguage();
  const available = isAvailable(unit);

  return (
    <button
      type="button"
      className={`rent-choice${selected ? ' is-selected' : ''}`}
      aria-pressed={selected}
      onClick={onChoose}
    >
      <span className="rent-choice-line">
        <strong>
          {tx('Unit', 'وحدة')} {unit.unit_number}
        </strong>
        <strong>{formatCurrencyCompact(unit.monthly_rent)}</strong>
      </span>
      <span className="rent-choice-line">
        <span>
          {getPublicUnitTypeLabel(unit.unit_type, isRtl)}
          {unit.size_m2 !== null && `, ${unit.size_m2} ${tx('m²', 'م²')}`}
        </span>
        <span className={available ? 'is-open' : undefined}>
          {requested
            ? tx('Requested', 'تم الطلب')
            : available
              ? tx('Available', 'متاحة')
              : tx('Not available', 'غير متاحة')}
        </span>
      </span>
    </button>
  );
}

function LandlordContact({ building }: { building: PublicBuilding }) {
  const { tx } = useLanguage();
  return (
    <div className="rent-landlord">
      <p>
        {tx('Landlord', 'المالك')}: <strong>{building.landlord_name}</strong>
      </p>
      <a href={`mailto:${building.landlord_email}`}>
        <Mail size={15} aria-hidden="true" />
        <bdi dir="ltr">{building.landlord_email}</bdi>
      </a>
      {building.landlord_phone && (
        <a href={`tel:${building.landlord_phone.replace(/\s/g, '')}`}>
          <Phone size={15} aria-hidden="true" />
          <bdi dir="ltr">{building.landlord_phone}</bdi>
        </a>
      )}
    </div>
  );
}

function UnitDetails({ unit }: { unit: PublicUnit }) {
  const { isRtl, tx } = useLanguage();
  const lease = unit.lease_preview;

  return (
    <>
      <div className="rent-title">
        <div>
          <h3>
            {tx('Unit', 'وحدة')} {unit.unit_number}
          </h3>
          <p>
            {[
              getPublicUnitTypeLabel(unit.unit_type, isRtl),
              formatFloorLabel(unit.floor, isRtl),
              getBedroomsLabel(unit.bedrooms, isRtl),
              unit.size_m2 !== null && `${unit.size_m2} ${tx('m²', 'م²')}`,
            ]
              .filter(Boolean)
              .join(tx(', ', '، '))}
          </p>
        </div>
      </div>

      {unit.description && (
        <p className="rent-description" dir="auto">
          {unit.description}
        </p>
      )}

      <dl className="rent-costs">
        <div>
          <dt>{tx('Rent each month', 'الإيجار الشهري')}</dt>
          <dd>{formatCurrencyCompact(unit.monthly_rent)}</dd>
        </div>
        <div>
          <dt>{tx('Deposit', 'التأمين')}</dt>
          <dd>{formatCurrencyCompact(lease.suggested_deposit)}</dd>
        </div>
        <div>
          <dt>{tx('Rent is due', 'موعد الدفع')}</dt>
          <dd>
            {tx(
              `Day ${lease.payment_due_day} of the month`,
              `اليوم ${lease.payment_due_day} من الشهر`
            )}
          </dd>
        </div>
      </dl>

      {(lease.rules || lease.document_url) && (
        <div className="rent-rules">
          <h4>{tx('Lease rules', 'شروط العقد')}</h4>
          {lease.rules && <p dir="auto">{showLeaseRules(lease.rules, isRtl)}</p>}
          {lease.document_url && (
            <a
              href={resolveLeaseDocumentUrl(lease.document_url)}
              target="_blank"
              rel="noreferrer"
            >
              <FileText size={16} aria-hidden="true" />
              <span>
                {tx('Read the lease document (PDF)', 'اقرأ وثيقة العقد (PDF)')}
              </span>
              <ExternalLink size={14} aria-hidden="true" />
            </a>
          )}
        </div>
      )}
    </>
  );
}

/** What this visitor can do next: ask to rent, sign in, or nothing right now. */
function RentAction({ unit, requested }: { unit: PublicUnit; requested: boolean }) {
  const { user } = useAuth();
  const { isRtl, tx } = useLanguage();

  if (!isAvailable(unit)) {
    const freeFrom = unit.lease_preview.current_lease_end_date;
    return (
      <p className="rent-note">
        {freeFrom
          ? tx(
              `This apartment is rented until ${formatLeaseDate(freeFrom, false)}.`,
              `هذه الشقة مؤجرة حتى ${formatLeaseDate(freeFrom, true)}.`
            )
          : tx(
              'This apartment is not available right now.',
              'هذه الشقة غير متاحة حالياً.'
            )}
      </p>
    );
  }

  if (requested) {
    return (
      <div className="rent-note is-ok">
        <CheckCircle2 size={20} aria-hidden="true" />
        <div>
          <strong>{tx('Your request was sent', 'تم إرسال طلبك')}</strong>
          <p>
            {tx(
              'If the landlord accepts, you will get the lease to review.',
              'إذا وافق المالك، فسيصلك العقد لمراجعته.'
            )}{' '}
            <Link to="/tenant">{tx('Follow it in your portal', 'تابعه في بوابتك')}</Link>
          </p>
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="rent-form">
        <p>
          {tx(
            'To ask for this apartment, sign in or create a free tenant account.',
            'لطلب هذه الشقة، سجّل الدخول أو أنشئ حساب مستأجر مجاناً.'
          )}
        </p>
        <div className="rent-form-actions">
          <Link to="/login" className="ui-button ui-button--primary">
            {tx('Sign in', 'تسجيل الدخول')}
          </Link>
          <Link to="/register?role=tenant" className="ui-button ui-button--secondary">
            {tx('Create an account', 'إنشاء حساب')}
          </Link>
        </div>
      </div>
    );
  }

  if (user.role !== 'tenant') {
    const role = getRoleName(user.role, isRtl).toLowerCase();
    return (
      <p className="rent-note">
        {tx(
          `Only tenants can ask to rent. You are signed in with a ${role} account.`,
          `طلب الإيجار متاح للمستأجرين فقط. أنت تستخدم حساب ${role}.`
        )}
      </p>
    );
  }

  return <RentRequestForm unit={unit} />;
}

function RentRequestForm({ unit }: { unit: PublicUnit }) {
  const { tx } = useLanguage();
  const queryClient = useQueryClient();
  const [startDate, setStartDate] = useState(today);
  const [note, setNote] = useState('');

  const request = useMutation({
    mutationFn: submitTenantRentalRequest,
    onSuccess: () => {
      toast.success(tx('Your request was sent.', 'تم إرسال طلبك.'));
      void queryClient.invalidateQueries({ queryKey: ['public-buildings'] });
      void queryClient.invalidateQueries({ queryKey: ['tenant', 'portal'] });
    },
  });

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    request.mutate({
      unitId: unit.id,
      startDate,
      tenantNote: note.trim() || undefined,
    });
  }

  return (
    <form className="rent-form" onSubmit={handleSubmit}>
      <h4>{tx('Ask to rent this apartment', 'اطلب استئجار هذه الشقة')}</h4>
      <label>
        <span>{tx('When do you want to move in?', 'متى تريد الانتقال؟')}</span>
        <input
          type="date"
          value={startDate}
          min={today()}
          onChange={(event) => setStartDate(event.target.value)}
          required
        />
      </label>
      <label>
        <span>{tx('Message to the landlord (optional)', 'رسالة إلى المالك (اختياري)')}</span>
        <textarea
          rows={2}
          dir="auto"
          value={note}
          onChange={(event) => setNote(event.target.value)}
        />
      </label>

      {request.isError && (
        <p className="rent-error" role="alert">
          {parseApiError(request.error).message}
        </p>
      )}

      <button
        type="submit"
        className="ui-button ui-button--primary ui-button--full"
        disabled={request.isPending}
      >
        {request.isPending
          ? tx('Sending request…', 'جارٍ إرسال الطلب…')
          : tx('Send request', 'إرسال الطلب')}
      </button>
      <p>
        {tx(
          'You are not committed yet. If the landlord accepts, they send you a lease to accept or deny.',
          'هذا الطلب لا يلزمك بشيء. إذا وافق المالك، فسيرسل إليك عقداً لتقبله أو ترفضه.'
        )}
      </p>
    </form>
  );
}
