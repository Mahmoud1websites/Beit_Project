import { Link, useNavigate } from "react-router-dom";
import { LogOut, ShieldCheck } from "lucide-react";
import { useAuth } from "../../features/auth/useAuth";

export default function AdminPortal() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  async function handleSignOut() {
    await logout();
    navigate("/", { replace: true });
  }

  return (
    <div className="min-h-screen bg-background text-foreground">
      <header className="app-header">
        <span className="app-brand">BEIT · Admin</span>
        <nav className="app-nav">
          <Link to="/" className="app-link">Home</Link>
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
        <div className="card">
          <h1 className="flex items-center gap-2">
            <ShieldCheck size={22} />
            <span>Admin Portal</span>
          </h1>
          <p className="muted">Restricted admin workspace ({user?.email}).</p>
        </div>
      </main>
    </div>
  );
}
