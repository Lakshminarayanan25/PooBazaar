import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { supabase } from '@/lib/supabase'
import { createClient } from '@supabase/supabase-js'
import { queryKeys } from '@/lib/queryKeys'
import { Customer, CustomerWithStats } from '@/types'

export function useCustomers(search?: string) {
  return useQuery<CustomerWithStats[]>({
    queryKey: queryKeys.customers.list(search),
    queryFn: async () => {
      let query = supabase
        .from('customers')
        .select('*')
        .eq('is_active', true)
        .order('name')

      if (search) {
        query = query.or(`name.ilike.%${search}%,phone.ilike.%${search}%`)
      }

      const { data, error } = await query
      if (error) throw error
      return data ?? []
    },
  })
}

export function useCustomer(id: string) {
  return useQuery<Customer>({
    queryKey: queryKeys.customers.detail(id),
    queryFn: async () => {
      const { data, error } = await supabase
        .from('customers')
        .select('*')
        .eq('id', id)
        .single()
      if (error) throw error
      return data
    },
    enabled: !!id,
  })
}

async function createAuthUser(phone: string): Promise<string> {
  const cleanPhone = phone.trim().replace(/\s/g, '')
  const supabaseUrl = import.meta.env.VITE_SUPABASE_URL as string
  const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string

  // Create a temporary client that doesn't save the session
  const tempClient = createClient(supabaseUrl, supabaseAnonKey, {
    auth: { persistSession: false, autoRefreshToken: false }
  })

  const { data, error } = await tempClient.auth.signUp({
    phone: cleanPhone,
    password: cleanPhone,
  })

  if (error) throw error
  if (!data.user) throw new Error('Failed to create auth user')
  
  return data.user.id
}

export function useAddCustomer() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async ({ name, phone }: { name: string; phone?: string }) => {
      let auth_user_id: string | null = null

      if (phone) {
        auth_user_id = await createAuthUser(phone)
      }

      const { data, error } = await supabase
        .from('customers')
        .insert({ name, phone: phone ?? null, auth_user_id })
        .select()
        .single()

      if (error) throw error
      return data as Customer
    },
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: queryKeys.customers.all })
    },
  })
}

export function useUpdateCustomer() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async ({
      id,
      name,
      phone,
      currentPhone,
      currentAuthUserId,
    }: {
      id: string
      name?: string
      phone?: string
      currentPhone?: string | null
      currentAuthUserId?: string | null
    }) => {
      const updates: Partial<Customer> = {}
      if (name !== undefined) updates.name = name

      // If adding a phone to a name-only customer
      if (phone && !currentAuthUserId && !currentPhone) {
        const authId = await createAuthUser(phone)
        updates.phone = phone
        updates.auth_user_id = authId
      } else if (phone !== undefined) {
        updates.phone = phone
      }

      const { error } = await supabase
        .from('customers')
        .update(updates)
        .eq('id', id)
      if (error) throw error
    },
    onSuccess: (_data, vars) => {
      void qc.invalidateQueries({ queryKey: queryKeys.customers.all })
      void qc.invalidateQueries({ queryKey: queryKeys.customers.detail(vars.id) })
    },
  })
}

export function useDeactivateCustomer() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase
        .from('customers')
        .update({ is_active: false })
        .eq('id', id)
      if (error) throw error
    },
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: queryKeys.customers.all })
    },
  })
}

export function useCheckCustomerByPhone() {
  return async (phone: string): Promise<Customer | null> => {
    const { data } = await supabase
      .from('customers')
      .select('*')
      .eq('phone', phone)
      .single()
    return data ?? null
  }
}

export function useCustomerByAuthId(authUserId: string | undefined) {
  return useQuery<Customer | null>({
    queryKey: ['customers', 'by-auth', authUserId],
    queryFn: async () => {
      if (!authUserId) return null
      const { data } = await supabase
        .from('customers')
        .select('*')
        .eq('auth_user_id', authUserId)
        .single()
      return data ?? null
    },
    enabled: !!authUserId,
  })
}
