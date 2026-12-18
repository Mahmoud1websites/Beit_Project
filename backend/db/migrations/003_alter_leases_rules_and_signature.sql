-- Extend leases table with landlord rules, original PDF filename, and tenant signature acceptance fields.
ALTER TABLE leases
  ADD COLUMN IF NOT EXISTS rules TEXT NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS document_name TEXT,
  ADD COLUMN IF NOT EXISTS tenant_accepted BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS tenant_signature TEXT,
  ADD COLUMN IF NOT EXISTS tenant_signed_at TIMESTAMPTZ;
