import { Link, useNavigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { Building2, DoorOpen, Home, LogOut, Users } from "lucide-react";
import { useAuth } from "../../features/auth/useAuth";
import { fetchPublicBuildings } from "../../features/home/discoverApi";

export default function LandlordPortal() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const { data: buildings = [] } = useQuery({
    queryKey: ["public-buildings"],
    queryFn: fetchPublicBuildings,
  });

  const totalUnits = buildings.reduce((sum, b) => sum + b.total_units, 0);
  const vacantUnits = buildings.reduce((sum, b) => sum + b.vacant_units, 0);

  async function handleSignOut() {
    await logout();
    navigate("/", { replace: true });
  }

  return (
    <div className="min-h-screen bg-background text-foreground">
      <header className="app-header">
        <span className="app-brand">BEIT · Landlord Portal</span>
        <nav className="app-nav">
          <Link to="/" className="app-link">
            <Home size={15} className="inline me-1" />
            Home
          </Link>
          <Link to="/landlord" className="app-link app-link--active">
            Dashboard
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
          Manage your buildings, units, and occupancy from your landlord workspace.
        </p>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3 my-4">
          <div className="card m-0">
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <Building2 size={16} />
              <span>Buildings</span>
            </div>
            <p className="mt-2 text-2xl font-bold">{buildings.length}</p>
          </div>
          <div className="card m-0">
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <DoorOpen size={16} />
              <span>Total units</span>
            </div>
            <p className="mt-2 text-2xl font-bold">{totalUnits}</p>
          </div>
          <div className="card m-0">
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <Users size={16} />
              <span>Vacant units</span>
            </div>
            <p className="mt-2 text-2xl font-bold">{vacantUnits}</p>
          </div>
        </div>

        <div className="card">
          <h2>Published buildings</h2>
          {buildings.length === 0 ? (
            <p className="muted">No buildings recorded yet.</p>
          ) : (
            <div className="table-wrap">
              <table className="table">
                <thead>
                  <tr>
                    <th>Building</th>
                    <th>City</th>
                    <th>Floors</th>
                    <th>Vacant / Total</th>
                  </tr>
                </thead>
                <tbody>
                  {buildings.map((b) => (
                    <tr key={b.id}>
                      <td className="font-semibold">{b.name}</td>
                      <td>{b.city}</td>
                      <td>{b.floors}</td>
                      <td>
                        <span className="badge badge--ok">
                          {b.vacant_units} / {b.total_units}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
