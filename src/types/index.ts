export type Role = 'admin' | 'customer'

export interface Customer {
  id: string
  name: string
  phone: string | null
  auth_user_id: string | null
  is_active: boolean
  created_at: string
}

export interface Flower {
  id: string
  name: string
  is_active: boolean
  sort_order: number
}

export interface FlowerPrice {
  id: string
  flower_id: string
  price_per_kg: number
  price_date: string
}

export interface Collection {
  id: string
  customer_id: string
  collection_date: string
  notes: string | null
  total_amount: number
  is_paid: boolean
  paid_at: string | null
  created_at: string
  updated_at: string
}

export interface CollectionItem {
  id: string
  collection_id: string
  flower_id: string
  quantity_kg: number
  price_per_kg: number
  subtotal: number
}

export interface PeriodBill {
  id: string
  customer_id: string
  period_start: string
  period_end: string
  total_amount: number
  is_paid: boolean
  paid_at: string | null
  bill_number: string | null
  created_at: string
}

export interface AppSettings {
  billing_period_days: number
  brand_color: string
  app_name: string
}

// Extended types with joins
export interface CollectionWithItems extends Collection {
  collection_items: (CollectionItem & { flowers: Pick<Flower, 'name'> })[]
  customers: Pick<Customer, 'name' | 'phone'>
}

export interface PeriodBillWithCustomer extends PeriodBill {
  customers: Pick<Customer, 'name' | 'phone'>
}

export interface CustomerWithStats extends Customer {
  outstanding_amount?: number
  last_collection_date?: string | null
}
