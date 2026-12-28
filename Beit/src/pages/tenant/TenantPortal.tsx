import { useEffect } from 'react';
import type { ComponentType } from 'react';
import { ArrowLeft, FileText, Home, Inbox, LogOut, Search, Wallet, Wrench } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { LanguageSwitch } from '../../components/common/LanguageSwitch';
import { useAuth } from '../../features/auth/useAuth';
import { useLanguage } from '../../features/i18n/useLanguage';
import '../../styles/tenant.css';
import TenantLeases from './TenantLeases';
import TenantMaintenanceTickets from './TenantMaintenanceTickets';
import TenantOverview from './TenantOverview';
import TenantPaymentsPanel from './TenantPaymentsPanel';
import TenantRequests from './TenantRequests';

type PortalPage = {
  hash: string;
  icon: LucideIcon;
  name: readonly [english: string, arabic: string];
  Page: ComponentType;
};

const PAGES: readonly PortalPage[] = [
  { hash: '', icon: Home, name: ['Home', 'الرئيسية'], Page: TenantOverview },
  { hash: '#requests', icon: Inbox, name: ['Requests', 'الطلبات'], Page: TenantRequests },
  { hash: '#my-leases', icon: FileText, name: ['Leases', 'العقود'], Page: TenantLeases },
  { hash: '#payments', icon: Wallet, name: ['Payments', 'المدفوعات'], Page: TenantPaymentsPanel },
  {
    hash: '#maintenance-tickets',
    icon: Wrench,
    name: ['Repairs', 'الصيانة'],
    Page: TenantMaintenanceTickets,
  },
];

/** The tenant's own area. Each page has its own address, so links can open it. */
export default function TenantPortal() {
  const { user, logout } = useAuth();
  const { tx } = useLanguage();
  const { hash } = useLocation();
  const navigate = useNavigate();
  const current = PAGES.find((page) => page.hash === hash) ?? PAGES[0];

  useEffect(() => {
    window.scrollTo({ top: 0 });
  }, [current.hash]);

  async function handleSignOut() {
    await logout();
    navigate('/', { replace: true });
  }

  return (
    <div className="tenant-portal">
      <aside className="tenant-side">
        <Link to="/" className="tenant-brand">
          {tx('Beit', 'بيت')}
        </Link>
        <nav aria-label={tx('Tenant pages', 'صفحات المستأجر')}>
          {PAGES.map(({ hash: target, icon: Icon, name }) => (
            <Link
              key={target}
              to={{ pathname: '/tenant', hash: target }}
              aria-current={target === current.hash ? 'page' : undefined}
            >
              <Icon size={20} strokeWidth={1.75} aria-hidden="true" />
              <span>{tx(...name)}</span>
            </Link>
          ))}
        </nav>
        <Link to="/discover" className="tenant-find">
          <Search size={20} strokeWidth={1.75} aria-hidden="true" />
          <span>{tx('Find an apartment', 'ابحث عن شقة')}</span>
        </Link>
      </aside>

      <div className="tenant-body">
        <header className="tenant-top">
          <Link to="/" className="tenant-home">
            <ArrowLeft size={17} strokeWidth={1.75} aria-hidden="true" />
            <span>{tx('Back to website', 'العودة إلى الموقع')}</span>
          </Link>
          <span className="tenant-user">
            <bdi>{user?.full_name}</bdi>
          </span>
          <LanguageSwitch />
          <button
            type="button"
            className="tenant-signout"
            onClick={() => void handleSignOut()}
            title={tx('Sign out', 'تسجيل الخروج')}
          >
            <LogOut size={17} strokeWidth={1.75} aria-hidden="true" />
            <span>{tx('Sign out', 'تسجيل الخروج')}</span>
          </button>
        </header>
        <main className="tenant-main">
          <current.Page />
        </main>
      </div>
    </div>
  );
}
