-- Terms a landlord offers on vacant units. A row without unit_id covers every unit
-- in the building; a row with unit_id overrides the building's terms for that unit.
CREATE TABLE IF NOT EXISTS lease_terms (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  building_id UUID NOT NULL REFERENCES buildings(id) ON DELETE CASCADE,
  unit_id UUID REFERENCES units(id) ON DELETE CASCADE,
  duration_months INTEGER NOT NULL DEFAULT 12 CHECK (duration_months BETWEEN 1 AND 60),
  deposit NUMERIC CHECK (deposit >= 0),
  deposit_months NUMERIC CHECK (deposit_months >= 0),
  payment_due_day INTEGER NOT NULL DEFAULT 1 CHECK (payment_due_day BETWEEN 1 AND 28),
  rules TEXT NOT NULL DEFAULT '',
  document_url TEXT,
  document_name TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE UNIQUE INDEX IF NOT EXISTS lease_terms_one_per_unit
  ON lease_terms (unit_id) WHERE unit_id IS NOT NULL;
CREATE UNIQUE INDEX IF NOT EXISTS lease_terms_one_per_building
  ON lease_terms (building_id) WHERE unit_id IS NULL;

ALTER TABLE leases
  ADD COLUMN IF NOT EXISTS renewed_from_id UUID REFERENCES leases(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS ended_at TIMESTAMPTZ;

-- Leases saved without a tenant blocked the unit from being rented. Keep their terms
-- as the unit's offered terms, then close them so tenants can request the unit.
INSERT INTO lease_terms (
  building_id, unit_id, duration_months, deposit, payment_due_day,
  rules, document_url, document_name
)
SELECT DISTINCT ON (l.unit_id)
       u.building_id,
       l.unit_id,
       LEAST(60, GREATEST(1, ROUND((l.end_date - l.start_date + 1) / 30.4375)))::int,
       l.deposit,
       LEAST(28, GREATEST(1, l.payment_due_day)),
       l.rules,
       l.document_url,
       l.document_name
FROM leases l
JOIN units u ON u.id = l.unit_id
WHERE l.tenant_id IS NULL AND l.status = 'active'
ORDER BY l.unit_id, l.created_at DESC
ON CONFLICT DO NOTHING;

UPDATE leases
SET status = 'terminated', ended_at = NOW(), updated_at = NOW()
WHERE tenant_id IS NULL AND status = 'active';
