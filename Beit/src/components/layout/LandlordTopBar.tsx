import { Bell, ChevronDown, Menu, Search } from 'lucide-react';

interface LandlordTopBarProps {
  isRtl: boolean;
  onOpenMobileMenu: () => void;
  onToggleLanguage: (rtl: boolean) => void;
}

export function LandlordTopBar({
  isRtl,
  onOpenMobileMenu,
  onToggleLanguage,
}: LandlordTopBarProps) {
  return (
    <header className="ll-topbar">
      <div className="ll-topbar-start">
        <button
          type="button"
          className="ll-mobile-menu-btn"
          onClick={onOpenMobileMenu}
          aria-label="Open navigation menu"
        >
          <Menu size={20} strokeWidth={1.75} aria-hidden="true" />
        </button>

        <label className="ll-search-shell">
          <Search className="ll-search-icon" size={17} strokeWidth={1.75} aria-hidden="true" />
          <input
            type="search"
            className="ll-search-input"
            placeholder={
              isRtl
                ? 'ابحث عن مبنى أو مستأجر أو طلب صيانة...'
                : 'Search buildings, units, tenants, or tickets...'
            }
            readOnly
          />
        </label>
      </div>

      <div className="ll-topbar-end">
        <div className="ll-lang-switch" role="group" aria-label="Language switcher">
          <button
            type="button"
            className={`ll-lang-btn${!isRtl ? ' is-active' : ''}`}
            onClick={() => onToggleLanguage(false)}
          >
            EN
          </button>
          <button
            type="button"
            className={`ll-lang-btn${isRtl ? ' is-active' : ''}`}
            onClick={() => onToggleLanguage(true)}
          >
            العربية
          </button>
        </div>

        <button type="button" className="ll-icon-btn" aria-label="Notifications">
          <Bell size={18} strokeWidth={1.75} aria-hidden="true" />
          <span className="ll-notif-count">4</span>
        </button>

        <button type="button" className="ll-profile-pill" aria-label="Account menu">
          <span className="ll-avatar" aria-hidden="true">
            {isRtl ? 'رم' : 'RM'}
          </span>
          <div className="ll-profile-text">
            <span className="ll-profile-name">
              {isRtl ? 'رامي منصور' : 'Rami Mansour'}
            </span>
            <span className="ll-profile-sub">
              {isRtl ? 'بيروت · USD' : 'Beirut · USD'}
            </span>
          </div>
          <ChevronDown className="ll-profile-chev" size={16} strokeWidth={1.75} aria-hidden="true" />
        </button>
      </div>
    </header>
  );
}
