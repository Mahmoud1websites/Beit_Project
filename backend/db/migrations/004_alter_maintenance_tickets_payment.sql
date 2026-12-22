-- Extend maintenance_tickets with tenant payment tracking fields for the Landlord Maintenance Pay view.
ALTER TABLE maintenance_tickets
  ADD COLUMN IF NOT EXISTS tenant_paid BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS tenant_paid_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS tenant_payment_method payment_method,
  ADD COLUMN IF NOT EXISTS tenant_payment_recorded_by UUID REFERENCES users(id);
