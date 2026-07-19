-- ============================================================
-- PooBazaar Seed Data
-- Run AFTER 001_initial.sql in Supabase SQL Editor
-- ============================================================

-- Step 1: Create admin user in Supabase Auth
-- Go to Supabase Dashboard > Authentication > Users > Add User
-- Email: admin@poobazaar.app   Password: admin123
-- Then run this to set the role:
-- UPDATE auth.users SET raw_app_meta_data = '{"provider":"email","providers":["email"],"role":"admin"}' WHERE email = 'admin@poobazaar.app';

-- Step 2: Flowers
insert into flowers (name, is_active, sort_order) values
  ('Jasmine', true, 1),
  ('Rose', true, 2),
  ('Marigold', true, 3),
  ('Lotus', true, 4),
  ('Chrysanthemum', true, 5)
on conflict (name) do nothing;

-- Step 3: Sample customers
-- Customer 1: with phone (will need auth user created manually or via the app)
-- Customer 2: name only (no login)
insert into customers (name, phone, auth_user_id, is_active) values
  ('Ravi Kumar', '9876543210', null, true),   -- Update auth_user_id after creating auth user
  ('Lakshmi Devi', null, null, true)          -- Name-only, cannot log in
on conflict (name) do nothing;

-- Step 4: Sample flower prices for today
insert into flower_prices (flower_id, price_per_kg, price_date)
select id, 80.00, current_date from flowers where name = 'Jasmine'
on conflict (flower_id, price_date) do nothing;

insert into flower_prices (flower_id, price_per_kg, price_date)
select id, 120.00, current_date from flowers where name = 'Rose'
on conflict (flower_id, price_date) do nothing;

insert into flower_prices (flower_id, price_per_kg, price_date)
select id, 40.00, current_date from flowers where name = 'Marigold'
on conflict (flower_id, price_date) do nothing;

-- ============================================================
-- HOW TO CREATE THE ADMIN AUTH USER:
--
-- 1. In Supabase Dashboard, go to:
--    Authentication > Users > Create new user
--    Email: admin@poobazaar.app
--    Password: admin123
--    Click "Create User"
--
-- 2. Then run this SQL to set the admin role:
--    UPDATE auth.users
--    SET raw_app_meta_data = jsonb_set(
--      coalesce(raw_app_meta_data, '{}'::jsonb),
--      '{role}',
--      '"admin"'
--    )
--    WHERE email = 'admin@poobazaar.app';
--
-- HOW TO CREATE A CUSTOMER AUTH USER (for Ravi Kumar):
-- 1. In the app: Add customer with phone 9876543210 — this auto-creates the auth user
-- OR manually:
--    In Supabase Dashboard > Authentication > Users > Create new user
--    Email: 9876543210@poobazaar.app
--    Password: 9876543210
--    Then update customers table with the resulting auth_user_id
-- ============================================================
