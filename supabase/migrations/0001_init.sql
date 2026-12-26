-- GrainOS initial schema (matches src/types/database.ts)
-- Run in Supabase SQL editor or via supabase db push.

create extension if not exists "pgcrypto";

create table if not exists public.organizations (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null unique,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.regions (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.organizations(id) on delete cascade,
  name text not null,
  code text not null,
  created_at timestamptz not null default now(),
  unique (org_id, code)
);

create table if not exists public.societies (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.organizations(id) on delete cascade,
  region_id uuid references public.regions(id) on delete set null,
  name text not null,
  address text,
  pincode text,
  secretary_contact text,
  created_at timestamptz not null default now()
);

create table if not exists public.buildings (
  id uuid primary key default gen_random_uuid(),
  society_id uuid not null references public.societies(id) on delete cascade,
  name text not null,
  wing text,
  created_at timestamptz not null default now()
);

create table if not exists public.flats (
  id uuid primary key default gen_random_uuid(),
  building_id uuid not null references public.buildings(id) on delete cascade,
  flat_number text not null,
  created_at timestamptz not null default now(),
  unique (building_id, flat_number)
);

create table if not exists public.families (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.organizations(id) on delete cascade,
  society_id uuid not null references public.societies(id) on delete cascade,
  building_id uuid references public.buildings(id) on delete set null,
  flat_id uuid references public.flats(id) on delete set null,
  name text not null,
  dedupe_key text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (org_id, dedupe_key)
);

create table if not exists public.contacts (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.organizations(id) on delete cascade,
  family_id uuid references public.families(id) on delete set null,
  phone_e164 text not null,
  name text,
  is_primary boolean not null default false,
  created_at timestamptz not null default now(),
  unique (org_id, phone_e164)
);

create table if not exists public.consents (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.organizations(id) on delete cascade,
  contact_id uuid not null references public.contacts(id) on delete cascade,
  channel text not null,
  granted boolean not null default false,
  source text not null,
  created_at timestamptz not null default now()
);

create table if not exists public.preferences (
  id uuid primary key default gen_random_uuid(),
  contact_id uuid not null references public.contacts(id) on delete cascade,
  language text not null default 'en',
  frequency text not null default 'weekly',
  updated_at timestamptz not null default now(),
  unique (contact_id)
);

create table if not exists public.grain_categories (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.organizations(id) on delete cascade,
  name text not null,
  description text,
  created_at timestamptz not null default now()
);

create table if not exists public.varieties (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.organizations(id) on delete cascade,
  category_id uuid not null references public.grain_categories(id) on delete cascade,
  name text not null,
  grade text,
  origin text,
  created_at timestamptz not null default now()
);

create table if not exists public.packs (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.organizations(id) on delete cascade,
  variety_id uuid not null references public.varieties(id) on delete cascade,
  weight_grams integer not null check (weight_grams > 0),
  unit text not null default 'g',
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.suppliers (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.organizations(id) on delete cascade,
  name text not null,
  contact text,
  terms text,
  created_at timestamptz not null default now()
);

create table if not exists public.procurement_rates (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.organizations(id) on delete cascade,
  variety_id uuid not null references public.varieties(id) on delete cascade,
  base_rate_paise_per_kg bigint not null check (base_rate_paise_per_kg >= 0),
  effective_from timestamptz not null default now(),
  effective_to timestamptz,
  approved_by uuid,
  created_at timestamptz not null default now()
);

create table if not exists public.quotes (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.organizations(id) on delete cascade,
  family_id uuid not null references public.families(id) on delete cascade,
  status text not null default 'draft',
  total_paise bigint not null default 0 check (total_paise >= 0),
  valid_until timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.quote_items (
  id uuid primary key default gen_random_uuid(),
  quote_id uuid not null references public.quotes(id) on delete cascade,
  variety_id uuid not null references public.varieties(id),
  weight_grams integer not null check (weight_grams > 0),
  rate_paise_per_kg bigint not null check (rate_paise_per_kg >= 0),
  line_total_paise bigint not null check (line_total_paise >= 0),
  created_at timestamptz not null default now()
);

create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.organizations(id) on delete cascade,
  family_id uuid not null references public.families(id) on delete cascade,
  quote_id uuid references public.quotes(id) on delete set null,
  status text not null default 'draft',
  total_paise bigint not null default 0 check (total_paise >= 0),
  payment_status text not null default 'unpaid',
  delivery_status text not null default 'pending',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  variety_id uuid not null references public.varieties(id),
  weight_grams integer not null check (weight_grams > 0),
  rate_paise_per_kg bigint not null check (rate_paise_per_kg >= 0),
  line_total_paise bigint not null check (line_total_paise >= 0),
  created_at timestamptz not null default now()
);

create table if not exists public.batches (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.organizations(id) on delete cascade,
  week_start date not null,
  status text not null default 'collecting',
  total_kg numeric not null default 0,
  cutoff_at timestamptz,
  locked_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.purchase_orders (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.organizations(id) on delete cascade,
  batch_id uuid not null references public.batches(id) on delete cascade,
  supplier_id uuid not null references public.suppliers(id),
  status text not null default 'draft',
  total_paise bigint not null default 0 check (total_paise >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.shipments (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.organizations(id) on delete cascade,
  batch_id uuid not null references public.batches(id) on delete cascade,
  status text not null default 'planned',
  scheduled_at timestamptz,
  delivered_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists public.deliveries (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.organizations(id) on delete cascade,
  shipment_id uuid not null references public.shipments(id) on delete cascade,
  order_id uuid not null references public.orders(id) on delete cascade,
  status text not null default 'pending',
  proof_url text,
  delivered_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists public.payments (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.organizations(id) on delete cascade,
  order_id uuid references public.orders(id) on delete set null,
  amount_paise bigint not null check (amount_paise >= 0),
  method text not null,
  status text not null,
  provider_ref text,
  created_at timestamptz not null default now()
);

create table if not exists public.refunds (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.organizations(id) on delete cascade,
  payment_id uuid not null references public.payments(id) on delete cascade,
  amount_paise bigint not null check (amount_paise >= 0),
  status text not null,
  reason text,
  created_at timestamptz not null default now()
);

create table if not exists public.message_templates (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.organizations(id) on delete cascade,
  name text not null,
  language text not null default 'en',
  category text not null,
  components text not null default '{}',
  meta_template_id text,
  approved boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists public.inbox_events (
  id uuid primary key default gen_random_uuid(),
  org_id uuid references public.organizations(id) on delete cascade,
  contact_id uuid references public.contacts(id) on delete set null,
  direction text not null,
  message_type text not null,
  body text not null default '',
  whatsapp_message_id text,
  created_at timestamptz not null default now()
);
create unique index if not exists inbox_events_wa_msg_unique on public.inbox_events(whatsapp_message_id) where whatsapp_message_id is not null;

create table if not exists public.outbox_jobs (
  id uuid primary key default gen_random_uuid(),
  org_id uuid references public.organizations(id) on delete cascade,
  contact_id uuid references public.contacts(id) on delete set null,
  to_phone text not null,
  body text not null,
  status text not null default 'pending',
  attempts integer not null default 0,
  next_attempt timestamptz,
  error text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists outbox_jobs_status_next_idx on public.outbox_jobs(status, next_attempt);

create table if not exists public.audit_events (
  id uuid primary key default gen_random_uuid(),
  org_id uuid references public.organizations(id) on delete cascade,
  actor_id uuid,
  action text not null,
  target_type text,
  target_id text,
  metadata text not null default '{}',
  created_at timestamptz not null default now()
);

-- basic updated_at trigger
create or replace function public.set_updated_at() returns trigger as $$
begin new.updated_at = now(); return new; end; $$ language plpgsql;

do $$ begin
  if not exists (select 1 from pg_trigger where tgname='set_organizations_updated_at') then
    create trigger set_organizations_updated_at before update on public.organizations for each row execute function public.set_updated_at();
  end if;
  if not exists (select 1 from pg_trigger where tgname='set_families_updated_at') then
    create trigger set_families_updated_at before update on public.families for each row execute function public.set_updated_at();
  end if;
  if not exists (select 1 from pg_trigger where tgname='set_orders_updated_at') then
    create trigger set_orders_updated_at before update on public.orders for each row execute function public.set_updated_at();
  end if;
  if not exists (select 1 from pg_trigger where tgname='set_batches_updated_at') then
    create trigger set_batches_updated_at before update on public.batches for each row execute function public.set_updated_at();
  end if;
  if not exists (select 1 from pg_trigger where tgname='set_outbox_jobs_updated_at') then
    create trigger set_outbox_jobs_updated_at before update on public.outbox_jobs for each row execute function public.set_updated_at();
  end if;
end $$;

-- RLS (basic org-scoped). NOTE: expects JWT user_metadata.org_id for staff.
alter table public.organizations enable row level security;
alter table public.regions enable row level security;
alter table public.societies enable row level security;
alter table public.buildings enable row level security;
alter table public.flats enable row level security;
alter table public.families enable row level security;
alter table public.contacts enable row level security;
alter table public.consents enable row level security;
alter table public.preferences enable row level security;
alter table public.grain_categories enable row level security;
alter table public.varieties enable row level security;
alter table public.packs enable row level security;
alter table public.suppliers enable row level security;
alter table public.procurement_rates enable row level security;
alter table public.quotes enable row level security;
alter table public.quote_items enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;
alter table public.batches enable row level security;
alter table public.purchase_orders enable row level security;
alter table public.shipments enable row level security;
alter table public.deliveries enable row level security;
alter table public.payments enable row level security;
alter table public.refunds enable row level security;
alter table public.message_templates enable row level security;
alter table public.inbox_events enable row level security;
alter table public.outbox_jobs enable row level security;
alter table public.audit_events enable row level security;

create or replace function public.current_org_id() returns uuid
language sql stable as $$
  select nullif(auth.jwt() -> 'user_metadata' ->> 'org_id', '')::uuid;
$$;

-- Generic org policy helper pattern (repeat per table)
do $$ declare t text;
tables text[] := array['regions','societies','families','contacts','consents','grain_categories','varieties','packs','suppliers','procurement_rates','quotes','orders','batches','purchase_orders','shipments','deliveries','payments','refunds','message_templates','inbox_events','outbox_jobs','audit_events'];
begin
  foreach t in array tables loop
    execute format('drop policy if exists %I on public.%I', t || '_org_select', t);
    execute format('create policy %I on public.%I for select using (org_id = public.current_org_id())', t || '_org_select', t);
    execute format('drop policy if exists %I on public.%I', t || '_org_insert', t);
    execute format('create policy %I on public.%I for insert with check (org_id = public.current_org_id())', t || '_org_insert', t);
    execute format('drop policy if exists %I on public.%I', t || '_org_update', t);
    execute format('create policy %I on public.%I for update using (org_id = public.current_org_id())', t || '_org_update', t);
    execute format('drop policy if exists %I on public.%I', t || '_org_delete', t);
    execute format('create policy %I on public.%I for delete using (org_id = public.current_org_id())', t || '_org_delete', t);
  end loop;
end $$;

-- organizations: allow users to read their own org
drop policy if exists organizations_select on public.organizations;
create policy organizations_select on public.organizations for select using (id = public.current_org_id());

-- buildings/flats inherit via society/building joins (simplified: allow authenticated read; tighten later)
drop policy if exists buildings_select on public.buildings;
create policy buildings_select on public.buildings for select using (exists (select 1 from public.societies s where s.id = society_id and s.org_id = public.current_org_id()));
drop policy if exists flats_select on public.flats;
create policy flats_select on public.flats for select using (exists (select 1 from public.buildings b join public.societies s on s.id=b.society_id where b.id = building_id and s.org_id = public.current_org_id()));

-- quote/order items inherit via parent
drop policy if exists quote_items_select on public.quote_items;
create policy quote_items_select on public.quote_items for select using (exists (select 1 from public.quotes q where q.id = quote_id and q.org_id = public.current_org_id()));
drop policy if exists order_items_select on public.order_items;
create policy order_items_select on public.order_items for select using (exists (select 1 from public.orders o where o.id = order_id and o.org_id = public.current_org_id()));

-- preferences inherit via contact
drop policy if exists preferences_select on public.preferences;
create policy preferences_select on public.preferences for select using (exists (select 1 from public.contacts c where c.id = contact_id and c.org_id = public.current_org_id()));
