import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Search, Plus, X, Loader2, UserX } from 'lucide-react'
import { useCustomers, useAddCustomer } from '@/hooks/useCustomers'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { supabase } from '@/lib/supabase'
import { formatDate } from '@/lib/utils'

const schema = z.object({
  name: z.string().min(1, 'Name is required'),
  phone: z.string().optional(),
})
type FormData = z.infer<typeof schema>

export function CustomersPage() {
  const navigate = useNavigate()
  const [search, setSearch] = useState('')
  const [showAdd, setShowAdd] = useState(false)
  const [nameError, setNameError] = useState<string | null>(null)

  const { data: customers = [], isLoading } = useCustomers(search)
  const addCustomer = useAddCustomer()

  const { register, handleSubmit, reset, formState: { errors, isSubmitting } } =
    useForm<FormData>({ resolver: zodResolver(schema) })

  async function onSubmit(data: FormData) {
    setNameError(null)
    // Check name uniqueness
    const { data: existing } = await supabase
      .from('customers')
      .select('id')
      .eq('name', data.name)
      .maybeSingle()

    if (existing) {
      setNameError('A customer with this name already exists')
      return
    }

    await addCustomer.mutateAsync({ name: data.name, phone: data.phone || undefined })
    reset()
    setShowAdd(false)
  }

  return (
    <div className='px-4 py-4'>
      <div className='flex items-center justify-between mb-4'>
        <h1 className='text-xl font-bold text-gray-900'>Customers</h1>
        <button
          onClick={() => setShowAdd(true)}
          className='bg-brand text-white rounded-xl px-4 py-2 text-sm font-semibold flex items-center gap-1 hover:bg-brand-light'
        >
          <Plus size={16} /> Add
        </button>
      </div>

      {/* Search */}
      <div className='relative mb-4'>
        <Search size={16} className='absolute left-3 top-1/2 -translate-y-1/2 text-gray-400' />
        <input
          type='text'
          value={search}
          onChange={e => setSearch(e.target.value)}
          placeholder='Search by name or phone...'
          className='w-full border border-gray-200 rounded-xl pl-9 pr-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-brand/30 focus:border-brand'
        />
      </div>

      {/* List */}
      {isLoading ? (
        <div className='space-y-3'>
          {[1, 2, 3, 4].map(i => <div key={i} className='h-16 bg-gray-50 rounded-xl animate-pulse' />)}
        </div>
      ) : customers.length === 0 ? (
        <div className='text-center py-16'>
          <UserX size={40} className='mx-auto text-gray-200 mb-3' />
          <p className='text-gray-400'>No customers found</p>
        </div>
      ) : (
        <div className='space-y-2'>
          {customers.map(c => (
            <div
              key={c.id}
              className='flex items-center justify-between bg-gray-50 rounded-xl px-4 py-3 cursor-pointer hover:bg-orange-50 transition-colors'
              onClick={() => navigate(`/admin/customers/${c.id}`)}
            >
              <div>
                <p className='font-semibold text-sm text-gray-900'>{c.name}</p>
                <p className='text-xs text-gray-400'>{c.phone ?? '— No phone'}</p>
              </div>
              <div className='text-right'>
                {!c.auth_user_id && (
                  <span className='text-xs text-amber-600 bg-amber-50 px-2 py-0.5 rounded-full'>No login</span>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Add customer modal */}
      {showAdd && (
        <div className='fixed inset-0 bg-black/40 z-50 flex items-end justify-center' onClick={() => setShowAdd(false)}>
          <div className='bg-white rounded-t-3xl w-full max-w-lg p-6' onClick={e => e.stopPropagation()}>
            <div className='flex justify-between items-center mb-4'>
              <h2 className='font-bold text-gray-900'>Add Customer</h2>
              <button onClick={() => setShowAdd(false)} className='p-2 hover:bg-gray-100 rounded-lg'><X size={20} /></button>
            </div>
            <form onSubmit={handleSubmit(onSubmit)} className='space-y-4' noValidate>
              <div>
                <label className='block text-sm font-medium text-gray-700 mb-1'>Name *</label>
                <input
                  type='text'
                  {...register('name')}
                  className='w-full border border-gray-200 rounded-xl px-3 py-3 focus:outline-none focus:ring-2 focus:ring-brand/30 focus:border-brand'
                  placeholder='Ravi Kumar'
                />
                {errors.name && <p className='text-red-500 text-sm mt-1'>{errors.name.message}</p>}
                {nameError && <p className='text-red-500 text-sm mt-1'>{nameError}</p>}
              </div>
              <div>
                <label className='block text-sm font-medium text-gray-700 mb-1'>Phone (optional)</label>
                <input
                  type='tel'
                  {...register('phone')}
                  className='w-full border border-gray-200 rounded-xl px-3 py-3 focus:outline-none focus:ring-2 focus:ring-brand/30 focus:border-brand'
                  placeholder='9876543210'
                />
                <p className='text-xs text-gray-400 mt-1'>
                  Without a phone number, this customer cannot log in.
                </p>
              </div>
              <button
                type='submit'
                disabled={isSubmitting || addCustomer.isPending}
                className='w-full bg-brand text-white rounded-xl py-3 font-semibold disabled:opacity-50 flex items-center justify-center gap-2'
              >
                {(isSubmitting || addCustomer.isPending) && <Loader2 size={18} className='animate-spin' />}
                Add Customer
              </button>
              {addCustomer.isError && (
                <p className='text-red-500 text-sm text-center'>Failed to add customer. Try again.</p>
              )}
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
