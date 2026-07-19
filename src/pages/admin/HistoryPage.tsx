import { useState } from 'react'
import { format, subDays } from 'date-fns'
import { useCollectionsByDate } from '@/hooks/useCollections'
import { useAllPeriodBills, useGeneratePeriodBill, useMarkPeriodBillPaid } from '@/hooks/usePeriodBills'
import { useCustomers } from '@/hooks/useCustomers'
import { useMarkCollectionPaid } from '@/hooks/useCollections'
import { useSettings } from '@/hooks/useSettings'
import { formatINR, formatDate, todayISO } from '@/lib/utils'
import { BillView } from '@/components/bill/BillView'
import { CollectionWithItems, PeriodBill } from '@/types'
import { FileText, X, Loader2 } from 'lucide-react'

function StatusBadge({ isPaid }: { isPaid: boolean }) {
  return isPaid ? (
    <span className='text-xs font-semibold text-teal bg-teal/10 px-2 py-0.5 rounded-full'>PAID</span>
  ) : (
    <span className='text-xs font-semibold text-amber-600 bg-amber-50 px-2 py-0.5 rounded-full'>PENDING</span>
  )
}

function DailyBillModal({ collection, onClose }: { collection: CollectionWithItems; onClose: () => void }) {
  return (
    <div className='fixed inset-0 bg-black/40 z-50 flex items-end justify-center' onClick={onClose}>
      <div
        className='bg-white rounded-t-3xl w-full max-w-lg p-6 max-h-[90dvh] overflow-auto'
        onClick={e => e.stopPropagation()}
      >
        <div className='flex justify-between items-center mb-4'>
          <h2 className='font-bold text-gray-900'>Collection Receipt</h2>
          <button onClick={onClose} className='p-2 hover:bg-gray-100 rounded-lg'><X size={20} /></button>
        </div>
        <BillView type='daily' collection={collection} />
      </div>
    </div>
  )
}

export function HistoryPage() {
  const [activeTab, setActiveTab] = useState<'daily' | 'period'>('daily')
  const [selectedDate, setSelectedDate] = useState(todayISO())
  const [selectedCollection, setSelectedCollection] = useState<CollectionWithItems | null>(null)
  const [showGenerateBill, setShowGenerateBill] = useState(false)

  const { data: collections = [], isLoading } = useCollectionsByDate(selectedDate)
  const { data: periodBills = [] } = useAllPeriodBills()
  const { data: customers = [] } = useCustomers()
  const { data: settings } = useSettings()
  const markPaid = useMarkCollectionPaid()
  const markBillPaid = useMarkPeriodBillPaid()
  const generateBill = useGeneratePeriodBill()

  const billingDays = settings?.billing_period_days ?? 15

  // Generate bill state
  const [gbCustomer, setGbCustomer] = useState('')
  const [gbStart, setGbStart] = useState(format(subDays(new Date(), billingDays - 1), 'yyyy-MM-dd'))
  const [gbEnd, setGbEnd] = useState(todayISO())

  async function handleGenerateBill() {
    if (!gbCustomer) return
    await generateBill.mutateAsync({ customerId: gbCustomer, periodStart: gbStart, periodEnd: gbEnd })
    setShowGenerateBill(false)
  }

  return (
    <div className='px-4 py-4'>
      <h1 className='text-xl font-bold text-gray-900 mb-4'>History</h1>

      {/* Tabs */}
      <div className='flex bg-gray-100 rounded-xl p-1 mb-4'>
        {(['daily', 'period'] as const).map(tab => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            className={`flex-1 py-2 rounded-lg text-sm font-medium transition-colors capitalize ${
              activeTab === tab ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-500'
            }`}
          >
            {tab === 'daily' ? 'Daily' : 'By Period'}
          </button>
        ))}
      </div>

      {activeTab === 'daily' && (
        <>
          <input
            type='date'
            value={selectedDate}
            onChange={e => setSelectedDate(e.target.value)}
            className='w-full border border-gray-200 rounded-xl px-3 py-2.5 mb-4 text-base focus:outline-none focus:ring-2 focus:ring-brand/30 focus:border-brand'
          />

          {isLoading ? (
            <div className='space-y-3'>
              {[1, 2, 3].map(i => <div key={i} className='h-16 bg-gray-50 rounded-xl animate-pulse' />)}
            </div>
          ) : collections.length === 0 ? (
            <p className='text-center text-gray-400 py-12'>No collections on {formatDate(selectedDate)}</p>
          ) : (
            <div className='space-y-2'>
              {collections.map(col => (
                <div key={col.id} className='bg-gray-50 rounded-xl p-3'>
                  <div className='flex justify-between items-start mb-2'>
                    <div>
                      <p className='font-semibold text-sm text-gray-900'>{col.customers.name}</p>
                      <p className='text-xs text-gray-400'>
                        {col.collection_items.map(i => i.flowers.name).join(', ')}
                      </p>
                    </div>
                    <div className='text-right'>
                      <p className='font-bold text-sm'>{formatINR(col.total_amount)}</p>
                      <StatusBadge isPaid={col.is_paid} />
                    </div>
                  </div>
                  <div className='flex gap-2'>
                    <button
                      onClick={() => setSelectedCollection(col)}
                      className='flex-1 text-xs text-gray-600 border border-gray-200 rounded-lg py-1.5 hover:bg-gray-100 flex items-center justify-center gap-1'
                    >
                      <FileText size={12} /> View Bill
                    </button>
                    {!col.is_paid && (
                      <button
                        onClick={() => markPaid.mutate(col.id)}
                        disabled={markPaid.isPending}
                        className='flex-1 text-xs text-teal border border-teal/30 rounded-lg py-1.5 hover:bg-teal/5'
                      >
                        Mark Paid
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </>
      )}

      {activeTab === 'period' && (
        <>
          <button
            onClick={() => setShowGenerateBill(true)}
            className='w-full bg-brand text-white rounded-xl py-3 text-sm font-semibold mb-4 hover:bg-brand-light transition-colors'
          >
            + Generate Bill
          </button>

          {periodBills.length === 0 ? (
            <p className='text-center text-gray-400 py-12'>No period bills yet</p>
          ) : (
            <div className='space-y-2'>
              {periodBills.map(bill => (
                <div key={bill.id} className='bg-gray-50 rounded-xl p-3'>
                  <div className='flex justify-between items-start mb-2'>
                    <div>
                      <p className='font-semibold text-sm'>{bill.customers.name}</p>
                      <p className='text-xs text-gray-400'>
                        {formatDate(bill.period_start)} — {formatDate(bill.period_end)}
                      </p>
                    </div>
                    <div className='text-right'>
                      <p className='font-bold text-sm'>{formatINR(bill.total_amount)}</p>
                      <StatusBadge isPaid={bill.is_paid} />
                    </div>
                  </div>
                  {!bill.is_paid && (
                    <button
                      onClick={() => markBillPaid.mutate(bill as PeriodBill)}
                      disabled={markBillPaid.isPending}
                      className='w-full text-xs text-teal border border-teal/30 rounded-lg py-1.5 hover:bg-teal/5'
                    >
                      Mark Paid
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}
        </>
      )}

      {/* Daily bill modal */}
      {selectedCollection && (
        <DailyBillModal
          collection={selectedCollection}
          onClose={() => setSelectedCollection(null)}
        />
      )}

      {/* Generate bill dialog */}
      {showGenerateBill && (
        <div className='fixed inset-0 bg-black/40 z-50 flex items-end justify-center' onClick={() => setShowGenerateBill(false)}>
          <div className='bg-white rounded-t-3xl w-full max-w-lg p-6' onClick={e => e.stopPropagation()}>
            <div className='flex justify-between items-center mb-4'>
              <h2 className='font-bold text-gray-900'>Generate Bill</h2>
              <button onClick={() => setShowGenerateBill(false)} className='p-2 hover:bg-gray-100 rounded-lg'><X size={20} /></button>
            </div>
            <div className='space-y-4'>
              <div>
                <label className='block text-sm font-medium text-gray-700 mb-1'>Customer</label>
                <select
                  value={gbCustomer}
                  onChange={e => setGbCustomer(e.target.value)}
                  className='w-full border border-gray-200 rounded-xl px-3 py-3 focus:outline-none focus:ring-2 focus:ring-brand/30'
                >
                  <option value=''>Select customer...</option>
                  {customers.map(c => (
                    <option key={c.id} value={c.id}>{c.name}</option>
                  ))}
                </select>
              </div>
              <div className='grid grid-cols-2 gap-3'>
                <div>
                  <label className='block text-sm font-medium text-gray-700 mb-1'>From</label>
                  <input type='date' value={gbStart} onChange={e => setGbStart(e.target.value)}
                    className='w-full border border-gray-200 rounded-xl px-3 py-2.5 focus:outline-none focus:ring-2 focus:ring-brand/30' />
                </div>
                <div>
                  <label className='block text-sm font-medium text-gray-700 mb-1'>To</label>
                  <input type='date' value={gbEnd} onChange={e => setGbEnd(e.target.value)}
                    className='w-full border border-gray-200 rounded-xl px-3 py-2.5 focus:outline-none focus:ring-2 focus:ring-brand/30' />
                </div>
              </div>
              <button
                onClick={handleGenerateBill}
                disabled={!gbCustomer || generateBill.isPending}
                className='w-full bg-brand text-white rounded-xl py-3 font-semibold disabled:opacity-50 flex items-center justify-center gap-2'
              >
                {generateBill.isPending && <Loader2 size={18} className='animate-spin' />}
                Generate
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
