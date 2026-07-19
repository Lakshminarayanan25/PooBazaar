import { useEffect } from 'react'
import { UseFormRegister, UseFormSetValue, UseFormWatch } from 'react-hook-form'
import { Trash2 } from 'lucide-react'
import { Flower, FlowerPrice } from '@/types'
import { formatINR, combineWeight, splitWeight } from '@/lib/utils'

interface CollectionFormData {
  items: {
    flower_id: string
    kg: number
    g: number
    price_per_kg: number
  }[]
  notes: string
}

interface Props {
  index: number
  flowers: Flower[]
  prices: FlowerPrice[]
  register: UseFormRegister<CollectionFormData>
  setValue: UseFormSetValue<CollectionFormData>
  watch: UseFormWatch<CollectionFormData>
  onRemove: () => void
  canRemove: boolean
}

export function FlowerItemRow({
  index,
  flowers,
  prices,
  register,
  setValue,
  watch,
  onRemove,
  canRemove,
}: Props) {
  const flowerId = watch(`items.${index}.flower_id`)
  const kg = watch(`items.${index}.kg`) ?? 0
  const g = watch(`items.${index}.g`) ?? 0
  const pricePerKg = watch(`items.${index}.price_per_kg`) ?? 0

  const selectedFlowerPrice = prices.find(p => p.flower_id === flowerId)
  const hasNoPrice = !!flowerId && !selectedFlowerPrice

  useEffect(() => {
    if (selectedFlowerPrice) {
      setValue(`items.${index}.price_per_kg`, selectedFlowerPrice.price_per_kg)
    } else {
      setValue(`items.${index}.price_per_kg`, 0)
    }
  }, [flowerId, selectedFlowerPrice, index, setValue])

  const quantityKg = combineWeight(Number(kg), Number(g))
  const subtotal = quantityKg * pricePerKg

  return (
    <div className={`rounded-xl border p-3 mb-2 transition-colors ${
      hasNoPrice ? 'border-red-200 bg-red-50' : 'border-gray-100 bg-gray-50'
    }`}>
      <div className='flex items-center gap-2 mb-2'>
        <select
          {...register(`items.${index}.flower_id`)}
          className='flex-1 bg-white border border-gray-200 rounded-lg px-2 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand/30 focus:border-brand'
        >
          <option value=''>Select flower...</option>
          {flowers.map(f => (
            <option key={f.id} value={f.id}>{f.name}</option>
          ))}
        </select>
        {canRemove && (
          <button
            type='button'
            onClick={onRemove}
            className='p-2 text-gray-400 hover:text-red-500 transition-colors rounded-lg hover:bg-red-50'
          >
            <Trash2 size={16} />
          </button>
        )}
      </div>

      <div className='grid grid-cols-2 gap-2'>
        {/* kg + g inputs */}
        <div className='flex items-center gap-1'>
          <input
            type='number'
            min='0'
            step='1'
            {...register(`items.${index}.kg`, { valueAsNumber: true })}
            className='w-16 bg-white border border-gray-200 rounded-lg px-2 py-2 text-sm text-center focus:outline-none focus:ring-2 focus:ring-brand/30 focus:border-brand'
            placeholder='0'
          />
          <span className='text-xs text-gray-500'>kg</span>
          <input
            type='number'
            min='0'
            max='999'
            step='1'
            {...register(`items.${index}.g`, { valueAsNumber: true })}
            className='w-16 bg-white border border-gray-200 rounded-lg px-2 py-2 text-sm text-center focus:outline-none focus:ring-2 focus:ring-brand/30 focus:border-brand'
            placeholder='0'
          />
          <span className='text-xs text-gray-500'>g</span>
        </div>

        {/* Price + subtotal */}
        <div className='flex items-center justify-end gap-2'>
          <span className='text-xs text-gray-500'>
            {pricePerKg > 0 ? `${formatINR(pricePerKg)}/kg` : ''}
          </span>
          <span className='text-sm font-semibold text-gray-800'>
            {quantityKg > 0 && pricePerKg > 0 ? `= ${formatINR(subtotal)}` : ''}
          </span>
        </div>
      </div>

      {hasNoPrice && (
        <p className='text-red-500 text-xs mt-1'>No price set for this flower today</p>
      )}
    </div>
  )
}
