import { type ReactNode, useState } from 'react';
import type { LandlordNavId } from '../../types/landlord';
import { LandlordSidebar } from './LandlordSidebar';
import { LandlordTopBar } from './LandlordTopBar';

interface LandlordLayoutProps {
  activeNav: LandlordNavId;
  onSelectNav: (id: LandlordNavId) => void;
  children: ReactNode;
}

export function LandlordLayout({
  activeNav,
  onSelectNav,
  children,
}: LandlordLayoutProps) {
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [isRtl, setIsRtl] = useState(false);

  const handleSelectNav = (id: LandlordNavId) => {
    onSelectNav(id);
    setMobileOpen(false);
  };

  const shellClass = [
    'll-shell',
    collapsed ? 'is-collapsed' : '',
    mobileOpen ? 'is-mobile-open' : '',
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <div className={shellClass} dir={isRtl ? 'rtl' : 'ltr'}>
      <div
        className="ll-backdrop"
        onClick={() => setMobileOpen(false)}
        aria-hidden="true"
      />

      <LandlordSidebar
        activeId={activeNav}
        collapsed={collapsed}
        isRtl={isRtl}
        onSelect={handleSelectNav}
        onToggleCollapse={() => setCollapsed((prev) => !prev)}
      />

      <div className="ll-workspace">
        <LandlordTopBar
          isRtl={isRtl}
          onOpenMobileMenu={() => setMobileOpen(true)}
          onToggleLanguage={setIsRtl}
        />
        <main className="ll-main">{children}</main>
      </div>
    </div>
  );
}
