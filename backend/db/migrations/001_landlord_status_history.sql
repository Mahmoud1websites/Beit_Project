-- SCRUM-204: Track admin verification, suspension, and reactivation history for landlords
CREATE TABLE IF NOT EXISTS landlord_status_history (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  landlord_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  changed_by UUID REFERENCES users(id) ON DELETE SET NULL,
  action VARCHAR(32) NOT NULL CHECK (action IN ('verified', 'unverified', 'suspended', 'reactivated')),
  reason TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_landlord_status_history_landlord_id
  ON landlord_status_history (landlord_id, created_at DESC);
