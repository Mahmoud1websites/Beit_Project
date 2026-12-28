import { Home, PanelLeftClose, PanelLeftOpen } from 'lucide-react';
import { Link, NavLink } from 'react-router-dom';
import { LANDLORD_NAV_GROUPS } from '../../assets/landlordLayoutData';
import { useLanguage } from '../../features/i18n/useLanguage';
import type { LandlordNavId, LandlordNavItem } from '../../types/landlord';
import { LandlordIcon } from './LandlordIcon';

interface LandlordSidebarProps {
  collapsed: boolean;
  counts: Partial<Record<LandlordNavId, number>>;
  onNavigate: () => void;
  onToggleCollapse: () => void;
}

export function LandlordSidebar({
  collapsed,
  counts,
  onNavigate,
  onToggleCollapse,
}: LandlordSidebarProps) {
  const { isRtl, tx } = useLanguage();

  const renderItem = (item: LandlordNavItem) => {
    const label = tx(item.label, item.labelAr);
    const count = counts[item.id] ?? 0;
    return (
      <NavLink
        key={item.id}
        to={item.route}
        end
        className={({ isActive }) => `ll-nav-item${isActive ? ' is-active' : ''}`}
        onClick={onNavigate}
        title={collapsed ? label : undefined}
      >
        <LandlordIcon name={item.icon} className="ll-nav-icon" />
        <span className="ll-nav-label">{label}</span>
        {count > 0 && (
          <span className="ll-nav-badge" title={tx('Waiting for you', 'بانتظارك')}>
            {count}
          </span>
        )}
      </NavLink>
    );
  };

  return (
    <aside className="ll-sidebar" aria-label={tx('Landlord menu', 'قائمة المالك')}>
      <div className="ll-sidebar-head">
        <Link to="/landlord" className="ll-brand-name" onClick={onNavigate}>
          {tx('Beit', 'بيت')}
        </Link>
        <button
          type="button"
          className="ll-collapse-btn"
          onClick={onToggleCollapse}
          aria-label={
            collapsed ? tx('Show the full menu', 'توسيع القائمة') : tx('Shrink the menu', 'تصغير القائمة')
          }
        >
          {collapsed ? (
            <PanelLeftOpen size={18} strokeWidth={1.75} aria-hidden="true" />
          ) : (
            <PanelLeftClose size={18} strokeWidth={1.75} aria-hidden="true" />
          )}
        </button>
      </div>

      <nav className="ll-nav">
        {LANDLORD_NAV_GROUPS.map((group) => (
          <div key={group.label ?? 'top'} className="ll-nav-group">
            {group.label && (
              <h2 className="ll-nav-heading">{isRtl ? group.labelAr : group.label}</h2>
            )}
            {group.items.map(renderItem)}
          </div>
        ))}
      </nav>

      <div className="ll-sidebar-foot">
        <Link
          to="/"
          className="ll-nav-item"
          title={collapsed ? tx('Back to website', 'العودة إلى الموقع') : undefined}
        >
          <Home className="ll-nav-icon" size={20} strokeWidth={1.75} aria-hidden="true" />
          <span className="ll-nav-label">{tx('Back to website', 'العودة إلى الموقع')}</span>
        </Link>
      </div>
    </aside>
  );
}
