import { LogOut, Menu, Search, X } from 'lucide-react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../features/auth/useAuth';
import { useLanguage } from '../../features/i18n/useLanguage';
import { LanguageSwitch } from '../common/LanguageSwitch';

interface LandlordTopBarProps {
  searchQuery: string;
  onSearchChange: (value: string) => void;
  onOpenMobileMenu: () => void;
}

/** What the search looks through on each page. Pages that are not here have no search. */
const SEARCH_HINTS: Record<string, readonly [english: string, arabic: string]> = {
  '/landlord/buildings': ['Search by building name or city', 'ابحث باسم المبنى أو المدينة'],
  '/landlord/units': ['Search by unit, building or tenant', 'ابحث بالوحدة أو المبنى أو المستأجر'],
  '/landlord/rental-requests': ['Search by tenant or building', 'ابحث بالمستأجر أو المبنى'],
  '/landlord/leases': ['Search by tenant or building', 'ابحث بالمستأجر أو المبنى'],
  '/landlord/rent-ledger': ['Search by tenant or building', 'ابحث بالمستأجر أو المبنى'],
  '/landlord/maintenance-pay': ['Search by repair, tenant or technician', 'ابحث بالإصلاح أو المستأجر أو الفني'],
  '/landlord/tickets': ['Search by problem, tenant or technician', 'ابحث بالمشكلة أو المستأجر أو الفني'],
  '/landlord/technicians': ['Search by name, email or phone', 'ابحث بالاسم أو البريد أو الهاتف'],
  '/landlord/financial-report': ['Search by building or city', 'ابحث بالمبنى أو المدينة'],
};

/** Search for the open page, the language switch and the signed-in account. */
export function LandlordTopBar({
  searchQuery,
  onSearchChange,
  onOpenMobileMenu,
}: LandlordTopBarProps) {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const { user, logout } = useAuth();
  const { tx } = useLanguage();
  const hint = SEARCH_HINTS[pathname];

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
          aria-label={tx('Open the menu', 'فتح القائمة')}
        >
          <Menu size={20} strokeWidth={1.75} aria-hidden="true" />
        </button>

        {hint && (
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
              onChange={(event) => onSearchChange(event.target.value)}
              placeholder={tx(...hint)}
              aria-label={tx('Search this page', 'ابحث في هذه الصفحة')}
            />
            {searchQuery ? (
              <button
                type="button"
                className="ll-search-clear"
                onClick={() => onSearchChange('')}
                aria-label={tx('Clear search', 'مسح البحث')}
              >
                <X size={14} strokeWidth={2} aria-hidden="true" />
              </button>
            ) : null}
          </label>
        )}
      </div>

      <div className="ll-topbar-end">
        <span className="ll-profile-name">
          <bdi>{user?.full_name || user?.email}</bdi>
        </span>
        <LanguageSwitch />
        <button
          type="button"
          className="ll-signout-btn"
          onClick={() => void handleSignOut()}
          title={tx('Sign out', 'تسجيل الخروج')}
          aria-label={tx('Sign out', 'تسجيل الخروج')}
        >
          <LogOut size={17} strokeWidth={1.75} aria-hidden="true" />
          <span>{tx('Sign out', 'تسجيل الخروج')}</span>
        </button>
      </div>
    </header>
  );
}
