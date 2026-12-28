import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { CheckCircle2, Home, LogOut, Wrench } from "lucide-react";
import { useAuth } from "../../features/auth/useAuth";

type JobStatus = "Assigned" | "In Progress" | "Completed";

type JobItem = {
  id: string;
  unit: string;
  building: string;
  issue: string;
  status: JobStatus;
};

const INITIAL_JOBS: JobItem[] = [
  { id: "T-104", unit: "Unit 3B", building: "AL Manara", issue: "Kitchen sink valve check", status: "Assigned" },
  { id: "T-102", unit: "Unit 3A", building: "AL Manara", issue: "AC filter replacement", status: "In Progress" },
];

export default function TechnicianPortal() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [jobs, setJobs] = useState<JobItem[]>(INITIAL_JOBS);

  async function handleSignOut() {
    await logout();
    navigate("/", { replace: true });
  }

  function advanceJob(id: string) {
    setJobs((prev) =>
      prev.map((job) => {
        if (job.id !== id) return job;
        const next: JobStatus =
          job.status === "Assigned"
            ? "In Progress"
            : job.status === "In Progress"
              ? "Completed"
              : "Assigned";
        return { ...job, status: next };
      })
    );
  }

  return (
    <div className="min-h-screen bg-background text-foreground">
      <header className="app-header">
        <span className="app-brand">BEIT · Technician Portal</span>
        <nav className="app-nav">
          <Link to="/" className="app-link">
            <Home size={15} className="inline me-1" />
            Home
          </Link>
          <Link to="/technician" className="app-link app-link--active">
            Assigned Jobs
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
        <h1>Technician Dispatch — {user?.full_name}</h1>
        <p className="muted">Review assigned maintenance tickets and update job progress.</p>

        <div className="card">
          <h2 className="flex items-center gap-2">
            <Wrench size={18} />
            <span>Active Work Orders</span>
          </h2>
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Unit</th>
                  <th>Issue</th>
                  <th>Status</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {jobs.map((job) => (
                  <tr key={job.id}>
                    <td className="font-semibold">{job.id}</td>
                    <td>
                      {job.building} · {job.unit}
                    </td>
                    <td>{job.issue}</td>
                    <td>
                      <span
                        className={`badge ${
                          job.status === "Completed"
                            ? "badge--ok"
                            : job.status === "In Progress"
                              ? "badge--warn"
                              : ""
                        }`}
                      >
                        {job.status}
                      </span>
                    </td>
                    <td>
                      <button
                        type="button"
                        onClick={() => advanceJob(job.id)}
                        className="ui-button ui-button--secondary"
                      >
                        <CheckCircle2 size={14} />
                        <span>Update status</span>
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </main>
    </div>
  );
}
