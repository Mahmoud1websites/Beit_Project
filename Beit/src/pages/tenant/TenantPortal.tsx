import { Link, useNavigate } from "react-router-dom";
import { Building2, Home, LogOut } from "lucide-react";
import { useAuth } from "../../features/auth/useAuth";

export default function TenantPortal() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  async function handleSignOut() {
    await logout();
    navigate("/", { replace: true });
  }

  return (
    <div className="min-h-screen bg-background text-foreground">
      <header className="app-header">
        <span className="app-brand">BEIT · Tenant Portal</span>
        <nav className="app-nav">
          <Link to="/" className="app-link">
            <Home size={15} className="inline me-1" />
            Home
          </Link>
          <Link to="/discover" className="app-link">
            Discover Buildings
          </Link>
          <Link to="/tenant" className="app-link app-link--active">
            My Portal
          </Link>
        </nav>
        <div className="app-user">
          <span className="app-user-name">{user?.full_name}</span>
          <button type="button" onClick={handleSignOut} className="ui-button ui-button--danger">
            <LogOut size={15} />
            <span>Sign out</span>
          </button>
        </div>
      </header>

      <main className="app-main">
        <h1>Welcome, {user?.full_name}</h1>
        <p className="muted">
          Browse available buildings to rent, or manage your active lease and repair requests.
        </p>

        <div className="card">
          <h2>Find your next residence</h2>
          <p className="muted">
            Explore live buildings and vacant units added by verified landlords.
          </p>
          <Link to="/discover" className="ui-button ui-button--primary">
            <Building2 size={16} />
            <span>Browse Available Buildings</span>
          </Link>
        </div>
      </main>
    </div>
  );
}
