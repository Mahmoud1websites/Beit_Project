import { Bell, ChevronDown, LogOut, Menu, Search, X } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../features/auth/useAuth';

interface LandlordTopBarProps {
  isRtl: boolean;
  searchQuery: string;
  onSearchChange: (value: string) => void;
  onOpenMobileMenu: () => void;
  onToggleLanguage: (rtl: boolean) => void;
}

/** Sticky top bar with live workspace search, EN/AR switch, and account summary. */
export function LandlordTopBar({
  isRtl,
  searchQuery,
  onSearchChange,
  onOpenMobileMenu,
  onToggleLanguage,
}: LandlordTopBarProps) {
  const navigate = useNavigate();
  const { user, logout } = useAuth();
  const profileName = user?.full_name || user?.email || 'Landlord';
  const initials =
    user?.full_name
      ?.split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0])
      .join('')
      .toUpperCase() || 'L';

  const handleSignOut = async () => {
    await logout();
    navigate('/', { replace: true });
  };

  return (
    <header className="ll-topbar">
      <div className="ll-topbar-start">
        <button
          type="button"
          className="ll-mobile-menu-btn"
          onClick={onOpenMobileMenu}
          aria-label={isRtl ? 'فتح القائمة' : 'Open navigation menu'}
        >
          <Menu size={20} strokeWidth={1.75} aria-hidden="true" />
        </button>

        <label className="ll-search-shell">
          <Search
            className="ll-search-icon"
            size={17}
            strokeWidth={1.75}
            aria-hidden="true"
          />
          <input
            type="search"
            className={`ll-search-input${searchQuery ? ' has-clear' : ''}`}
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder={
              isRtl
                ? 'ابحث عن مبنى أو وحدة أو مستأجر...'
                : 'Filter buildings, units, tenants, or leases...'
            }
          />
          {searchQuery ? (
            <button
              type="button"
              className="ll-search-clear"
              onClick={() => onSearchChange('')}
              aria-label={isRtl ? 'مسح البحث' : 'Clear search'}
            >
              <X size={14} strokeWidth={2} aria-hidden="true" />
            </button>
          ) : null}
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

        <button
          type="button"
          className="ll-icon-btn"
          onClick={() => navigate('/landlord/rent-ledger')}
          aria-label={isRtl ? 'سجل الإيجارات' : 'Rent Ledger alerts'}
          title={isRtl ? 'الانتقال إلى سجل الإيجارات' : 'View Rent Ledger'}
        >
          <Bell size={18} strokeWidth={1.75} aria-hidden="true" />
        </button>

        <button
          type="button"
          className="ll-profile-pill"
          onClick={() => navigate('/landlord/settings')}
          aria-label={isRtl ? 'إعدادات الحساب' : 'Account settings'}
        >
          <span className="ll-avatar" aria-hidden="true">
            {initials}
          </span>
          <div className="ll-profile-text">
            <span className="ll-profile-name">{profileName}</span>
            <span className="ll-profile-sub">{user?.email}</span>
          </div>
          <ChevronDown
            className="ll-profile-chev"
            size={16}
            strokeWidth={1.75}
            aria-hidden="true"
          />
        </button>
        <button
          type="button"
          className="ll-signout-btn"
          onClick={() => void handleSignOut()}
          aria-label={isRtl ? 'تسجيل الخروج' : 'Sign out'}
          title={isRtl ? 'تسجيل الخروج' : 'Sign out'}
        >
          <LogOut size={16} strokeWidth={1.75} aria-hidden="true" />
          <span>{isRtl ? 'تسجيل الخروج' : 'Sign out'}</span>
        </button>
      </div>
    </header>
  );
}
