-- Rebuilds, for tests only, the tables that were created directly in Supabase and
-- have no migration file. Written from how the code uses them.
CREATE EXTENSION IF NOT EXISTS btree_gist;
CREATE TYPE user_role AS ENUM('admin','landlord','tenant','technician');
CREATE TYPE lease_status AS ENUM('active','expired','terminated');
CREATE TYPE rent_status AS ENUM('pending','partial','paid','overdue');
CREATE TYPE payment_method AS ENUM('cash','bank_transfer','card','other');
CREATE TYPE ticket_status AS ENUM('open','assigned','in_progress','resolved','closed','reopened');
CREATE TYPE ticket_priority AS ENUM('low','medium','high','urgent');
CREATE TABLE users(id uuid primary key default gen_random_uuid(), full_name varchar not null,email varchar unique not null,password_hash varchar not null,phone varchar,role user_role not null,landlord_id uuid references users(id),is_verified boolean not null default false,is_active boolean not null default true,created_at timestamptz not null default now(),updated_at timestamptz not null default now());
CREATE TABLE refresh_tokens(id uuid primary key default gen_random_uuid(), user_id uuid not null references users(id) on delete cascade, token_hash varchar not null unique, expires_at timestamptz not null, revoked_at timestamptz, created_at timestamptz not null default now());
CREATE TABLE password_reset_tokens(id uuid primary key default gen_random_uuid(), user_id uuid not null references users(id) on delete cascade, token_hash varchar not null unique, expires_at timestamptz not null, used_at timestamptz, created_at timestamptz not null default now());
CREATE TABLE notifications(id uuid primary key default gen_random_uuid(), user_id uuid not null references users(id), type varchar not null, message text not null, is_read boolean not null default false, created_at timestamptz not null default now());
CREATE TABLE ticket_categories(id uuid primary key default gen_random_uuid(), name varchar not null, created_at timestamptz not null default now());
CREATE TABLE IF NOT EXISTS buildings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  landlord_id UUID NOT NULL REFERENCES users(id),
  name VARCHAR NOT NULL,
  address VARCHAR NOT NULL,
  city VARCHAR NOT NULL,
  floors INTEGER CHECK (floors > 0),
  is_deleted BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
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
CREATE TABLE leases(id uuid primary key default gen_random_uuid(), unit_id uuid not null references units(id), tenant_id uuid not null references users(id), start_date date not null,end_date date not null,monthly_rent numeric not null check(monthly_rent>0),deposit numeric not null default 0,payment_due_day int not null default 1 check(payment_due_day between 1 and 28),status lease_status not null default 'active',document_url text,created_at timestamptz not null default now(),updated_at timestamptz not null default now(), check(end_date>start_date), EXCLUDE USING gist(unit_id with =, daterange(start_date,end_date,'[]') with &&) WHERE (status='active'));
CREATE TABLE rent_records(id uuid primary key default gen_random_uuid(), lease_id uuid not null references leases(id), period_month date not null, due_date date not null, amount_due numeric not null, amount_paid numeric not null default 0, status rent_status not null default 'pending',created_at timestamptz not null default now(),updated_at timestamptz not null default now(), unique(lease_id,period_month));
CREATE TABLE payments(id uuid primary key default gen_random_uuid(), rent_record_id uuid not null references rent_records(id), amount numeric not null check(amount>0), method payment_method not null default 'cash', paid_at timestamptz not null default now(), recorded_by uuid not null references users(id), created_at timestamptz not null default now());
CREATE TABLE maintenance_tickets(id uuid primary key default gen_random_uuid(), category_id uuid not null references ticket_categories(id), unit_id uuid not null references units(id), tenant_id uuid not null references users(id), technician_id uuid references users(id), title varchar not null, description text not null, priority ticket_priority not null default 'medium', status ticket_status not null default 'open', repair_cost numeric, assigned_at timestamptz, resolved_at timestamptz, created_at timestamptz not null default now(),updated_at timestamptz not null default now());
CREATE TABLE ticket_status_history(id uuid primary key default gen_random_uuid(), ticket_id uuid not null references maintenance_tickets(id), old_status ticket_status, new_status ticket_status not null, note text, changed_by uuid not null references users(id), changed_at timestamptz not null default now());
CREATE TABLE ticket_images(id uuid primary key, ticket_id uuid not null references maintenance_tickets(id), url text not null, type varchar not null, created_at timestamptz not null default now());
INSERT INTO ticket_categories(name) VALUES('Plumbing'),('Electrical'),('Other');
