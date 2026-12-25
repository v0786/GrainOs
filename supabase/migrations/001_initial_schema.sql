-- GrainOS database schema (V2)
-- Migration 001: Initial schema
-- Enable UUID extension
create extension if not exists "pgcrypto";

-- Organizations
create table organizations (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text unique not null,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

-- Regions
create table regions (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references organizations(id) on delete cascade,
  name text not null,
  code text not null,
  created_at timestamptz default now()
);

-- Societies
create table societies (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references organizations(id) on delete cascade,
  region_id uuid references regions(id) on delete set null,
  name text not null,
  address text,
  pincode text,
  secretary_contact text,
  created_at timestamptz default now()
);

-- Buildings / wings
create table buildings (
  id uuid primary key default gen_random_uuid(),
  society_id uuid not null references societies(id) on delete cascade,
  name text not null,
  wing text,
  created_at timestamptz default now()
);

-- Flats
create table flats (
  id uuid primary key default gen_random_uuid(),
  building_id uuid not null references buildings(id) on delete cascade,
  flat_number text not null,
  created_at timestamptz default now()
);

-- Families (dedupe by society/building/flat)
create table families (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references organizations(id) on delete cascade,
  society_id uuid not null references societies(id) on delete cascade,
  building_id uuid references buildings(id) on delete set null,
  flat_id uuid references flats(id) on delete set null,
  name text not null,
  dedupe_key text not null,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

-- Contacts
create table contacts (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references organizations(id) on delete cascade,
  family_id uuid references families(id) on delete set null,
  phone_e164 text not null,
  name text,
  is_primary boolean default false,
  created_at timestamptz default now()
);

-- Consents (WhatsApp opt-in/out)
create table consents (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references organizations(id) on delete cascade,
  contact_id uuid not null references contacts(id) on delete cascade,
  channel text not null default 'whatsapp',
  granted boolean default false,
  source text,
  created_at timestamptz default now()
);

-- Preferences (language, frequency)
create table preferences (
  id uuid primary key default gen_random_uuid(),
  contact_id uuid not null references contacts(id) on delete cascade,
  language text not null default 'en',
  frequency text not null default 'weekly',
  updated_at timestamptz default now()
);

-- Grain categories
create table grain_categories (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references organizations(id) on delete cascade,
  name text not null,
  description text,
  created_at timestamptz default now()
);

-- Varieties
create table varieties (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references organizations(id) on delete cascade,
  category_id uuid not null references grain_categories(id) on delete cascade,
  name text not null,
  grade text,
  origin text,
  created_at timestamptz default now()
);

-- Packs (25/30 kg)
create table packs (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references organizations(id) on delete cascade,
  variety_id uuid not null references varieties(id) on delete cascade,
  weight_grams integer not null,
  unit text not null default 'kg',
  is_active boolean default true,
  created_at timestamptz default now()
);

-- Suppliers
create table suppliers (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references organizations(id) on delete cascade,
  name text not null,
  contact text,
  terms text,
  created_at timestamptz default now()
);

-- Procurement rates
create table procurement_rates (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references organizations(id) on delete cascade,
  variety_id uuid not null references varieties(id) on delete cascade,
  base_rate_paise_per_kg bigint not null,
  effective_from timestamptz not null,
  effective_to timestamptz,
  approved_by text,
  created_at timestamptz default now()
);

-- Quotes
create table quotes (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references organizations(id) on delete cascade,
  family_id uuid not null references families(id) on delete cascade,
  status text not null default 'draft',
  total_paise bigint not null default 0,
  valid_until timestamptz not null,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

-- Quote items
create table quote_items (
  id uuid primary key default gen_random_uuid(),
  quote_id uuid not null references quotes(id) on delete cascade,
  variety_id uuid not null references varieties(id) on delete cascade,
  weight_grams integer not null,
  rate_paise_per_kg bigint not null,
  line_total_paise bigint not null,
  created_at timestamptz default now()
);

-- Orders
create table orders (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references organizations(id) on delete cascade,
  family_id uuid not null references families(id) on delete cascade,
  quote_id uuid references quotes(id) on delete set null,
  status text not null default 'draft',
  total_paise bigint not null default 0,
  payment_status text not null default 'unpaid',
  delivery_status text not null default 'pending',
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

-- Order items
create table order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references orders(id) on delete cascade,
  variety_id uuid not null references varieties(id) on delete cascade,
  weight_grams integer not null,
  rate_paise_per_kg bigint not null,
  line_total_paise bigint not null,
  created_at timestamptz default now()
);

-- Weekly batches
create table batches (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references organizations(id) on delete cascade,
  week_start date not null,
  status text not null default 'collecting',
  total_kg bigint not null default 0,
  cutoff_at timestamptz not null,
  locked_at timestamptz,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

-- Purchase orders
create table purchase_orders (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references organizations(id) on delete cascade,
  batch_id uuid not null references batches(id) on delete cascade,
  supplier_id uuid not null references suppliers(id) on delete cascade,
  status text not null default 'draft',
  total_paise bigint not null default 0,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

-- Shipments
create table shipments (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references organizations(id) on delete cascade,
  batch_id uuid not null references batches(id) on delete cascade,
  status text not null default 'scheduled',
  scheduled_at timestamptz not null,
  delivered_at timestamptz,
  created_at timestamptz default now()
);

-- Deliveries
create table deliveries (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references organizations(id) on delete cascade,
  shipment_id uuid not null references shipments(id) on delete cascade,
  order_id uuid not null references orders(id) on delete cascade,
  status text not null default 'pending',
  proof_url text,
  delivered_at timestamptz,
  created_at timestamptz default now()
);

-- Payments
create table payments (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references organizations(id) on delete cascade,
  order_id uuid references orders(id) on delete set null,
  amount_paise bigint not null,
  method text not null,
  status text not null default 'pending',
  provider_ref text,
  created_at timestamptz default now()
);

-- Refunds
create table refunds (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references organizations(id) on delete cascade,
  payment_id uuid not null references payments(id) on delete cascade,
  amount_paise bigint not null,
  status text not null default 'pending',
  reason text,
  created_at timestamptz default now()
);

-- Message templates
create table message_templates (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references organizations(id) on delete cascade,
  name text not null,
  language text not null,
  category text not null,
  components jsonb not null,
  meta_template_id text,
  approved boolean default false,
  created_at timestamptz default now()
);

-- Inbox events
create table inbox_events (
  id uuid primary key default gen_random_uuid(),
  org_id uuid references organizations(id) on delete cascade,
  contact_id uuid references contacts(id) on delete set null,
  direction text not null,
  message_type text not null,
  body text not null,
  whatsapp_message_id text unique,
  created_at timestamptz default now()
);

-- Outbox jobs
create table outbox_jobs (
  id uuid primary key default gen_random_uuid(),
  org_id uuid references organizations(id) on delete cascade,
  contact_id uuid references contacts(id) on delete set null,
  to_phone text not null,
  body text not null,
  status text not null default 'pending',
  attempts integer not null default 0,
  next_attempt timestamptz,
  error text,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

-- Audit events
create table audit_events (
  id uuid primary key default gen_random_uuid(),
  org_id uuid references organizations(id) on delete cascade,
  actor_id uuid,
  action text not null,
  target_type text,
  target_id uuid,
  metadata jsonb not null default '{}',
  created_at timestamptz default now()
);

-- Indexes
create index idx_families_org_dedupe on families(org_id, dedupe_key);
create index idx_contacts_phone on contacts(org_id, phone_e164);
create index idx_orders_org_status on orders(org_id, status);
create index idx_orders_family on orders(family_id);
create index idx_batches_org_week on batches(org_id, week_start);
create index idx_payments_org on payments(org_id);
create index idx_inbox_org on inbox_events(org_id);
create index idx_outbox_status_next on outbox_jobs(status, next_attempt);
create index idx_audit_org on audit_events(org_id);

-- RLS: enable on all tables
alter table organizations enable row level security;
alter table regions enable row level security;
alter table societies enable row level security;
alter table buildings enable row level security;
alter table flats enable row level security;
alter table families enable row level security;
alter table contacts enable row level security;
alter table consents enable row level security;
alter table preferences enable row level security;
alter table grain_categories enable row level security;
alter table varieties enable row level security;
alter table packs enable row level security;
alter table suppliers enable row level security;
alter table procurement_rates enable row level security;
alter table quotes enable row level security;
alter table quote_items enable row level security;
alter table orders enable row level security;
alter table order_items enable row level security;
alter table batches enable row level security;
alter table purchase_orders enable row level security;
alter table shipments enable row level security;
alter table deliveries enable row level security;
alter table payments enable row level security;
alter table refunds enable row level security;
alter table message_templates enable row level security;
alter table inbox_events enable row level security;
alter table outbox_jobs enable row level security;
alter table audit_events enable row level security;

-- RLS policies: org-scoped access (authenticated users access their org via user_metadata)
do $$
declare tbl text;
begin
  for tbl in select tablename from pg_tables where schemaname='public' loop
    execute format(
      'create policy org_access on %I for all to authenticated using (org_id = (coalesce(nullif(auth.jwt() ->> ''org_id'', ''''), '''')))',
      tbl
    );
  end loop;
end $$;
