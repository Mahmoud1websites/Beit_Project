-- A lease the landlord sends waits for the tenant to accept or deny it. Until then the
-- unit is held, but no rent is billed. Leases that already exist are not affected.
ALTER TABLE leases
  ADD COLUMN IF NOT EXISTS awaiting_tenant BOOLEAN NOT NULL DEFAULT FALSE,
  ADD COLUMN IF NOT EXISTS declined_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS decline_reason TEXT;
