import { useNavigate } from 'react-router-dom'
import { useSession } from '@/hooks/useAuth'
import { useCustomerByAuthId } from '@/hooks/useCustomers'
import { useCollectionsByCustomer } from '@/hooks/useCollections'
import { usePeriodBillsByCustomer } from '@/hooks/usePeriodBills'
import { useSettings } from '@/hooks/useSettings'
import { BillView } from '@/components/bill/BillView'
import { formatINR, formatDate } from '@/lib/utils'
import { CollectionWithItems } from '@/types'
import { useState } from 'react'
import { X, Loader2 } from 'lucide-react'
import { format, subDays, parseISO } from 'date-fns'

function StatusBadge({ isPaid }: { isPaid: boolean }) {
  return isPaid ? (
    <span className='text-xs font-semibold text-teal bg-teal/10 px-2 py-0.5 rounded-full'>PAID</span>
  ) : (
    <span className='text-xs font-semibold text-amber-600 bg-amber-50 px-2 py-0.5 rounded-full'>PENDING</span>
  )
}

export function CustomerHomePage() {
  const navigate = useNavigate()
  const { session } = useSession()
  const { data: customer, isLoading: custLoading } = useCustomerByAuthId(session?.user.id)
  const { data: collections = [], isLoading: colLoading } = useCollectionsByCustomer(customer?.id ?? '')
  const { data: bills = [] } = usePeriodBillsByCustomer(customer?.id ?? '')
  const { data: settings } = useSettings()
  const [selectedCollection, setSelectedCollection] = useState<CollectionWithItems | null>(null)

  const billingDays = settings?.billing_period_days ?? 15
  const periodStart = format(subDays(new Date(), billingDays - 1), 'yyyy-MM-dd')

  const periodCollections = collections.filter(c => c.collection_date >= periodStart)
  const periodEarned = periodCollections.reduce((s, c) => s + Number(c.total_amount), 0)
  const unpaidTotal = collections.filter(c => !c.is_paid).reduce((s, c) => s + Number(c.total_amount), 0)

  if (custLoading || colLoading) {
    return (
      <div className='flex items-center justify-center h-64'>
        <Loader2 className='animate-spin text-teal' size={32} />
      </div>
    )
  }

  if (!customer) return null

  return (
    <div className='px-4 py-6 space-y-6'>
      {/* Greeting */}
      <div>
        <p className='text-sm text-gray-400'>Welcome back</p>
        <h1 className='text-2xl font-bold text-gray-900'>{customer.name}</h1>
      </div>

      {/* Stats */}
      <div className='grid grid-cols-2 gap-3'>
        <div className='bg-teal/10 rounded-2xl p-4'>
          <p className='text-xs text-gray-500 mb-1'>This period earned</p>
          <p className='text-xl font-bold text-gray-900'>{formatINR(periodEarned)}</p>
          <p className='text-xs text-gray-400 mt-0.5'>Last {billingDays} days</p>
        </div>
        <div className={`rounded-2xl p-4 ${unpaidTotal > 0 ? 'bg-amber-50' : 'bg-green-50'}`}>
          {unpaidTotal > 0 ? (
            <>
              <p className='text-xs text-gray-500 mb-1'>Unpaid</p>
              <p className='text-xl font-bold text-amber-700'>{formatINR(unpaidTotal)}</p>
              <span className='text-xs font-semibold text-teal bg-teal/10 px-2 py-0.5 rounded-full'>PENDING</span>
            </>
          ) : (
            <>
              <p className='text-xs text-gray-500 mb-1'>Status</p>
              <p className='text-lg font-bold text-green-700'>All paid ✓</p>
            </>
          )}
        </div>
      </div>

      {/* Recent collections */}
      <div>
        <h2 className='text-sm font-semibold text-gray-700 mb-2'>Recent Collections</h2>
        {collections.length === 0 ? (
          <p className='text-sm text-gray-400 text-center py-8'>No collections yet</p>
        ) : (
          <div className='space-y-2'>
            {collections.slice(0, 10).map(col => (
              <div
                key={col.id}
                className='flex items-center justify-between bg-white rounded-xl px-4 py-3 border border-gray-100 cursor-pointer hover:border-teal/30 transition-colors'
                onClick={() => setSelectedCollection(col)}
              >
                <div>
                  <p className='text-sm font-medium text-gray-900'>{formatDate(col.collection_date)}</p>
                  <p className='text-xs text-gray-400'>
                    {col.collection_items.map(i => `${i.flowers.name}`).join(', ')}
                  </p>
                </div>
                <div className='text-right'>
                  <p className='text-sm font-semibold'>{formatINR(col.total_amount)}</p>
                  <StatusBadge isPaid={col.is_paid} />
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Period bills */}
      {bills.length > 0 && (
        <div>
          <h2 className='text-sm font-semibold text-gray-700 mb-2'>Bills</h2>
          <div className='space-y-2'>
            {bills.slice(0, 3).map(bill => (
              <div
                key={bill.id}
                className='flex items-center justify-between bg-white rounded-xl px-4 py-3 border border-gray-100 cursor-pointer hover:border-teal/30'
                onClick={() => navigate(`/customer/bill/${bill.id}`)}
              >
                <div>
                  <p className='text-xs text-gray-400'>
                    {formatDate(bill.period_start)} — {formatDate(bill.period_end)}
                  </p>
                  <p className='text-sm font-semibold'>{formatINR(bill.total_amount)}</p>
                </div>
                <div className='flex items-center gap-2'>
                  <StatusBadge isPaid={bill.is_paid} />
                  <span className='text-gray-300 text-sm'>›</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Daily bill modal */}
      {selectedCollection && (
        <div className='fixed inset-0 bg-black/40 z-50 flex items-end' onClick={() => setSelectedCollection(null)}>
          <div className='bg-white rounded-t-3xl w-full p-6 max-h-[90dvh] overflow-auto' onClick={e => e.stopPropagation()}>
            <div className='flex justify-between mb-4'>
              <h2 className='font-bold'>Receipt</h2>
              <button onClick={() => setSelectedCollection(null)} className='p-2 hover:bg-gray-100 rounded-lg'><X size={20} /></button>
            </div>
            <BillView type='daily' collection={selectedCollection} />
          </div>
        </div>
      )}
    </div>
  )
}
