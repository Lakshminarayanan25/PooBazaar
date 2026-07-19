import { Link, useNavigate } from 'react-router-dom'
import { Plus, TrendingUp, Clock, Tag } from 'lucide-react'
import { useTodayStats, useUnpaidTotal, useCollectionsByDate } from '@/hooks/useCollections'
import { usePricesToday } from '@/hooks/usePrices'
import { useFlowers } from '@/hooks/useFlowers'
import { formatINR, formatDate, todayISO } from '@/lib/utils'

export function DashboardPage() {
  const today = todayISO()
  const navigate = useNavigate()

  const { data: stats } = useTodayStats(today)
  const { data: unpaidTotal } = useUnpaidTotal()
  const { data: todayCollections = [], isLoading } = useCollectionsByDate(today)
  const { data: flowers = [] } = useFlowers()
  const { data: prices = [] } = usePricesToday()

  const pricesSet = flowers.filter(f => prices.some(p => p.flower_id === f.id)).length
  const pricesTotal = flowers.length
  const pricesComplete = pricesSet === pricesTotal && pricesTotal > 0

  return (
    <div className='px-4 py-6 space-y-6'>
      {/* Date */}
      <div>
        <p className='text-sm text-gray-400 font-medium'>Today</p>
        <h1 className='text-3xl font-bold text-gray-900'>{formatDate(today)}</h1>
      </div>

      {/* Stat cards */}
      <div className='grid grid-cols-2 gap-3'>
        <div className='bg-orange-50 rounded-2xl p-4'>
          <div className='flex items-center gap-2 mb-2'>
            <TrendingUp size={18} className='text-brand' />
            <span className='text-xs font-medium text-gray-500'>Collected Today</span>
          </div>
          <p className='text-xl font-bold text-gray-900'>{formatINR(stats?.totalToday ?? 0)}</p>
          <p className='text-xs text-gray-500 mt-0.5'>{stats?.count ?? 0} suppliers</p>
        </div>

        <div className={`rounded-2xl p-4 ${(unpaidTotal ?? 0) > 0 ? 'bg-amber-50' : 'bg-gray-50'}`}>
          <div className='flex items-center gap-2 mb-2'>
            <Clock size={18} className={(unpaidTotal ?? 0) > 0 ? 'text-amber' : 'text-gray-400'} />
            <span className='text-xs font-medium text-gray-500'>Unpaid Total</span>
          </div>
          <p className='text-xl font-bold text-gray-900'>{formatINR(unpaidTotal ?? 0)}</p>
          <p className='text-xs text-gray-400 mt-0.5'>outstanding</p>
        </div>
      </div>

      {/* Prices card */}
      <div className={`rounded-2xl p-4 border ${
        pricesComplete ? 'border-green-100 bg-green-50' : 'border-amber-100 bg-amber-50'
      }`}>
        <div className='flex items-center justify-between'>
          <div className='flex items-center gap-2'>
            <Tag size={16} className={pricesComplete ? 'text-green-500' : 'text-amber-500'} />
            <span className='text-sm font-medium text-gray-700'>
              Prices today: {pricesSet}/{pricesTotal} set
            </span>
          </div>
          {!pricesComplete && (
            <Link
              to='/admin/settings'
              className='text-xs font-semibold text-brand hover:underline'
            >
              Set Now →
            </Link>
          )}
        </div>
      </div>

      {/* Today's collections */}
      <div>
        <h2 className='text-base font-semibold text-gray-800 mb-3'>Today's Collections</h2>
        {isLoading ? (
          <div className='space-y-3'>
            {[1, 2, 3].map(i => (
              <div key={i} className='h-14 bg-gray-50 rounded-xl animate-pulse' />
            ))}
          </div>
        ) : todayCollections.length === 0 ? (
          <p className='text-sm text-gray-400 text-center py-8'>No collections today yet</p>
        ) : (
          <div className='space-y-2'>
            {todayCollections.map(col => (
              <div
                key={col.id}
                className='flex items-center justify-between bg-gray-50 rounded-xl px-4 py-3 cursor-pointer hover:bg-orange-50 transition-colors'
                onClick={() => navigate(`/admin/customers/${col.customer_id}`)}
              >
                <div>
                  <p className='font-medium text-gray-900 text-sm'>{col.customers.name}</p>
                  <p className='text-xs text-gray-400'>
                    {col.collection_items.length} flower{col.collection_items.length !== 1 ? 's' : ''}
                  </p>
                </div>
                <div className='text-right'>
                  <p className='font-semibold text-sm text-gray-900'>{formatINR(col.total_amount)}</p>
                  {col.is_paid ? (
                    <span className='text-xs font-medium text-teal'>PAID</span>
                  ) : (
                    <span className='text-xs font-medium text-amber-500'>PENDING</span>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* FAB */}
      <button
        onClick={() => navigate('/admin/collect')}
        className='fixed bottom-24 right-4 w-14 h-14 bg-brand text-white rounded-2xl shadow-lg flex items-center justify-center hover:bg-brand-light transition-colors'
        aria-label='Add collection'
      >
        <Plus size={24} />
      </button>
    </div>
  )
}
