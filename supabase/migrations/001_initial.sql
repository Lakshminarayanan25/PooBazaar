-- ============================================================
-- PooBazaar Initial Migration
-- Run this in your Supabase SQL Editor (Dashboard > SQL Editor)
-- ============================================================

-- 1. Customers (single table for all customers, with or without auth)
create table if not exists customers (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  phone text unique,
  auth_user_id uuid references auth.users(id) on delete set null,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

-- 2. Flowers
create table if not exists flowers (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  is_active boolean not null default true,
  sort_order int not null default 0
);

-- 3. Daily flower prices (one per flower per day)
create table if not exists flower_prices (
  id uuid primary key default gen_random_uuid(),
  flower_id uuid references flowers(id) on delete cascade not null,
  price_per_kg numeric(10,2) not null check (price_per_kg > 0),
  price_date date not null,
  unique(flower_id, price_date)
);

-- 4. App settings
create table if not exists app_settings (
  key text primary key,
  value text not null
);

insert into app_settings (key, value) values
  ('billing_period_days', '15'),
  ('brand_color', '#FF9F1C'),
  ('app_name', 'PooBazaar')
on conflict (key) do nothing;

-- 5. Collections (one per customer per day)
create table if not exists collections (
  id uuid primary key default gen_random_uuid(),
  customer_id uuid references customers(id) on delete restrict not null,
  collection_date date not null default current_date,
  notes text,
  total_amount numeric(10,2) not null default 0,
  is_paid boolean not null default false,
  paid_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique(customer_id, collection_date)
);

-- 6. Collection items
create table if not exists collection_items (
  id uuid primary key default gen_random_uuid(),
  collection_id uuid references collections(id) on delete cascade not null,
  flower_id uuid references flowers(id) on delete restrict not null,
  quantity_kg numeric(10,3) not null check (quantity_kg > 0),
  price_per_kg numeric(10,2) not null,
  subtotal numeric(10,2) generated always as (quantity_kg * price_per_kg) stored,
  unique(collection_id, flower_id)
);

-- 7. Period bills
create table if not exists period_bills (
  id uuid primary key default gen_random_uuid(),
  customer_id uuid references customers(id) on delete restrict not null,
  period_start date not null,
  period_end date not null,
  total_amount numeric(10,2) not null default 0,
  is_paid boolean not null default false,
  paid_at timestamptz,
  bill_number text unique,
  created_at timestamptz not null default now(),
  unique(customer_id, period_start, period_end)
);

-- ============================================================
-- TRIGGERS
-- ============================================================

-- Trigger 1: Auto-update collections.total_amount when items change
create or replace function update_collection_total()
returns trigger language plpgsql as $$
declare
  v_collection_id uuid;
begin
  v_collection_id := coalesce(new.collection_id, old.collection_id);
  update collections
  set
    total_amount = (
      select coalesce(sum(subtotal), 0)
      from collection_items
      where collection_id = v_collection_id
    ),
    updated_at = now()
  where id = v_collection_id;
  return coalesce(new, old);
end;
$$;

drop trigger if exists trg_update_collection_total on collection_items;
create trigger trg_update_collection_total
after insert or update or delete on collection_items
for each row execute function update_collection_total();

-- Trigger 2: Update collections.updated_at on any change
create or replace function update_collections_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

drop trigger if exists trg_collections_updated_at on collections;
create trigger trg_collections_updated_at
before update on collections
for each row execute function update_collections_updated_at();

-- Trigger 3: Auto-generate bill_number on period_bills insert
create sequence if not exists period_bill_seq start 1;

create or replace function generate_bill_number()
returns trigger language plpgsql as $$
begin
  if new.bill_number is null then
    new.bill_number := 'BILL-'
      || to_char(new.period_start, 'YYYYMMDD')
      || '-'
      || to_char(new.period_end, 'YYYYMMDD')
      || '-'
      || lpad(nextval('period_bill_seq')::text, 4, '0');
  end if;
  return new;
end;
$$;

drop trigger if exists trg_generate_bill_number on period_bills;
create trigger trg_generate_bill_number
before insert on period_bills
for each row execute function generate_bill_number();

-- ============================================================
-- ROW LEVEL SECURITY
-- ============================================================

-- Helper function to check if current user is admin
create or replace function is_admin()
returns boolean language sql stable security definer as $$
  select coalesce(
    (auth.jwt() -> 'app_metadata' ->> 'role') = 'admin',
    false
  );
$$;

-- Enable RLS on all tables
alter table customers enable row level security;
alter table flowers enable row level security;
alter table flower_prices enable row level security;
alter table app_settings enable row level security;
alter table collections enable row level security;
alter table collection_items enable row level security;
alter table period_bills enable row level security;

-- CUSTOMERS
create policy "Admin full access on customers"
  on customers for all
  using (is_admin())
  with check (is_admin());

create policy "Customer reads own row"
  on customers for select
  using (auth.uid() = auth_user_id);

-- FLOWERS (everyone reads, admin writes)
create policy "Anyone can read flowers"
  on flowers for select
  using (auth.role() = 'authenticated');

create policy "Admin manages flowers"
  on flowers for all
  using (is_admin())
  with check (is_admin());

-- FLOWER PRICES (everyone reads, admin writes)
create policy "Anyone can read flower prices"
  on flower_prices for select
  using (auth.role() = 'authenticated');

create policy "Admin manages flower prices"
  on flower_prices for all
  using (is_admin())
  with check (is_admin());

-- APP SETTINGS (everyone reads, admin writes)
create policy "Anyone can read settings"
  on app_settings for select
  using (auth.role() = 'authenticated');

create policy "Admin manages settings"
  on app_settings for all
  using (is_admin())
  with check (is_admin());

-- COLLECTIONS
create policy "Admin full access on collections"
  on collections for all
  using (is_admin())
  with check (is_admin());

create policy "Customer reads own collections"
  on collections for select
  using (
    customer_id in (
      select id from customers where auth_user_id = auth.uid()
    )
  );

-- COLLECTION ITEMS
create policy "Admin full access on collection_items"
  on collection_items for all
  using (is_admin())
  with check (is_admin());

create policy "Customer reads own collection items"
  on collection_items for select
  using (
    collection_id in (
      select c.id from collections c
      join customers cu on cu.id = c.customer_id
      where cu.auth_user_id = auth.uid()
    )
  );

-- PERIOD BILLS
create policy "Admin full access on period_bills"
  on period_bills for all
  using (is_admin())
  with check (is_admin());

create policy "Customer reads own period bills"
  on period_bills for select
  using (
    customer_id in (
      select id from customers where auth_user_id = auth.uid()
    )
  );
