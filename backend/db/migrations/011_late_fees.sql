-- One late-fee rule per landlord. Fees apply once per bill, and only to bills that
-- fall due on or after effective_from, so nothing is charged for the past.
CREATE TABLE IF NOT EXISTS late_fee_policies (
  landlord_id UUID PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  enabled BOOLEAN NOT NULL DEFAULT TRUE,
  fee_type VARCHAR(10) NOT NULL DEFAULT 'percent' CHECK (fee_type IN ('percent', 'fixed')),
  amount NUMERIC NOT NULL DEFAULT 5 CHECK (amount > 0),
  grace_days INTEGER NOT NULL DEFAULT 5 CHECK (grace_days BETWEEN 0 AND 60),
  effective_from DATE NOT NULL DEFAULT CURRENT_DATE,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

INSERT INTO late_fee_policies (landlord_id)
SELECT id FROM users WHERE role = 'landlord'
ON CONFLICT DO NOTHING;

-- amount_due includes late_fee, so amount_due - late_fee is the original rent.
ALTER TABLE rent_records
  ADD COLUMN IF NOT EXISTS late_fee NUMERIC NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS late_fee_applied_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS late_fee_waived_at TIMESTAMPTZ;

-- repair_cost stays the original bill; late_fee is added on top of it.
ALTER TABLE maintenance_tickets
  ADD COLUMN IF NOT EXISTS payment_due_date DATE,
  ADD COLUMN IF NOT EXISTS late_fee NUMERIC NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS late_fee_applied_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS late_fee_waived_at TIMESTAMPTZ;

CREATE INDEX IF NOT EXISTS idx_rent_records_unpaid_due
  ON rent_records (due_date) WHERE status <> 'paid';
