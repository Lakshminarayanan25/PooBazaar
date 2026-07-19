# PooBazaar — Supabase Setup Guide

## Step 1: Run the Database Migration

1. Open your Supabase project dashboard
2. Go to **SQL Editor**
3. Copy the entire contents of `supabase/migrations/001_initial.sql` and run it
4. You should see no errors

## Step 2: Create the Admin User

1. Go to **Authentication → Users → Create new user**
   - Email: `admin@poobazaar.app`
   - Password: `admin123` (change this after first login)
   - Click "Create User"

2. Back in **SQL Editor**, run:
```sql
UPDATE auth.users
SET raw_app_meta_data = jsonb_set(
  coalesce(raw_app_meta_data, '{}'::jsonb),
  '{role}',
  '"admin"'
)
WHERE email = 'admin@poobazaar.app';
```

## Step 3: Seed Sample Data (Optional)

Run `supabase/seed.sql` in the SQL Editor. This adds:
- 5 flowers (Jasmine, Rose, Marigold, Lotus, Chrysanthemum)
- 2 sample customers (1 with phone, 1 name-only)
- Today's prices for 3 flowers

## Step 4: Get Your Environment Variables

1. Go to **Settings → API**
2. Copy:
   - **Project URL** → `VITE_SUPABASE_URL`
   - **anon (public)** key → `VITE_SUPABASE_ANON_KEY`
   - **service_role (secret)** key → `VITE_SUPABASE_SERVICE_ROLE_KEY`

3. Create `.env` in the project root:
```env
VITE_SUPABASE_URL=https://your-project.supabase.co
VITE_SUPABASE_ANON_KEY=eyJ...
VITE_SUPABASE_SERVICE_ROLE_KEY=eyJ...
```

> ⚠️ **Security note**: The service role key is used in the frontend to create customer auth accounts. Do not expose this publicly. For production, consider moving this to a backend function.

## Step 5: Enable Email Auth

1. Go to **Authentication → Providers → Email**
2. Make sure **Enable Email provider** is ON
3. Turn OFF **Confirm email** (customers log in immediately without email verification)

## Step 6: Deploy to Vercel (Optional)

```bash
npm run build
```

Then in Vercel:
- Import the repository
- Add the 3 environment variables above
- Deploy

---

## How Customer Login Works

Customers log in using:
- **Username**: their mobile number (e.g. `9876543210`)
- **Password**: same as mobile number (default)

Internally, the email stored in Supabase Auth is `{phone}@poobazaar.app`.

The admin can reset a customer's password from their detail page (resets to their phone number).
