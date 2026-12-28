-- Ensure unit enum types exist before creating the units table (safe to re-run).
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'unit_type') THEN
    CREATE TYPE unit_type AS ENUM ('apartment', 'shop', 'office', 'studio');
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'unit_status') THEN
    CREATE TYPE unit_status AS ENUM ('vacant', 'occupied', 'under_maintenance');
  END IF;
END $$;

-- Units belong to a building; unit_number is unique within each building.
CREATE TABLE IF NOT EXISTS units (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  building_id UUID NOT NULL REFERENCES buildings(id),
  unit_number VARCHAR NOT NULL,
  unit_type unit_type NOT NULL DEFAULT 'apartment',
  floor INTEGER NOT NULL DEFAULT 0,
  size_m2 NUMERIC CHECK (size_m2 > 0),
  bedrooms INTEGER CHECK (bedrooms >= 0),
  monthly_rent NUMERIC NOT NULL CHECK (monthly_rent > 0),
  status unit_status NOT NULL DEFAULT 'vacant',
  description TEXT,
  is_deleted BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (building_id, unit_number)
);
