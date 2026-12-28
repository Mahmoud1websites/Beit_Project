-- Store landlord-assigned lease document URL and filename on rental requests so tenants and approved leases inherit them.
ALTER TABLE rental_requests
  ADD COLUMN IF NOT EXISTS document_url TEXT,
  ADD COLUMN IF NOT EXISTS document_name TEXT;
