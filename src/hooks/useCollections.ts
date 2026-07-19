import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { supabase } from '@/lib/supabase'
import { queryKeys } from '@/lib/queryKeys'
import { Collection, CollectionItem, CollectionWithItems } from '@/types'

export function useCollectionsByDate(date: string) {
  return useQuery<CollectionWithItems[]>({
    queryKey: queryKeys.collections.byDate(date),
    queryFn: async () => {
      const { data, error } = await supabase
        .from('collections')
        .select(`
          *,
          customers!inner(name, phone),
          collection_items!inner(
            *,
            flowers!inner(name)
          )
        `)
        .eq('collection_date', date)
        .order('created_at', { ascending: false })
      if (error) throw error
      return (data ?? []) as unknown as CollectionWithItems[]
    },
  })
}

export function useCollectionsByCustomer(customerId: string) {
  return useQuery<CollectionWithItems[]>({
    queryKey: queryKeys.collections.byCustomer(customerId),
    queryFn: async () => {
      const { data, error } = await supabase
        .from('collections')
        .select(`
          *,
          customers!inner(name, phone),
          collection_items(
            *,
            flowers(name)
          )
        `)
        .eq('customer_id', customerId)
        .order('collection_date', { ascending: false })
      if (error) throw error
      return (data ?? []) as unknown as CollectionWithItems[]
    },
    enabled: !!customerId,
  })
}

export function useCollectionByCustomerDate(customerId: string, date: string) {
  return useQuery<CollectionWithItems | null>({
    queryKey: queryKeys.collections.byCustomerDate(customerId, date),
    queryFn: async () => {
      const { data, error } = await supabase
        .from('collections')
        .select(`
          *,
          customers(name, phone),
          collection_items(
            *,
            flowers(name)
          )
        `)
        .eq('customer_id', customerId)
        .eq('collection_date', date)
        .maybeSingle()
      if (error) throw error
      return (data as unknown as CollectionWithItems) ?? null
    },
    enabled: !!customerId && !!date,
  })
}

export function useCollectionDetail(id: string) {
  return useQuery<CollectionWithItems>({
    queryKey: queryKeys.collections.detail(id),
    queryFn: async () => {
      const { data, error } = await supabase
        .from('collections')
        .select(`
          *,
          customers(name, phone),
          collection_items(
            *,
            flowers(name)
          )
        `)
        .eq('id', id)
        .single()
      if (error) throw error
      return data as unknown as CollectionWithItems
    },
    enabled: !!id,
  })
}

interface SaveCollectionInput {
  customerId: string
  date: string
  notes?: string
  items: { flower_id: string; quantity_kg: number; price_per_kg: number }[]
}

export function useSaveCollection() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async ({ customerId, date, notes, items }: SaveCollectionInput) => {
      // Upsert the collection header
      const { data: collData, error: collError } = await supabase
        .from('collections')
        .upsert(
          { customer_id: customerId, collection_date: date, notes: notes ?? null },
          { onConflict: 'customer_id,collection_date' }
        )
        .select()
        .single()

      if (collError) throw collError
      const collection = collData as Collection

      // Delete existing items and re-insert (simpler than upsert)
      const { error: delError } = await supabase
        .from('collection_items')
        .delete()
        .eq('collection_id', collection.id)
      if (delError) throw delError

      // Insert new items
      if (items.length > 0) {
        const { error: itemsError } = await supabase
          .from('collection_items')
          .insert(items.map(item => ({ ...item, collection_id: collection.id })))
        if (itemsError) throw itemsError
      }

      return collection
    },
    onSuccess: (_data, vars) => {
      void qc.invalidateQueries({ queryKey: queryKeys.collections.byDate(vars.date) })
      void qc.invalidateQueries({ queryKey: queryKeys.collections.byCustomer(vars.customerId) })
      void qc.invalidateQueries({ queryKey: queryKeys.collections.byCustomerDate(vars.customerId, vars.date) })
      void qc.invalidateQueries({ queryKey: queryKeys.collections.todayStats })
    },
  })
}

export function useMarkCollectionPaid() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase
        .from('collections')
        .update({ is_paid: true, paid_at: new Date().toISOString() })
        .eq('id', id)
      if (error) throw error
    },
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: queryKeys.collections.all })
    },
  })
}

export function useTodayStats(date: string) {
  return useQuery({
    queryKey: queryKeys.collections.todayStats,
    queryFn: async () => {
      const { data, error } = await supabase
        .from('collections')
        .select('total_amount, is_paid')
        .eq('collection_date', date)
      if (error) throw error
      const rows = data ?? []
      return {
        count: rows.length,
        totalToday: rows.reduce((s, r) => s + Number(r.total_amount), 0),
        unpaidTotal: rows.filter(r => !r.is_paid).reduce((s, r) => s + Number(r.total_amount), 0),
      }
    },
  })
}

export function useUnpaidTotal() {
  return useQuery({
    queryKey: ['collections', 'unpaid-total'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('collections')
        .select('total_amount')
        .eq('is_paid', false)
      if (error) throw error
      return (data ?? []).reduce((s, r) => s + Number(r.total_amount), 0)
    },
  })
}
