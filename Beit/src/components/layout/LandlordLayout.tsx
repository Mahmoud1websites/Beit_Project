import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { useLanguage } from '../../features/i18n/useLanguage';
import { fetchLandlordTickets } from '../../services/landlordTicketService';
import { fetchLandlordRentalRequests } from '../../services/rentalRequestService';
import type { LandlordNavId, LandlordOutletContext } from '../../types/landlord';
import { LandlordSidebar } from './LandlordSidebar';
import { LandlordTopBar } from './LandlordTopBar';

/** How many things wait for the landlord on a page, shown beside its name in the menu. */
async function fetchMenuCounts(): Promise<Partial<Record<LandlordNavId, number>>> {
  const [requests, tickets] = await Promise.all([
    fetchLandlordRentalRequests(),
    fetchLandlordTickets(),
  ]);
  return {
    'rental-requests': requests.filter((request) => request.status === 'pending').length,
    tickets: tickets.filter(
      (ticket) => ticket.status === 'open' || ticket.status === 'reopened'
    ).length,
  };
}

export function LandlordLayout() {
  const { isRtl } = useLanguage();
  const { pathname } = useLocation();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [search, setSearch] = useState({ pathname, text: '' });

  // The search belongs to the page it was typed on.
  const searchQuery = search.pathname === pathname ? search.text : '';

  // The path is part of the key so the numbers are checked again on every page.
  const countsQuery = useQuery({
    queryKey: ['landlord', 'menu-counts', pathname],
    queryFn: fetchMenuCounts,
    placeholderData: keepPreviousData,
  });

  useEffect(() => {
    window.scrollTo({ top: 0 });
  }, [pathname]);

  const shellClass = [
    'll-shell',
    collapsed ? 'is-collapsed' : '',
    mobileOpen ? 'is-mobile-open' : '',
  ]
    .filter(Boolean)
    .join(' ');

  const outletContext: LandlordOutletContext = { isRtl, searchQuery };

  return (
    <div className={shellClass}>
      <div
        className="ll-backdrop"
        onClick={() => setMobileOpen(false)}
        aria-hidden="true"
      />

      <LandlordSidebar
        collapsed={collapsed}
        counts={countsQuery.data ?? {}}
        onNavigate={() => setMobileOpen(false)}
        onToggleCollapse={() => setCollapsed((prev) => !prev)}
      />

      <div className="ll-workspace">
        <LandlordTopBar
          searchQuery={searchQuery}
          onSearchChange={(text) => setSearch({ pathname, text })}
          onOpenMobileMenu={() => setMobileOpen(true)}
        />
        <main className="ll-main">
          <Outlet context={outletContext} />
        </main>
      </div>
    </div>
  );
}
