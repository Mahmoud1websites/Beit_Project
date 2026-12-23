import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Building2,
  CheckCircle2,
  Clock,
  ExternalLink,
  FileText,
  Home,
  LogOut,
  XCircle,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuth } from '../../features/auth/useAuth';
import {
  cancelTenantRentalRequest,
  fetchTenantPortalData,
  signTenantLeaseAgreement,
} from '../../features/home/discoverApi';
import { parseApiError } from '../../services/apiError';
import { resolveLeaseDocumentUrl } from '../../services/leaseService';

export default function TenantPortal() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [signatures, setSignatures] = useState<Record<string, string>>({});

  const portalQuery = useQuery({
    queryKey: ['tenant', 'portal'],
    queryFn: fetchTenantPortalData,
  });

  const cancelMutation = useMutation({
    mutationFn: cancelTenantRentalRequest,
    onSuccess: () => {
      toast.success('Rental request cancelled.');
      void queryClient.invalidateQueries({ queryKey: ['tenant', 'portal'] });
      void queryClient.invalidateQueries({ queryKey: ['public-buildings'] });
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
      toast.success('Lease accepted and digitally signed.');
      void queryClient.invalidateQueries({ queryKey: ['tenant', 'portal'] });
    },
    onError: (err) => toast.error(parseApiError(err).message),
  });

  async function handleSignOut() {
    await logout();
    navigate('/', { replace: true });
  }

  const requests = portalQuery.data?.requests ?? [];
  const leases = portalQuery.data?.leases ?? [];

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
          <button
            type="button"
            onClick={handleSignOut}
            className="ui-button ui-button--danger"
          >
            <LogOut size={15} />
            <span>Sign out</span>
          </button>
        </div>
      </header>

      <main className="app-main space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1>Welcome, {user?.full_name}</h1>
            <p className="muted mb-0">
              Browse buildings to rent an apartment, track your rental requests,
              and review or sign your active leases.
            </p>
          </div>
          <Link to="/discover" className="ui-button ui-button--primary">
            <Building2 size={16} />
            <span>Browse Available Buildings</span>
          </Link>
        </div>

        {/* Submitted Rental Requests */}
        <section className="card">
          <div className="flex items-center justify-between gap-3 mb-3">
            <h2 className="m-0">My Rental Requests ({requests.length})</h2>
          </div>

          {portalQuery.isLoading ? (
            <p className="muted mb-0">Loading your rental requests...</p>
          ) : requests.length === 0 ? (
            <p className="muted mb-0">
              You have not submitted any rental requests yet. Visit{' '}
              <Link to="/discover" className="underline font-semibold">
                Discover Buildings
              </Link>{' '}
              to inspect buildings, units, and lease terms before renting.
            </p>
          ) : (
            <div className="space-y-3">
              {requests.map((req) => (
                <div
                  key={req.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border p-4 bg-background"
                >
                  <div>
                    <div className="font-semibold">
                      {req.buildingName} · Unit {req.unitNumber}
                    </div>
                    <div className="text-sm text-muted-foreground">
                      {req.buildingCity} · {req.startDate} to {req.endDate} (
                      {req.durationMonths} months) · ${req.monthlyRent}/mo ·
                      Deposit ${req.deposit}
                    </div>
                    {req.tenantNote && (
                      <div className="text-xs text-muted-foreground mt-1">
                        Note: {req.tenantNote}
                      </div>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {req.documentUrl && (
                      <a
                        href={resolveLeaseDocumentUrl(req.documentUrl)}
                        target="_blank"
                        rel="noreferrer"
                        className="ui-button ui-button--ghost"
                      >
                        <ExternalLink size={14} />
                        <span>{req.documentName || 'View Lease PDF'}</span>
                      </a>
                    )}

                    <span
                      className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-semibold ${
                        req.status === 'approved'
                          ? 'bg-emerald-100 text-emerald-800'
                          : req.status === 'rejected'
                            ? 'bg-red-100 text-red-800'
                            : req.status === 'cancelled'
                              ? 'bg-stone-200 text-stone-700'
                              : 'bg-amber-100 text-amber-800'
                      }`}
                    >
                      {req.status === 'approved' ? (
                        <CheckCircle2 size={13} />
                      ) : req.status === 'rejected' ? (
                        <XCircle size={13} />
                      ) : (
                        <Clock size={13} />
                      )}
                      <span>
                        {req.status === 'pending'
                          ? 'Awaiting Landlord Approval'
                          : req.status.charAt(0).toUpperCase() +
                            req.status.slice(1)}
                      </span>
                    </span>

                    {req.status === 'pending' && (
                      <button
                        type="button"
                        className="ui-button ui-button--ghost"
                        disabled={cancelMutation.isPending}
                        onClick={() => cancelMutation.mutate(req.id)}
                      >
                        Cancel
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Active & Historical Leases */}
        <section className="card">
          <div className="flex items-center gap-2 mb-3">
            <FileText size={18} />
            <h2 className="m-0">My Leases ({leases.length})</h2>
          </div>

          {portalQuery.isLoading ? (
            <p className="muted mb-0">Loading your leases...</p>
          ) : leases.length === 0 ? (
            <p className="muted mb-0">
              No active leases yet. Once a landlord approves your rental
              request, your active lease will appear here.
            </p>
          ) : (
            <div className="space-y-4">
              {leases.map((lease) => (
                <div
                  key={lease.id}
                  className="rounded-lg border border-border p-4 bg-background space-y-3"
                >
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <div className="font-semibold">
                        {lease.buildingName} · Unit {lease.unitNumber}
                      </div>
                      <div className="text-sm text-muted-foreground">
                        Term: {lease.startDate} – {lease.endDate} · $
                        {lease.monthlyRent}/mo · Deposit ${lease.deposit} · Due
                        Day {lease.paymentDueDay}
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <span
                        className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-semibold ${
                          lease.status === 'active'
                            ? 'bg-emerald-100 text-emerald-800'
                            : 'bg-stone-200 text-stone-700'
                        }`}
                      >
                        {lease.status}
                      </span>

                      {lease.documentUrl && (
                        <a
                          href={resolveLeaseDocumentUrl(lease.documentUrl)}
                          target="_blank"
                          rel="noreferrer"
                          className="ui-button ui-button--ghost"
                        >
                          <ExternalLink size={14} />
                          <span>{lease.documentName || 'Contract PDF'}</span>
                        </a>
                      )}
                    </div>
                  </div>

                  {lease.rules && (
                    <pre className="whitespace-pre-wrap text-xs rounded-md border border-border p-3 bg-card text-muted-foreground m-0">
                      {lease.rules}
                    </pre>
                  )}

                  {lease.tenantAccepted ? (
                    <div className="text-xs font-semibold text-emerald-700 flex items-center gap-1.5">
                      <CheckCircle2 size={14} />
                      <span>Signed by {lease.tenantSignature}</span>
                    </div>
                  ) : lease.status === 'active' ? (
                    <div className="flex flex-wrap items-center gap-2 pt-1">
                      <input
                        type="text"
                        className="rounded-md border border-border px-3 py-1.5 text-sm bg-card"
                        placeholder="Type your full name to accept & sign"
                        value={
                          signatures[lease.id] ?? user?.full_name ?? ''
                        }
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
                              ''
                            ).trim(),
                          })
                        }
                      >
                        Accept &amp; Sign Lease
                      </button>
                    </div>
                  ) : null}
                </div>
              ))}
            </div>
          )}
        </section>
      </main>
    </div>
  );
}
