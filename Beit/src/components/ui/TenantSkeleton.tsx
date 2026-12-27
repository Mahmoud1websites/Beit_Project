import { SkeletonBlock } from './LandlordSkeleton';

interface TenantCardsSkeletonProps {
  label: string;
  count?: number;
}

/** Placeholder cards for every list in the tenant portal. */
export function TenantCardsSkeleton({ label, count = 2 }: TenantCardsSkeletonProps) {
  return (
    <div className="ll-skeleton-stack" role="status" aria-label={label}>
      {Array.from({ length: count }, (_, index) => (
        <div key={index} className="tenant-card">
          <div className="tenant-card-head">
            <SkeletonBlock className="ll-sk-heading" />
            <SkeletonBlock className="ll-sk-pill" />
          </div>
          <SkeletonBlock className="ll-sk-sub" />
          <SkeletonBlock className="ll-sk-sub" />
        </div>
      ))}
    </div>
  );
}
