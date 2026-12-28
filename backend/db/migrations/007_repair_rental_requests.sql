ALTER TABLE rental_requests
  ADD COLUMN IF NOT EXISTS start_date DATE,
  ADD COLUMN IF NOT EXISTS end_date DATE,
  ADD COLUMN IF NOT EXISTS duration_months INTEGER NOT NULL DEFAULT 12,
  ADD COLUMN IF NOT EXISTS monthly_rent NUMERIC,
  ADD COLUMN IF NOT EXISTS deposit NUMERIC NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS payment_due_day INTEGER NOT NULL DEFAULT 1,
  ADD COLUMN IF NOT EXISTS rules TEXT NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS tenant_note TEXT,
  ADD COLUMN IF NOT EXISTS tenant_signature TEXT,
  ADD COLUMN IF NOT EXISTS lease_id UUID REFERENCES leases(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS reviewed_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS document_url TEXT,
  ADD COLUMN IF NOT EXISTS document_name TEXT;

UPDATE rental_requests AS request
SET start_date = COALESCE(request.start_date, CURRENT_DATE),
    end_date = COALESCE(
      request.end_date,
      CURRENT_DATE + INTERVAL '12 months' - INTERVAL '1 day'
    ),
    monthly_rent = COALESCE(request.monthly_rent, unit.monthly_rent)
FROM units AS unit
WHERE unit.id = request.unit_id
  AND (
    request.start_date IS NULL
    OR request.end_date IS NULL
    OR request.monthly_rent IS NULL
  );

ALTER TABLE rental_requests
  ALTER COLUMN start_date SET DEFAULT CURRENT_DATE,
  ALTER COLUMN start_date SET NOT NULL,
  ALTER COLUMN end_date SET NOT NULL,
  ALTER COLUMN monthly_rent SET NOT NULL,
  DROP CONSTRAINT IF EXISTS rental_requests_status_check,
  ADD CONSTRAINT rental_requests_status_check
    CHECK (status IN ('pending', 'accepted', 'approved', 'rejected', 'cancelled')),
  DROP CONSTRAINT IF EXISTS rental_requests_dates_check,
  ADD CONSTRAINT rental_requests_dates_check CHECK (end_date > start_date);

CREATE INDEX IF NOT EXISTS idx_rental_requests_status
  ON rental_requests (status, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_rental_requests_unit_pending
  ON rental_requests (unit_id)
  WHERE status = 'pending';

CREATE INDEX IF NOT EXISTS idx_rental_requests_tenant
  ON rental_requests (tenant_id, created_at DESC);
