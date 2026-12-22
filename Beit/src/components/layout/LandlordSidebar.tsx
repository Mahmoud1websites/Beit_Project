import { PanelLeftClose, PanelLeftOpen } from 'lucide-react';
import { LANDLORD_NAV_ITEMS } from '../../assets/landlordLayoutData';
import type { LandlordNavId } from '../../types/landlord';
import { LandlordIcon } from './LandlordIcon';

interface LandlordSidebarProps {
  activeId: LandlordNavId;
  collapsed: boolean;
  isRtl: boolean;
  onSelect: (id: LandlordNavId) => void;
  onToggleCollapse: () => void;
}

export function LandlordSidebar({
  activeId,
  collapsed,
  isRtl,
  onSelect,
  onToggleCollapse,
}: LandlordSidebarProps) {
  const mainItems = LANDLORD_NAV_ITEMS.filter((item) => item.section === 'main');
  const footerItems = LANDLORD_NAV_ITEMS.filter((item) => item.section === 'footer');

  return (
    <aside className="ll-sidebar" aria-label={isRtl ? 'قائمة المالك' : 'Landlord navigation'}>
      <div className="ll-sidebar-head">
        <div className="ll-brand">
          <span className="ll-brand-mark" aria-hidden="true">
            B
          </span>
          <div className="ll-brand-meta">
            <span className="ll-brand-name">BEIT</span>
            <span className="ll-role-tag">
              {isRtl ? 'بوابة المالك' : 'Landlord Portal'}
            </span>
          </div>
        </div>

        <button
          type="button"
          className="ll-collapse-btn"
          onClick={onToggleCollapse}
          aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
        >
          {collapsed ? (
            <PanelLeftOpen size={18} strokeWidth={1.75} aria-hidden="true" />
          ) : (
            <PanelLeftClose size={18} strokeWidth={1.75} aria-hidden="true" />
          )}
        </button>
      </div>

      <nav className="ll-nav">
        {mainItems.map((item) => {
          const isActive = item.id === activeId;
          const label = isRtl ? item.labelAr : item.label;
          return (
            <button
              key={item.id}
              type="button"
              className={`ll-nav-item${isActive ? ' is-active' : ''}`}
              onClick={() => onSelect(item.id)}
              title={collapsed ? label : undefined}
              aria-current={isActive ? 'page' : undefined}
            >
              <LandlordIcon name={item.icon} className="ll-nav-icon" />
              <span className="ll-nav-label">{label}</span>
              {typeof item.badge === 'number' && (
                <span className="ll-nav-badge">{item.badge}</span>
              )}
            </button>
          );
        })}
      </nav>

      <div className="ll-sidebar-foot">
        {footerItems.map((item) => {
          const isActive = item.id === activeId;
          const label = isRtl ? item.labelAr : item.label;
          return (
            <button
              key={item.id}
              type="button"
              className={`ll-nav-item${isActive ? ' is-active' : ''}`}
              onClick={() => onSelect(item.id)}
              title={collapsed ? label : undefined}
              aria-current={isActive ? 'page' : undefined}
            >
              <LandlordIcon name={item.icon} className="ll-nav-icon" />
              <span className="ll-nav-label">{label}</span>
            </button>
          );
        })}
      </div>
    </aside>
  );
}
