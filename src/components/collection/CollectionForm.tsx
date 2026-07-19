import { useEffect, useState, useCallback } from 'react'
import { useForm, useFieldArray } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Plus, Loader2 } from 'lucide-react'
import { FlowerItemRow } from './FlowerItemRow'
import { useFlowers } from '@/hooks/useFlowers'
import { usePricesToday } from '@/hooks/usePrices'
import { useCustomers } from '@/hooks/useCustomers'
import { useSaveCollection, useCollectionByCustomerDate } from '@/hooks/useCollections'
import { combineWeight, formatINR, todayISO } from '@/lib/utils'
import { Customer } from '@/types'

const schema = z.object({
  items: z.array(z.object({
    flower_id: z.string().min(1, 'Select a flower'),
    kg: z.number().min(0),
    g: z.number().min(0).max(999),
    price_per_kg: z.number(),
  })).min(1, 'Add at least one flower'),
  notes: z.string().optional(),
})

type FormData = z.infer<typeof schema>

const emptyItem = { flower_id: '', kg: 0, g: 0, price_per_kg: 0 }

interface Props {
  initialDate?: string
  onSaved?: (customerName: string, total: number) => void
}

export function CollectionForm({ initialDate, onSaved }: Props) {
  const [date, setDate] = useState(initialDate ?? todayISO())
  const [selectedCustomer, setSelectedCustomer] = useState<Customer | null>(null)
  const [customerSearch, setCustomerSearch] = useState('')
  const [showDropdown, setShowDropdown] = useState(false)

  const { data: flowers = [] } = useFlowers()
  const { data: prices = [] } = usePricesToday()
  const { data: customers = [] } = useCustomers(customerSearch)
  const saveCollection = useSaveCollection()

  const { data: existingCollection } = useCollectionByCustomerDate(
    selectedCustomer?.id ?? '',
    date
  )

  const { register, control, handleSubmit, watch, setValue, reset, formState: { errors } } =
    useForm<FormData>({
      resolver: zodResolver(schema),
      defaultValues: { items: [emptyItem], notes: '' },
    })

  const { fields, append, remove } = useFieldArray({ control, name: 'items' })

  // Pre-fill from existing collection
  useEffect(() => {
    if (existingCollection) {
      const items = existingCollection.collection_items.map(item => {
        const kgVal = Math.floor(item.quantity_kg)
        const gVal = Math.round((item.quantity_kg - kgVal) * 1000)
        return {
          flower_id: item.flower_id,
          kg: kgVal,
          g: gVal,
          price_per_kg: item.price_per_kg,
        }
      })
      reset({ items: items.length > 0 ? items : [emptyItem], notes: existingCollection.notes ?? '' })
    } else if (selectedCustomer) {
      reset({ items: [emptyItem], notes: '' })
    }
  }, [existingCollection, selectedCustomer, reset])

  const items = watch('items')
  const runningTotal = items.reduce((sum, item) => {
    const qty = combineWeight(Number(item.kg ?? 0), Number(item.g ?? 0))
    return sum + qty * (item.price_per_kg ?? 0)
  }, 0)

  const hasNoPriceItems = items.some(item => {
    if (!item.flower_id) return false
    return !prices.find(p => p.flower_id === item.flower_id)
  })

  async function onSubmit(data: FormData) {
    if (!selectedCustomer) return
    const mappedItems = data.items
      .filter(item => item.flower_id)
      .map(item => ({
        flower_id: item.flower_id,
        quantity_kg: combineWeight(Number(item.kg ?? 0), Number(item.g ?? 0)),
        price_per_kg: item.price_per_kg,
      }))
      .filter(item => item.quantity_kg > 0)

    await saveCollection.mutateAsync({
      customerId: selectedCustomer.id,
      date,
      notes: data.notes,
      items: mappedItems,
    })

    onSaved?.(selectedCustomer.name, runningTotal)
    setSelectedCustomer(null)
    setCustomerSearch('')
    reset({ items: [emptyItem], notes: '' })
  }

  const selectCustomer = useCallback((c: Customer) => {
    setSelectedCustomer(c)
    setCustomerSearch(c.name)
    setShowDropdown(false)
  }, [])

  return (
    <form onSubmit={handleSubmit(onSubmit)} className='space-y-4 px-4 py-4'>
      {/* Date */}
      <div>
        <label className='block text-sm font-medium text-gray-700 mb-1'>Date</label>
        <input
          type='date'
          value={date}
          onChange={e => setDate(e.target.value)}
          className='w-full border border-gray-200 rounded-xl px-3 py-2.5 text-base focus:outline-none focus:ring-2 focus:ring-brand/30 focus:border-brand'
        />
      </div>

      {/* Customer search */}
      <div className='relative'>
        <label className='block text-sm font-medium text-gray-700 mb-1'>Customer</label>
        <input
          type='text'
          value={customerSearch}
          onChange={e => {
            setCustomerSearch(e.target.value)
            setShowDropdown(true)
            if (!e.target.value) setSelectedCustomer(null)
          }}
          onFocus={() => setShowDropdown(true)}
          className='w-full border border-gray-200 rounded-xl px-3 py-2.5 text-base focus:outline-none focus:ring-2 focus:ring-brand/30 focus:border-brand'
          placeholder='Search by name or phone...'
          autoComplete='off'
        />
        {showDropdown && customerSearch && customers.length > 0 && (
          <ul className='absolute z-50 w-full bg-white border border-gray-200 rounded-xl shadow-lg mt-1 max-h-48 overflow-auto'>
            {customers.map(c => (
              <li
                key={c.id}
                className='px-4 py-3 hover:bg-orange-50 cursor-pointer text-sm flex justify-between'
                onMouseDown={() => selectCustomer(c)}
              >
                <span className='font-medium'>{c.name}</span>
                <span className='text-gray-400'>{c.phone ?? 'No phone'}</span>
              </li>
            ))}
          </ul>
        )}
      </div>

      {selectedCustomer && (
        <>
          {existingCollection && (
            <p className='text-xs text-amber-600 bg-amber-50 rounded-lg px-3 py-2'>
              Updating today's entry for {selectedCustomer.name}
            </p>
          )}

          {/* Flower rows */}
          <div>
            <label className='block text-sm font-medium text-gray-700 mb-2'>Flowers</label>
            {fields.map((field, index) => (
              <FlowerItemRow
                key={field.id}
                index={index}
                flowers={flowers}
                prices={prices}
                register={register}
                setValue={setValue}
                watch={watch}
                onRemove={() => remove(index)}
                canRemove={fields.length > 1}
              />
            ))}
            {errors.items?.message && (
              <p className='text-red-500 text-sm'>{errors.items.message}</p>
            )}
          </div>

          <button
            type='button'
            onClick={() => append(emptyItem)}
            className='w-full border-2 border-dashed border-gray-200 rounded-xl py-2.5 text-sm text-gray-500 hover:border-brand hover:text-brand transition-colors flex items-center justify-center gap-2'
          >
            <Plus size={16} />
            Add Flower
          </button>

          {/* Running total */}
          <div className='bg-orange-50 rounded-xl px-4 py-3 flex justify-between items-center'>
            <span className='text-sm font-medium text-gray-700'>Total</span>
            <span className='text-lg font-bold text-brand'>{formatINR(runningTotal)}</span>
          </div>

          {/* Notes */}
          <div>
            <label className='block text-sm font-medium text-gray-700 mb-1'>Notes (optional)</label>
            <textarea
              {...register('notes')}
              rows={2}
              className='w-full border border-gray-200 rounded-xl px-3 py-2.5 text-base focus:outline-none focus:ring-2 focus:ring-brand/30 focus:border-brand resize-none'
              placeholder='Any notes...'
            />
          </div>

          {hasNoPriceItems && (
            <div className='bg-red-50 border border-red-200 rounded-xl px-3 py-2 text-sm text-red-600'>
              Some flowers have no price set for today. Please set prices in Settings before saving.
            </div>
          )}

          <button
            type='submit'
            disabled={saveCollection.isPending || hasNoPriceItems}
            className='w-full bg-brand hover:bg-brand-light text-white font-bold py-4 rounded-xl transition-colors disabled:opacity-50 flex items-center justify-center gap-2 text-base'
          >
            {saveCollection.isPending && <Loader2 size={20} className='animate-spin' />}
            Save Collection
          </button>
        </>
      )}
    </form>
  )
}
