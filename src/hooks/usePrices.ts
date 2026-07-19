import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { supabase } from '@/lib/supabase'
import { queryKeys } from '@/lib/queryKeys'
import { FlowerPrice } from '@/types'
import { todayISO } from '@/lib/utils'

export function usePricesByDate(date: string) {
  return useQuery<FlowerPrice[]>({
    queryKey: queryKeys.prices.byDate(date),
    queryFn: async () => {
      const { data, error } = await supabase
        .from('flower_prices')
        .select('*')
        .eq('price_date', date)
      if (error) throw error
      return data ?? []
    },
  })
}

export function usePricesToday() {
  return usePricesByDate(todayISO())
}

export function useSavePrices() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (prices: { flower_id: string; price_per_kg: number; price_date: string }[]) => {
      const { error } = await supabase
        .from('flower_prices')
        .upsert(prices, { onConflict: 'flower_id,price_date' })
      if (error) throw error
    },
    onSuccess: (_data, variables) => {
      const dates = [...new Set(variables.map(v => v.price_date))]
      for (const d of dates) {
        void qc.invalidateQueries({ queryKey: queryKeys.prices.byDate(d) })
      }
      void qc.invalidateQueries({ queryKey: queryKeys.prices.today })
    },
  })
}
