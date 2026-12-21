/**
 * Reusable shimmer skeleton placeholders matching every Landlord Portal page layout
 * (KPI cards, Buildings grid, Units 8/4 split, Leases list + wizard, and Rent Ledger).
 */

interface SkeletonBlockProps {
  className?: string;
}

/** Single animated shimmer block; height/width controlled via CSS modifier classes. */
export function SkeletonBlock({ className = '' }: SkeletonBlockProps) {
  return <div className={`ll-skeleton ${className}`.trim()} aria-hidden="true" />;
}

/** Skeleton matching the Landlord Dashboard (KPI grid + 8/4 split + 6/6 split). */
export function DashboardSkeleton() {
  return (
    <div className="ll-skeleton-stack" aria-busy="true" aria-label="Loading dashboard">
      <section className="ll-dash-kpi-grid">
        {[1, 2, 3, 4].map((idx) => (
          <div key={idx} className="ll-surface-card ll-dash-kpi-card">
            <div className="ll-dash-kpi-top">
              <SkeletonBlock className="ll-sk-label" />
              <SkeletonBlock className="ll-sk-icon-sm" />
            </div>
            <SkeletonBlock className="ll-sk-value" />
            <SkeletonBlock className="ll-sk-sub" />
          </div>
        ))}
      </section>

      <section className="ll-row-split">
        <div className="ll-surface-card ll-col-8 ll-sk-panel">
          <SkeletonBlock className="ll-sk-heading" />
          <div className="ll-sk-rows">
            {[1, 2, 3, 4].map((row) => (
              <div key={row} className="ll-sk-row">
                <SkeletonBlock className="ll-sk-row-main" />
                <SkeletonBlock className="ll-sk-row-meta" />
              </div>
            ))}
          </div>
        </div>
        <div className="ll-surface-card ll-col-4 ll-sk-panel">
          <SkeletonBlock className="ll-sk-heading" />
          <div className="ll-sk-rows">
            {[1, 2, 3].map((row) => (
              <div key={row} className="ll-sk-row">
                <SkeletonBlock className="ll-sk-row-main" />
                <SkeletonBlock className="ll-sk-row-badge" />
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}

/** Skeleton matching the 3-column Buildings card grid + summary strip. */
export function BuildingsGridSkeleton() {
  return (
    <div className="ll-skeleton-stack" aria-busy="true" aria-label="Loading buildings">
      <section className="ll-summary-strip ll-summary-3">
        {[1, 2, 3].map((idx) => (
          <div key={idx} className="ll-surface-card ll-summary-card">
            <SkeletonBlock className="ll-sk-label" />
            <SkeletonBlock className="ll-sk-value" />
          </div>
        ))}
      </section>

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

            <div className="ll-building-meta ll-building-meta-3">
              {[1, 2, 3].map((item) => (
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
    </div>
  );
}

/** Skeleton for the rows inside the Units table when switching buildings or filters. */
export function UnitsTableRowsSkeleton() {
  return (
    <div className="ll-sk-table-body" aria-busy="true" aria-label="Loading units">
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
  return (
    <section
      className="ll-units-split"
      aria-busy="true"
      aria-label="Loading units workspace"
    >
      <div className="ll-surface-card ll-units-table-card">
        <div className="ll-units-toolbar">
          <SkeletonBlock className="ll-sk-heading" />
          <div className="ll-units-controls">
            <SkeletonBlock className="ll-sk-select" />
            <SkeletonBlock className="ll-sk-btn-lg" />
          </div>
        </div>
        <UnitsTableRowsSkeleton />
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

/** Skeleton matching the Leases summary strip, list table, and 3-step creation wizard. */
export function LeasesWorkspaceSkeleton() {
  return (
    <div className="ll-skeleton-stack" aria-busy="true" aria-label="Loading leases">
      <section className="ll-summary-strip ll-summary-4">
        {[1, 2, 3, 4].map((idx) => (
          <div key={idx} className="ll-surface-card ll-summary-card">
            <SkeletonBlock className="ll-sk-label" />
            <SkeletonBlock className="ll-sk-value" />
          </div>
        ))}
      </section>

      <section className="ll-surface-card ll-leases-list-card">
        <div className="ll-leases-list-head">
          <SkeletonBlock className="ll-sk-heading" />
          <div className="ll-seg-tabs">
            <SkeletonBlock className="ll-sk-pill-lg" />
            <SkeletonBlock className="ll-sk-pill-lg" />
          </div>
        </div>
        <UnitsTableRowsSkeleton />
      </section>

      <section className="ll-surface-card ll-wizard-card">
        <div className="ll-wizard-head">
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            <SkeletonBlock className="ll-sk-heading" />
            <SkeletonBlock className="ll-sk-sub" />
          </div>
          <div className="ll-stepper">
            <SkeletonBlock className="ll-sk-pill-lg" />
            <SkeletonBlock className="ll-sk-pill-lg" />
            <SkeletonBlock className="ll-sk-pill-lg" />
          </div>
        </div>
        <div className="ll-wizard-grid-2">
          <SkeletonBlock className="ll-sk-input" />
          <SkeletonBlock className="ll-sk-input" />
        </div>
      </section>
    </div>
  );
}

/** Skeleton matching the Rent Ledger KPI cards, filter card, and table rows. */
export function RentLedgerSkeleton() {
  return (
    <div className="ll-skeleton-stack" aria-busy="true" aria-label="Loading rent ledger">
      <section className="ll-ledger-top-grid">
        {[1, 2, 3].map((idx) => (
          <div key={idx} className="ll-surface-card ll-ledger-kpi-card">
            <SkeletonBlock className="ll-sk-label" />
            <SkeletonBlock className="ll-sk-value" />
          </div>
        ))}
        <div className="ll-surface-card ll-ledger-filter-card">
          <SkeletonBlock className="ll-sk-input" />
          <SkeletonBlock className="ll-sk-input" />
        </div>
      </section>

      <section className="ll-surface-card ll-ledger-table-card">
        <UnitsTableRowsSkeleton />
      </section>
    </div>
  );
}

/** Skeleton matching the Maintenance Pay KPI cards, filters, and rows. */
export function MaintenancePaySkeleton() {
  return (
    <div
      className="ll-skeleton-stack"
      aria-busy="true"
      aria-label="Loading maintenance payments"
    >
      <section className="ll-summary-strip ll-summary-3">
        {[1, 2, 3].map((idx) => (
          <div key={idx} className="ll-surface-card ll-summary-card">
            <SkeletonBlock className="ll-sk-label" />
            <SkeletonBlock className="ll-sk-value" />
            <SkeletonBlock className="ll-sk-sub" />
          </div>
        ))}
      </section>

      <section className="ll-surface-card ll-mpay-filter-bar">
        <SkeletonBlock className="ll-sk-input" />
        <SkeletonBlock className="ll-sk-input" />
        <SkeletonBlock className="ll-sk-input" />
      </section>

      <section className="ll-surface-card ll-ledger-table-card">
        <UnitsTableRowsSkeleton />
      </section>
    </div>
  );
}

/** Skeleton matching the Financial Report KPIs, charts, ratio panels, and table. */
export function FinancialReportSkeleton() {
  return (
    <div
      className="ll-skeleton-stack"
      aria-busy="true"
      aria-label="Loading financial report"
    >
      <section className="ll-dash-kpi-grid">
        {[1, 2, 3, 4].map((idx) => (
          <div key={idx} className="ll-surface-card ll-dash-kpi-card">
            <div className="ll-dash-kpi-top">
              <SkeletonBlock className="ll-sk-label" />
              <SkeletonBlock className="ll-sk-icon-sm" />
            </div>
            <SkeletonBlock className="ll-sk-value" />
            <SkeletonBlock className="ll-sk-sub" />
          </div>
        ))}
      </section>

      <section className="ll-row-split">
        <div className="ll-surface-card ll-col-8 ll-sk-panel">
          <SkeletonBlock className="ll-sk-heading" />
          <SkeletonBlock className="ll-sk-chart" />
        </div>
        <div className="ll-surface-card ll-col-4 ll-sk-panel">
          <SkeletonBlock className="ll-sk-heading" />
          <SkeletonBlock className="ll-sk-chart" />
        </div>
      </section>

      <section className="ll-surface-card ll-ledger-table-card">
        <UnitsTableRowsSkeleton />
      </section>
    </div>
  );
}
