CREATE TABLE IF NOT EXISTS rental_requests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  unit_id UUID NOT NULL REFERENCES units(id),
  tenant_id UUID NOT NULL REFERENCES users(id),
  status TEXT NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending', 'accepted', 'rejected')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE UNIQUE INDEX IF NOT EXISTS rental_requests_one_pending_per_tenant_unit
  ON rental_requests (unit_id, tenant_id)
  WHERE status = 'pending';

CREATE INDEX IF NOT EXISTS rental_requests_unit_status_idx
  ON rental_requests (unit_id, status, created_at DESC);

CREATE INDEX IF NOT EXISTS rental_requests_tenant_status_idx
  ON rental_requests (tenant_id, status);
-- Store tenant rental applications submitted from Discover so landlords can review and approve/rent units.
CREATE TABLE IF NOT EXISTS rental_requests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  unit_id UUID NOT NULL REFERENCES units(id) ON DELETE CASCADE,
  tenant_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  start_date DATE NOT NULL,
  end_date DATE NOT NULL,
  duration_months INTEGER NOT NULL DEFAULT 12 CHECK (duration_months BETWEEN 1 AND 60),
  monthly_rent NUMERIC NOT NULL CHECK (monthly_rent > 0),
  deposit NUMERIC NOT NULL DEFAULT 0 CHECK (deposit >= 0),
  payment_due_day INTEGER NOT NULL DEFAULT 1 CHECK (payment_due_day BETWEEN 1 AND 28),
  rules TEXT NOT NULL DEFAULT '',
  tenant_note TEXT,
  tenant_signature TEXT,
  status VARCHAR(20) NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending', 'approved', 'rejected', 'cancelled')),
  lease_id UUID REFERENCES leases(id) ON DELETE SET NULL,
  reviewed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CHECK (end_date > start_date)
);

CREATE INDEX IF NOT EXISTS idx_rental_requests_status
  ON rental_requests (status, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_rental_requests_unit_pending
  ON rental_requests (unit_id)
  WHERE status = 'pending';

CREATE INDEX IF NOT EXISTS idx_rental_requests_tenant
  ON rental_requests (tenant_id, created_at DESC);
