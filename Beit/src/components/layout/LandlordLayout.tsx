import { useState } from 'react';
import { Outlet, useLocation, useNavigate } from 'react-router-dom';
import { LANDLORD_NAV_ITEMS } from '../../assets/landlordLayoutData';
import type { LandlordNavId, LandlordOutletContext } from '../../types/landlord';
import { LandlordSidebar } from './LandlordSidebar';
import { LandlordTopBar } from './LandlordTopBar';

export function LandlordLayout() {
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [isRtl, setIsRtl] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const location = useLocation();
  const navigate = useNavigate();

  const currentItem =
    LANDLORD_NAV_ITEMS.find((item) => item.route === location.pathname) ??
    LANDLORD_NAV_ITEMS[0];

  const handleSelectNav = (id: LandlordNavId) => {
    const target = LANDLORD_NAV_ITEMS.find((item) => item.id === id);
    if (target) {
      navigate(target.route);
    }
    setSearchQuery('');
    setMobileOpen(false);
  };

  const shellClass = [
    'll-shell',
    collapsed ? 'is-collapsed' : '',
    mobileOpen ? 'is-mobile-open' : '',
  ]
    .filter(Boolean)
    .join(' ');

  const outletContext: LandlordOutletContext = { isRtl, searchQuery };

  return (
    <div className={shellClass} dir={isRtl ? 'rtl' : 'ltr'}>
      <div
        className="ll-backdrop"
        onClick={() => setMobileOpen(false)}
        aria-hidden="true"
      />

      <LandlordSidebar
        activeId={currentItem.id}
        collapsed={collapsed}
        isRtl={isRtl}
        onSelect={handleSelectNav}
        onToggleCollapse={() => setCollapsed((prev) => !prev)}
      />

      <div className="ll-workspace">
        <LandlordTopBar
          isRtl={isRtl}
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          onOpenMobileMenu={() => setMobileOpen(true)}
          onToggleLanguage={setIsRtl}
        />
        <main className="ll-main">
          <Outlet context={outletContext} />
        </main>
      </div>
    </div>
  );
}
