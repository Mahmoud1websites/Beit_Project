-- A landlord may create a lease for a vacant unit before a tenant is assigned.
ALTER TABLE leases
  ALTER COLUMN tenant_id DROP NOT NULL;
