import type { ReactNode } from 'react';
import { useLanguage } from '../../features/i18n/useLanguage';
import type { StatusInfo } from './tenantStatus';

export function PageTitle({
  title,
  description,
  action,
}: {
  title: string;
  description: string;
  action?: ReactNode;
}) {
  return (
    <header className="tenant-title">
      <div>
        <h1>{title}</h1>
        <p>{description}</p>
      </div>
      {action}
    </header>
  );
}

export function Status({ label, tone }: StatusInfo) {
  return <span className={`tenant-status is-${tone}`}>{label}</span>;
}

export function Fact({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div>
      <dt>{label}</dt>
      <dd>{children}</dd>
    </div>
  );
}

export function EmptyMessage({
  title,
  children,
  action,
}: {
  title: string;
  children?: ReactNode;
  action?: ReactNode;
}) {
  return (
    <div className="tenant-empty">
      <h2>{title}</h2>
      {children && <p>{children}</p>}
      {action}
    </div>
  );
}

export function LoadError({
  message,
  onRetry,
}: {
  message: string;
  onRetry: () => void;
}) {
  const { tx } = useLanguage();
  return (
    <div className="tenant-error" role="alert">
      <span>{message}</span>
      <button type="button" className="ui-button ui-button--secondary" onClick={onRetry}>
        {tx('Try again', 'حاول مرة أخرى')}
      </button>
    </div>
  );
}
