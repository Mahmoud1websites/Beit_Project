-- SCRUM-163: Add Arabic name, active flag, and updated_at to ticket_categories
ALTER TABLE ticket_categories
  ADD COLUMN IF NOT EXISTS name_ar VARCHAR(120) NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS is_active BOOLEAN NOT NULL DEFAULT TRUE,
  ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW();

-- Backfill Arabic labels for existing seeded categories if still blank
UPDATE ticket_categories
SET name_ar = CASE name
    WHEN 'Plumbing' THEN 'السباكة'
    WHEN 'Electrical' THEN 'الكهرباء'
    WHEN 'HVAC / AC' THEN 'التكييف والتبريد'
    WHEN 'Appliances' THEN 'الأجهزة المنزلية'
    WHEN 'Doors & Windows' THEN 'الأبواب والنوافذ'
    WHEN 'Painting' THEN 'الدهان'
    WHEN 'Pest Control' THEN 'مكافحة الحشرات'
    WHEN 'Other' THEN 'أخرى'
    ELSE name
  END,
  updated_at = NOW()
WHERE name_ar = '';

CREATE UNIQUE INDEX IF NOT EXISTS idx_ticket_categories_name_lower
  ON ticket_categories (LOWER(name));
