import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronDown, LogOut, ShieldCheck, Sparkles, User as UserIcon } from 'lucide-react';
import { useAuth } from '../../features/auth/useAuth';

function getInitials(fullName: string): string {
  const parts = fullName.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'U';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function TopNav() {
  const { user, logout } = useAuth();
  const [menuOpen, setMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [activeTab, setActiveTab] = useState<'home' | 'features'>('home');
  const menuRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const onScroll = () => {
      setScrolled(window.scrollY > 40);
      const featuresEl = document.getElementById('features');
      if (featuresEl) {
        const rect = featuresEl.getBoundingClientRect();
        setActiveTab(rect.top <= window.innerHeight * 0.45 ? 'features' : 'home');
      }
    };

    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    if (!menuOpen) return;

    const onPointerDown = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setMenuOpen(false);
      }
    };

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setMenuOpen(false);
    };

    document.addEventListener('mousedown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [menuOpen]);

  function scrollToTop() {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function scrollToFeatures() {
    setMenuOpen(false);
    document.getElementById('features')?.scrollIntoView({ behavior: 'smooth' });
  }

  async function handleLogout() {
    setMenuOpen(false);
    await logout();
  }

  const firstName = user?.full_name.trim().split(/\s+/)[0] || 'Account';

  return (
    <nav
      className={`main ld${scrolled ? ' nav--scrolled' : ''}`}
      aria-label="Primary navigation"
    >
      <Link className="brand" to="/" onClick={scrollToTop}>
        <b>BEIT</b>
      </Link>

      <div className="links">
        <button
          type="button"
          className={activeTab === 'home' ? 'on' : undefined}
          onClick={scrollToTop}
        >
          Home
        </button>
        <button
          type="button"
          className={activeTab === 'features' ? 'on' : undefined}
          onClick={scrollToFeatures}
        >
          Features
        </button>
      </div>

      <div className="nav-auth">
        {user ? (
          <div className="profile-menu" ref={menuRef}>
            <button
              type="button"
              className={`profile-trigger${menuOpen ? ' profile-trigger--open' : ''}`}
              onClick={() => setMenuOpen((open) => !open)}
              aria-expanded={menuOpen}
              aria-haspopup="menu"
              aria-label={`Profile menu for ${user.full_name}`}
            >
              <span className="profile-avatar" aria-hidden="true">
                {getInitials(user.full_name)}
              </span>
              <span className="profile-meta">
                <span className="profile-name">{firstName}</span>
                <span className="profile-role">{user.role}</span>
              </span>
              <ChevronDown className="profile-chevron" aria-hidden="true" />
            </button>

            {menuOpen && (
              <div className="profile-dropdown" role="menu">
                <div className="profile-card-head">
                  <div className="profile-avatar profile-avatar--lg" aria-hidden="true">
                    <UserIcon size={18} />
                  </div>
                  <div className="profile-card-info">
                    <strong>{user.full_name}</strong>
                    <span>{user.email}</span>
                  </div>
                </div>

                <div className="profile-badges">
                  <span className="profile-pill">{user.role}</span>
                  <span className="profile-pill profile-pill--verified">
                    <ShieldCheck size={13} aria-hidden="true" />
                    {user.is_verified ? 'Verified' : 'Pending approval'}
                  </span>
                </div>

                <div className="profile-divider" />

                <button
                  type="button"
                  role="menuitem"
                  className="profile-item"
                  onClick={scrollToFeatures}
                >
                  <Sparkles size={15} aria-hidden="true" />
                  <span>Explore features</span>
                </button>

                <button
                  type="button"
                  role="menuitem"
                  className="profile-item profile-item--danger"
                  onClick={handleLogout}
                >
                  <LogOut size={15} aria-hidden="true" />
                  <span>Sign out</span>
                </button>
              </div>
            )}
          </div>
        ) : (
          <>
            <Link to="/login" className="nav-btn nav-btn--ghost">
              Sign in
            </Link>
            <Link to="/register" className="nav-btn nav-btn--primary">
              Get started
            </Link>
          </>
        )}
      </div>
    </nav>
  );
}
