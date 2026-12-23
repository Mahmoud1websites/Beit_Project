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
