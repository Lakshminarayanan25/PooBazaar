# PooBazaar

A mobile-first PWA for managing flower collections from rural growers/suppliers.

## Features

- 📋 Record daily flower pickups (kg + grams per flower)
- 💰 Set daily prices per flower
- 👤 100-200 customer/supplier accounts  
- 🧾 Generate period bills (7/15/30 days, configurable)
- ✅ Mark collections and period bills as paid
- 📱 Customer portal — suppliers view their own history
- 🖨️ Print-ready bill format (A5)
- 📲 Installable PWA (Android + iOS)

## Quick Start

### 1. Setup Supabase

See [SETUP.md](./SETUP.md) for the full guide. In short:
1. Run `supabase/migrations/001_initial.sql` in the Supabase SQL editor
2. Create the admin user via the Auth dashboard
3. Set the admin role via SQL

### 2. Configure Environment

```bash
cp .env.example .env
```

Fill in your Supabase credentials:
```env
VITE_SUPABASE_URL=https://your-project.supabase.co
VITE_SUPABASE_ANON_KEY=your_anon_key
VITE_SUPABASE_SERVICE_ROLE_KEY=your_service_role_key
```

### 3. Install & Run

```bash
npm install
npm run dev
```

Open http://localhost:5173

## Login

| User | URL | Email | Password |
|------|-----|-------|----------|
| Admin | `/login` | `admin@poobazaar.app` | `admin123` |
| Customer | `/customer/login` | Their phone number | Their phone number |

## Stack

- React 19 + Vite 6 + TypeScript (strict)
- Tailwind CSS v4
- Supabase (Auth + PostgreSQL + RLS)
- TanStack Query v5
- React Router v7
- React Hook Form + Zod
- vite-plugin-pwa

## Project Structure

```
src/
├── components/
│   ├── layout/        # AdminLayout, CustomerLayout, ProtectedRoute
│   ├── collection/    # CollectionForm, FlowerItemRow
│   ├── bill/          # BillView (daily + period)
│   └── shared/        # AmountDisplay, WeightDisplay, EmptyState
├── pages/
│   ├── auth/          # AdminLoginPage, CustomerLoginPage
│   ├── admin/         # Dashboard, Collect, History, Customers, Settings
│   └── customer/      # CustomerHome, CustomerBill
├── hooks/             # All data fetching (useFlowers, useCollections, etc.)
├── lib/               # supabase, queryClient, queryKeys, utils
└── types/             # TypeScript interfaces
```

## Build for Production

```bash
npm run build
```

Output is in `dist/` — deploy to Vercel, Netlify, or any static host.
