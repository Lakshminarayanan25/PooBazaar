import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { supabase } from '@/lib/supabase'
import { queryKeys } from '@/lib/queryKeys'
import { PeriodBill, PeriodBillWithCustomer } from '@/types'

export function usePeriodBillsByCustomer(customerId: string) {
  return useQuery<PeriodBillWithCustomer[]>({
    queryKey: queryKeys.periodBills.byCustomer(customerId),
    queryFn: async () => {
      const { data, error } = await supabase
        .from('period_bills')
        .select('*, customers(name, phone)')
        .eq('customer_id', customerId)
        .order('period_start', { ascending: false })
      if (error) throw error
      return (data ?? []) as unknown as PeriodBillWithCustomer[]
    },
    enabled: !!customerId,
  })
}

export function useAllPeriodBills() {
  return useQuery<PeriodBillWithCustomer[]>({
    queryKey: queryKeys.periodBills.all,
    queryFn: async () => {
      const { data, error } = await supabase
        .from('period_bills')
        .select('*, customers(name, phone)')
        .order('created_at', { ascending: false })
      if (error) throw error
      return (data ?? []) as unknown as PeriodBillWithCustomer[]
    },
  })
}

export function usePeriodBillDetail(id: string) {
  return useQuery<PeriodBillWithCustomer>({
    queryKey: queryKeys.periodBills.detail(id),
    queryFn: async () => {
      const { data, error } = await supabase
        .from('period_bills')
        .select('*, customers(name, phone)')
        .eq('id', id)
        .single()
      if (error) throw error
      return data as unknown as PeriodBillWithCustomer
    },
    enabled: !!id,
  })
}

export function useGeneratePeriodBill() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async ({
      customerId,
      periodStart,
      periodEnd,
    }: {
      customerId: string
      periodStart: string
      periodEnd: string
    }) => {
      // Sum collections in range
      const { data: cols, error: colsErr } = await supabase
        .from('collections')
        .select('id, total_amount')
        .eq('customer_id', customerId)
        .gte('collection_date', periodStart)
        .lte('collection_date', periodEnd)
      if (colsErr) throw colsErr

      const total = (cols ?? []).reduce((s, c) => s + Number(c.total_amount), 0)

      const { data, error } = await supabase
        .from('period_bills')
        .upsert(
          {
            customer_id: customerId,
            period_start: periodStart,
            period_end: periodEnd,
            total_amount: total,
          },
          { onConflict: 'customer_id,period_start,period_end' }
        )
        .select()
        .single()

      if (error) throw error
      return data as PeriodBill
    },
    onSuccess: (_data, vars) => {
      void qc.invalidateQueries({ queryKey: queryKeys.periodBills.byCustomer(vars.customerId) })
      void qc.invalidateQueries({ queryKey: queryKeys.periodBills.all })
    },
  })
}

export function useMarkPeriodBillPaid() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (bill: PeriodBill) => {
      // Mark period bill paid
      const { error: billErr } = await supabase
        .from('period_bills')
        .update({ is_paid: true, paid_at: new Date().toISOString() })
        .eq('id', bill.id)
      if (billErr) throw billErr

      // Mark all daily collections in range paid
      const { error: colErr } = await supabase
        .from('collections')
        .update({ is_paid: true, paid_at: new Date().toISOString() })
        .eq('customer_id', bill.customer_id)
        .gte('collection_date', bill.period_start)
        .lte('collection_date', bill.period_end)
      if (colErr) throw colErr
    },
    onSuccess: (_data, bill) => {
      void qc.invalidateQueries({ queryKey: queryKeys.periodBills.all })
      void qc.invalidateQueries({ queryKey: queryKeys.periodBills.byCustomer(bill.customer_id) })
      void qc.invalidateQueries({ queryKey: queryKeys.periodBills.detail(bill.id) })
      void qc.invalidateQueries({ queryKey: queryKeys.collections.all })
      void qc.invalidateQueries({ queryKey: ['collections', 'unpaid-total'] })
    },
  })
}
