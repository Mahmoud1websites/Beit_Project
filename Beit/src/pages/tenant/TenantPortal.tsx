import { useState } from "react";
import { Link } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  ArrowLeft,
  Building2,
  CalendarDays,
  CheckCircle2,
  Clock,
  ExternalLink,
  FileText,
  Home,
  MapPin,
  Wallet,
  Wrench,
  XCircle,
} from "lucide-react";
import toast from "react-hot-toast";
import { useAuth } from "../../features/auth/useAuth";
import {
  cancelTenantRentalRequest,
  fetchTenantPortalData,
  signTenantLeaseAgreement,
} from "../../features/home/discoverApi";
import { parseApiError } from "../../services/apiError";
import { resolveLeaseDocumentUrl } from "../../services/leaseService";
import TenantMaintenanceTickets from "./TenantMaintenanceTickets";
import type { RentalRequestStatus } from "../../types/landlord";

function getRequestTone(status: RentalRequestStatus): string {
  if (status === "accepted" || status === "approved") return "success";
  if (status === "rejected") return "danger";
  if (status === "cancelled") return "neutral";
  return "pending";
}

function getRequestLabel(status: RentalRequestStatus): string {
  if (status === "pending") return "Awaiting approval";
  if (status === "accepted" || status === "approved") return "Approved";
  if (status === "rejected") return "Declined";
  return "Cancelled";
}

export default function TenantPortal() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [signatures, setSignatures] = useState<Record<string, string>>({});

  const portalQuery = useQuery({
    queryKey: ["tenant", "portal"],
    queryFn: fetchTenantPortalData,
  });

  const cancelMutation = useMutation({
    mutationFn: cancelTenantRentalRequest,
    onSuccess: () => {
      toast.success("Rental request cancelled.");
      void queryClient.invalidateQueries({ queryKey: ["tenant", "portal"] });
      void queryClient.invalidateQueries({ queryKey: ["public-buildings"] });
    },
    onError: (err) => toast.error(parseApiError(err).message),
  });

  const signMutation = useMutation({
    mutationFn: ({
      leaseId,
      signature,
    }: {
      leaseId: string;
      signature: string;
    }) => signTenantLeaseAgreement(leaseId, signature),
    onSuccess: () => {
      toast.success("Lease accepted and digitally signed.");
      void queryClient.invalidateQueries({ queryKey: ["tenant", "portal"] });
    },
    onError: (err) => toast.error(parseApiError(err).message),
  });

  const requests = portalQuery.data?.requests ?? [];
  const leases = portalQuery.data?.leases ?? [];
  const pendingRequests = requests.filter(
    (request) => request.status === "pending",
  ).length;
  const activeLeases = leases.filter(
    (lease) => lease.status === "active",
  ).length;

  return (
    <div className="min-h-screen bg-background text-foreground tenant-portal">
      <div className="tenant-layout">
        <aside className="tenant-sidebar">
          <Link to="/tenant" className="tenant-sidebar-brand">
            <span className="tenant-brand-mark">B</span>
            <span>
              <strong>BEIT</strong>
              <small>Tenant Portal</small>
            </span>
          </Link>

          <Link to="/discover" className="tenant-back-link">
            <ArrowLeft size={17} aria-hidden="true" />
            <span>Back to Discover</span>
          </Link>

          <nav className="tenant-sidebar-nav" aria-label="Tenant navigation">
            <span className="tenant-sidebar-label">WORKSPACE</span>
            <Link to="/" className="tenant-sidebar-link">
              <Home size={18} aria-hidden="true" />
              <span>Home</span>
            </Link>
            <Link to="/discover" className="tenant-sidebar-link">
              <Building2 size={18} aria-hidden="true" />
              <span>Discover buildings</span>
            </Link>
            <Link
              to="/tenant"
              className="tenant-sidebar-link is-active"
              aria-current="page"
            >
              <FileText size={18} aria-hidden="true" />
              <span>My portal</span>
            </Link>
            <a href="#maintenance-tickets" className="tenant-sidebar-link">
              <Wrench size={18} aria-hidden="true" />
              <span>Maintenance</span>
            </a>
          </nav>

          <div className="tenant-sidebar-profile">
            <span className="tenant-avatar" aria-hidden="true">
              {user?.full_name?.trim().charAt(0) || "T"}
            </span>
            <span>
              <strong>{user?.full_name}</strong>
              <small>Tenant account</small>
            </span>
          </div>
        </aside>

        <main className="app-main tenant-main">
          <section className="tenant-welcome">
            <div>
              <p className="tenant-eyebrow">YOUR TENANT WORKSPACE</p>
              <h1>Welcome back, {user?.full_name}</h1>
              <p>
                Keep your rental applications, lease documents, and next steps
                together in one place.
              </p>
            </div>
            <Link
              to="/discover"
              className="ui-button ui-button--primary tenant-browse-button"
            >
              <Building2 size={16} />
              <span>Explore available homes</span>
            </Link>
          </section>

          <section className="tenant-metrics" aria-label="Rental overview">
            <article className="tenant-metric">
              <span className="tenant-metric-icon">
                <FileText size={18} aria-hidden="true" />
              </span>
              <div>
                <span className="tenant-metric-label">Applications</span>
                <strong>{requests.length}</strong>
              </div>
            </article>
            <article className="tenant-metric">
              <span className="tenant-metric-icon is-pending">
                <Clock size={18} aria-hidden="true" />
              </span>
              <div>
                <span className="tenant-metric-label">Awaiting approval</span>
                <strong>{pendingRequests}</strong>
              </div>
            </article>
            <article className="tenant-metric">
              <span className="tenant-metric-icon is-success">
                <Building2 size={18} aria-hidden="true" />
              </span>
              <div>
                <span className="tenant-metric-label">Active leases</span>
                <strong>{activeLeases}</strong>
              </div>
            </article>
          </section>

          {/* Submitted Rental Requests */}
          <section className="card tenant-panel">
            <div className="tenant-panel-header">
              <div>
                <p className="tenant-section-label">APPLICATIONS</p>
                <h2>My rental requests</h2>
                <p>Follow each application and its current status.</p>
              </div>
              <span className="tenant-count">{requests.length} total</span>
            </div>

            {portalQuery.isLoading ? (
              <div className="tenant-feedback" aria-live="polite">
                Loading your rental requests...
              </div>
            ) : portalQuery.isError ? (
              <div className="tenant-feedback is-error" role="alert">
                <span>We couldn’t load your rental requests.</span>
                <button
                  type="button"
                  className="ui-button ui-button--secondary"
                  onClick={() => void portalQuery.refetch()}
                >
                  Try again
                </button>
              </div>
            ) : requests.length === 0 ? (
              <div className="tenant-empty-state">
                <span className="tenant-empty-icon">
                  <Building2 size={22} aria-hidden="true" />
                </span>
                <h3>No applications yet</h3>
                <p>
                  Browse available homes and send a request when you find the
                  right place.
                </p>
                <Link to="/discover" className="ui-button ui-button--secondary">
                  Discover buildings
                </Link>
              </div>
            ) : (
              <div className="tenant-request-list">
                {requests.map((req) => (
                  <article key={req.id} className="tenant-request-card">
                    <div className="tenant-request-heading">
                      <span className="tenant-property-icon">
                        <Building2 size={20} aria-hidden="true" />
                      </span>
                      <div className="tenant-property-name">
                        <span>
                          {req.buildingCity} · Unit {req.unitNumber}
                        </span>
                        <h3>{req.buildingName}</h3>
                      </div>
                      <span
                        className={`tenant-status tenant-status--${getRequestTone(req.status)}`}
                      >
                        {req.status === "approved" ||
                        req.status === "accepted" ? (
                          <CheckCircle2 size={14} aria-hidden="true" />
                        ) : req.status === "pending" ? (
                          <Clock size={14} aria-hidden="true" />
                        ) : (
                          <XCircle size={14} aria-hidden="true" />
                        )}
                        {getRequestLabel(req.status)}
                      </span>
                    </div>

                    <div className="tenant-request-details">
                      <div>
                        <span>
                          <MapPin size={14} aria-hidden="true" /> Location
                        </span>
                        <strong>{req.buildingCity}</strong>
                      </div>
                      <div>
                        <span>
                          <CalendarDays size={14} aria-hidden="true" /> Lease
                          term
                        </span>
                        <strong>
                          {req.startDate} – {req.endDate}
                        </strong>
                        <small>{req.durationMonths} months</small>
                      </div>
                      <div>
                        <span>
                          <Wallet size={14} aria-hidden="true" /> Monthly rent
                        </span>
                        <strong>${req.monthlyRent.toLocaleString()}</strong>
                      </div>
                      <div>
                        <span>Security deposit</span>
                        <strong>${req.deposit.toLocaleString()}</strong>
                      </div>
                    </div>

                    {req.tenantNote && (
                      <p className="tenant-request-note">
                        <strong>Your note:</strong> {req.tenantNote}
                      </p>
                    )}

                    <footer className="tenant-request-actions">
                      {req.documentUrl && (
                        <a
                          href={resolveLeaseDocumentUrl(req.documentUrl)}
                          target="_blank"
                          rel="noreferrer"
                          className="tenant-document-link"
                        >
                          <ExternalLink size={15} aria-hidden="true" />
                          {req.documentName || "View lease document"}
                        </a>
                      )}
                      {req.status === "pending" && (
                        <button
                          type="button"
                          className="ui-button ui-button--secondary"
                          disabled={cancelMutation.isPending}
                          onClick={() => cancelMutation.mutate(req.id)}
                        >
                          Cancel request
                        </button>
                      )}
                    </footer>
                  </article>
                ))}
              </div>
            )}
          </section>

          {/* Active & Historical Leases */}
          <section className="card tenant-panel">
            <div className="tenant-panel-header">
              <div>
                <p className="tenant-section-label">LEASE DOCUMENTS</p>
                <h2>My leases</h2>
                <p>
                  Review your agreements and complete any required signatures.
                </p>
              </div>
              <span className="tenant-count">{leases.length} total</span>
            </div>

            {portalQuery.isLoading ? (
              <div className="tenant-feedback" aria-live="polite">
                Loading your leases...
              </div>
            ) : portalQuery.isError ? (
              <div className="tenant-feedback is-error" role="alert">
                <span>We couldn’t load your leases.</span>
                <button
                  type="button"
                  className="ui-button ui-button--secondary"
                  onClick={() => void portalQuery.refetch()}
                >
                  Try again
                </button>
              </div>
            ) : leases.length === 0 ? (
              <div className="tenant-empty-state tenant-empty-state--compact">
                <span className="tenant-empty-icon">
                  <FileText size={22} aria-hidden="true" />
                </span>
                <h3>No leases to show</h3>
                <p>
                  When a landlord approves your request and prepares an
                  agreement, it will appear here.
                </p>
              </div>
            ) : (
              <div className="tenant-lease-list">
                {leases.map((lease) => (
                  <article key={lease.id} className="tenant-lease-card">
                    <div className="tenant-lease-header">
                      <div className="tenant-lease-name">
                        <span className="tenant-property-icon">
                          <FileText size={20} aria-hidden="true" />
                        </span>
                        <div>
                          <h3>
                            {lease.buildingName} · Unit {lease.unitNumber}
                          </h3>
                          <p>
                            Term: {lease.startDate} – {lease.endDate} · $
                            {lease.monthlyRent}/mo · Deposit ${lease.deposit} ·
                            Due Day {lease.paymentDueDay}
                          </p>
                        </div>
                      </div>

                      <div className="tenant-lease-actions">
                        <span
                          className={`tenant-status tenant-status--${
                            lease.status === "active" ? "success" : "neutral"
                          }`}
                        >
                          {lease.status}
                        </span>

                        {lease.documentUrl && (
                          <a
                            href={resolveLeaseDocumentUrl(lease.documentUrl)}
                            target="_blank"
                            rel="noreferrer"
                            className="tenant-document-link"
                          >
                            <ExternalLink size={15} aria-hidden="true" />
                            {lease.documentName || "View lease document"}
                          </a>
                        )}
                      </div>
                    </div>

                    {lease.rules && (
                      <pre className="tenant-lease-rules">{lease.rules}</pre>
                    )}

                    {lease.tenantAccepted ? (
                      <div className="tenant-signature-confirmation">
                        <CheckCircle2 size={14} />
                        <span>Signed by {lease.tenantSignature}</span>
                      </div>
                    ) : lease.status === "active" ? (
                      <div className="tenant-signature-form">
                        <input
                          type="text"
                          className="tenant-signature-input"
                          placeholder="Type your full name to accept & sign"
                          aria-label={`Type your full name to sign the lease for ${lease.buildingName}, unit ${lease.unitNumber}`}
                          value={signatures[lease.id] ?? user?.full_name ?? ""}
                          onChange={(e) =>
                            setSignatures((prev) => ({
                              ...prev,
                              [lease.id]: e.target.value,
                            }))
                          }
                        />
                        <button
                          type="button"
                          className="ui-button ui-button--primary"
                          disabled={signMutation.isPending}
                          onClick={() =>
                            signMutation.mutate({
                              leaseId: lease.id,
                              signature: (
                                signatures[lease.id] ??
                                user?.full_name ??
                                ""
                              ).trim(),
                            })
                          }
                        >
                          Accept &amp; Sign Lease
                        </button>
                      </div>
                    ) : null}
                  </article>
                ))}
              </div>
            )}
          </section>
          <TenantMaintenanceTickets />
        </main>
      </div>
    </div>
  );
}
