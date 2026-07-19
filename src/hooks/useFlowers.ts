import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { supabase } from '@/lib/supabase'
import { queryKeys } from '@/lib/queryKeys'
import { Flower } from '@/types'

export function useFlowers() {
  return useQuery<Flower[]>({
    queryKey: queryKeys.flowers.active,
    queryFn: async () => {
      const { data, error } = await supabase
        .from('flowers')
        .select('*')
        .eq('is_active', true)
        .order('sort_order')
      if (error) throw error
      return data ?? []
    },
  })
}

export function useAllFlowers() {
  return useQuery<Flower[]>({
    queryKey: queryKeys.flowers.all,
    queryFn: async () => {
      const { data, error } = await supabase
        .from('flowers')
        .select('*')
        .order('sort_order')
      if (error) throw error
      return data ?? []
    },
  })
}

export function useAddFlower() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (name: string) => {
      const { error } = await supabase
        .from('flowers')
        .insert({ name })
      if (error) throw error
    },
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: queryKeys.flowers.all })
      void qc.invalidateQueries({ queryKey: queryKeys.flowers.active })
    },
  })
}

export function useUpdateFlower() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async ({ id, ...updates }: Partial<Flower> & { id: string }) => {
      const { error } = await supabase
        .from('flowers')
        .update(updates)
        .eq('id', id)
      if (error) throw error
    },
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: queryKeys.flowers.all })
      void qc.invalidateQueries({ queryKey: queryKeys.flowers.active })
    },
  })
}
