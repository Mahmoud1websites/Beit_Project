/** Shimmer placeholders that match the layout of each landlord page. */

import type { ReactNode } from 'react';
import { useLanguage } from '../../features/i18n/useLanguage';

interface SkeletonBlockProps {
  className?: string;
}

/** Single animated shimmer block; height/width controlled via CSS modifier classes. */
export function SkeletonBlock({ className = '' }: SkeletonBlockProps) {
  return <div className={`ll-skeleton ${className}`.trim()} aria-hidden="true" />;
}

/** Tells screen readers what is loading, in the reader's language. */
function Loading({
  label: [english, arabic],
  children,
}: {
  label: [english: string, arabic: string];
  children: ReactNode;
}) {
  const { tx } = useLanguage();
  return (
    <div className="ll-skeleton-stack" role="status" aria-label={tx(english, arabic)}>
      {children}
    </div>
  );
}

function RowsSkeleton() {
  return (
    <div className="ll-sk-rows">
      {[1, 2, 3].map((row) => (
        <div key={row} className="ll-sk-row">
          <SkeletonBlock className="ll-sk-row-main" />
          <SkeletonBlock className="ll-sk-row-meta" />
        </div>
      ))}
    </div>
  );
}

function TotalsSkeleton({ count }: { count: 3 | 4 }) {
  return (
    <div className={`ll-summary-strip ll-summary-${count}`}>
      {Array.from({ length: count }, (_, idx) => (
        <div key={idx} className="ll-surface-card ll-ledger-kpi-card">
          <SkeletonBlock className="ll-sk-label" />
          <SkeletonBlock className="ll-sk-value" />
          <SkeletonBlock className="ll-sk-sub" />
        </div>
      ))}
    </div>
  );
}

function TableCardSkeleton() {
  return (
    <div className="ll-surface-card ll-ledger-table-card">
      <TableRows />
    </div>
  );
}

/** Skeleton matching the landlord dashboard (task list, then rent and units side by side). */
export function DashboardSkeleton() {
  return (
    <Loading label={['Loading your dashboard', 'جارٍ تحميل لوحتك']}>
      <SkeletonBlock className="ll-sk-heading" />
      <div className="ll-surface-card ll-sk-panel">
        <RowsSkeleton />
      </div>
      <div className="ll-dash-columns">
        {[1, 2].map((card) => (
          <div key={card} className="ll-surface-card ll-sk-panel">
            <SkeletonBlock className="ll-sk-heading" />
            <RowsSkeleton />
          </div>
        ))}
      </div>
    </Loading>
  );
}

/** Skeleton matching the 3-column Buildings card grid. */
export function BuildingsGridSkeleton() {
  return (
    <Loading label={['Loading your buildings', 'جارٍ تحميل المباني']}>
      <section className="ll-buildings-grid">
        {[1, 2, 3].map((card) => (
          <article key={card} className="ll-surface-card ll-building-card">
            <div className="ll-building-card-head">
              <div className="ll-building-title-group" style={{ flex: 1 }}>
                <SkeletonBlock className="ll-sk-icon" />
                <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 8 }}>
                  <SkeletonBlock className="ll-sk-title" />
                  <SkeletonBlock className="ll-sk-sub" />
                </div>
              </div>
              <SkeletonBlock className="ll-sk-pill" />
            </div>

            <div className="ll-building-meta">
              {[1, 2].map((item) => (
                <div key={item} className="ll-meta-item">
                  <SkeletonBlock className="ll-sk-label" />
                  <SkeletonBlock className="ll-sk-short-val" />
                </div>
              ))}
            </div>

            <div className="ll-building-actions">
              <SkeletonBlock className="ll-sk-btn-lg" />
              <div className="ll-building-actions-right">
                <SkeletonBlock className="ll-sk-btn" />
                <SkeletonBlock className="ll-sk-btn" />
              </div>
            </div>
          </article>
        ))}
      </section>
    </Loading>
  );
}

/** Rows inside a list or table card while its data loads. */
export function UnitsTableRowsSkeleton() {
  return (
    <Loading label={['Loading', 'جارٍ التحميل']}>
      <TableRows />
    </Loading>
  );
}

function TableRows() {
  return (
    <div className="ll-sk-table-body">
      {[1, 2, 3, 4].map((row) => (
        <div key={row} className="ll-sk-table-row">
          <SkeletonBlock className="ll-sk-col-md" />
          <SkeletonBlock className="ll-sk-col-lg" />
          <SkeletonBlock className="ll-sk-col-sm" />
          <SkeletonBlock className="ll-sk-pill" />
        </div>
      ))}
    </div>
  );
}

/** Full 8/4 split skeleton for initial Units page load (buildings + units + inspector). */
export function UnitsWorkspaceSkeleton() {
  const { tx } = useLanguage();
  return (
    <section
      className="ll-units-split"
      aria-busy="true"
      aria-label={tx('Loading your units', 'جارٍ تحميل الوحدات')}
    >
      <div className="ll-surface-card ll-units-table-card">
        <div className="ll-units-toolbar">
          <SkeletonBlock className="ll-sk-heading" />
          <div className="ll-units-controls">
            <SkeletonBlock className="ll-sk-select" />
            <SkeletonBlock className="ll-sk-btn-lg" />
          </div>
        </div>
        <TableRows />
      </div>

      <aside className="ll-surface-card ll-unit-details-card">
        <div className="ll-unit-details-head">
          <SkeletonBlock className="ll-sk-title" />
          <SkeletonBlock className="ll-sk-pill" />
        </div>
        <div className="ll-unit-dl">
          {[1, 2, 3, 4].map((item) => (
            <div key={item} className="ll-unit-dl-item">
              <SkeletonBlock className="ll-sk-label" />
              <SkeletonBlock className="ll-sk-short-val" />
            </div>
          ))}
        </div>
        <SkeletonBlock className="ll-sk-block-tall" />
      </aside>
    </section>
  );
}

/** Skeleton matching the leases tabs and list. */
export function LeasesWorkspaceSkeleton() {
  return (
    <Loading label={['Loading your leases', 'جارٍ تحميل العقود']}>
      <section className="ll-surface-card ll-leases-list-card">
        <SkeletonBlock className="ll-sk-select" />
        <TableRows />
      </section>
    </Loading>
  );
}

/** Skeleton matching the rent payment totals and table. */
export function RentLedgerSkeleton() {
  return (
    <Loading label={['Loading rent payments', 'جارٍ تحميل مدفوعات الإيجار']}>
      <SkeletonBlock className="ll-sk-select" />
      <TotalsSkeleton count={3} />
      <TableCardSkeleton />
    </Loading>
  );
}

/** Skeleton matching the repair payment totals and table. */
export function MaintenancePaySkeleton() {
  return (
    <Loading label={['Loading repair payments', 'جارٍ تحميل مدفوعات الإصلاح']}>
      <SkeletonBlock className="ll-sk-select" />
      <TotalsSkeleton count={3} />
      <TableCardSkeleton />
    </Loading>
  );
}

/** Skeleton matching the financial report totals, chart and table. */
export function FinancialReportSkeleton() {
  return (
    <Loading label={['Loading the report', 'جارٍ تحميل التقرير']}>
      <TotalsSkeleton count={4} />
      <div className="ll-surface-card ll-sk-panel">
        <SkeletonBlock className="ll-sk-heading" />
        <SkeletonBlock className="ll-sk-chart" />
      </div>
      <TableCardSkeleton />
    </Loading>
  );
}

/** Skeleton matching the rental request cards. */
export function RequestCardsSkeleton({ isRtl }: { isRtl: boolean }) {
  return (
    <div
      className="ll-skeleton-stack"
      role="status"
      aria-label={isRtl ? 'جارٍ تحميل الطلبات' : 'Loading rental requests'}
    >
      {[1, 2, 3].map((idx) => (
        <div key={idx} className="ll-surface-card ll-rental-request">
          <div className="ll-rental-request-head">
            <SkeletonBlock className="ll-sk-heading" />
            <SkeletonBlock className="ll-sk-pill-lg" />
          </div>
          <div className="ll-rental-request-details">
            {[1, 2, 3, 4].map((cell) => (
              <SkeletonBlock key={cell} className="ll-sk-input" />
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}
