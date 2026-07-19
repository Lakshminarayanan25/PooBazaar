import { useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { ArrowLeft, Edit2, Plus, X, Loader2, Phone } from 'lucide-react'
import { useCustomer, useUpdateCustomer, useDeactivateCustomer } from '@/hooks/useCustomers'
import { useCollectionsByCustomer } from '@/hooks/useCollections'
import { usePeriodBillsByCustomer, useGeneratePeriodBill, useMarkPeriodBillPaid } from '@/hooks/usePeriodBills'
import { useSettings } from '@/hooks/useSettings'
import { BillView } from '@/components/bill/BillView'
import { formatINR, formatDate, todayISO } from '@/lib/utils'
import { format, subDays } from 'date-fns'
import { PeriodBill, CollectionWithItems, PeriodBillWithCustomer } from '@/types'

function StatusBadge({ isPaid }: { isPaid: boolean }) {
  return isPaid ? (
    <span className='text-xs font-semibold text-teal bg-teal/10 px-2 py-0.5 rounded-full'>PAID</span>
  ) : (
    <span className='text-xs font-semibold text-amber-600 bg-amber-50 px-2 py-0.5 rounded-full'>PENDING</span>
  )
}

export function CustomerDetailPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()

  const { data: customer, isLoading } = useCustomer(id!)
  const { data: collections = [] } = useCollectionsByCustomer(id!)
  const { data: periodBills = [] } = usePeriodBillsByCustomer(id!)
  const { data: settings } = useSettings()
  const updateCustomer = useUpdateCustomer()
  const deactivate = useDeactivateCustomer()
  const generateBill = useGeneratePeriodBill()
  const markBillPaid = useMarkPeriodBillPaid()

  const [showEditName, setShowEditName] = useState(false)
  const [showAddPhone, setShowAddPhone] = useState(false)
  const [showGenerateBill, setShowGenerateBill] = useState(false)
  const [selectedBill, setSelectedBill] = useState<PeriodBillWithCustomer | null>(null)
  const [selectedCollection, setSelectedCollection] = useState<CollectionWithItems | null>(null)

  const [editName, setEditName] = useState('')
  const [editPhone, setEditPhone] = useState('')
  const [editError, setEditError] = useState<string | null>(null)

  const billingDays = settings?.billing_period_days ?? 15
  const [gbStart, setGbStart] = useState(format(subDays(new Date(), billingDays - 1), 'yyyy-MM-dd'))
  const [gbEnd, setGbEnd] = useState(todayISO())

  const totalUnpaid = collections.filter(c => !c.is_paid).reduce((s, c) => s + Number(c.total_amount), 0)
  const totalEarned = collections.reduce((s, c) => s + Number(c.total_amount), 0)

  async function handleResetPassword() {
    alert('Security Notice: Since the app runs in the browser, passwords cannot be reset from here.\n\nPlease go to your Supabase Dashboard -> Authentication -> Users, and type the new password there.')
  }

  async function handleDeactivate() {
    if (!confirm('Deactivate this customer?')) return
    await deactivate.mutateAsync(id!)
    navigate('/admin/customers')
  }

  if (isLoading) return <div className='flex items-center justify-center h-64'><Loader2 className='animate-spin text-brand' /></div>
  if (!customer) return <div className='p-4'>Customer not found</div>

  return (
    <div className='px-4 py-4 space-y-5'>
      {/* Header */}
      <div className='flex items-center gap-3'>
        <button onClick={() => navigate('/admin/customers')} className='p-2 hover:bg-gray-100 rounded-xl'>
          <ArrowLeft size={20} />
        </button>
        <div className='flex-1'>
          <h1 className='text-xl font-bold text-gray-900'>{customer.name}</h1>
          <p className='text-sm text-gray-400'>{customer.phone ?? 'No phone'}</p>
        </div>
        <button onClick={() => { setEditName(customer.name); setShowEditName(true) }} className='p-2 hover:bg-gray-100 rounded-xl'>
          <Edit2 size={18} className='text-gray-500' />
        </button>
      </div>

      {/* Stats */}
      <div className='grid grid-cols-2 gap-3'>
        <div className='bg-orange-50 rounded-2xl p-4'>
          <p className='text-xs text-gray-500 mb-1'>Total Earned</p>
          <p className='text-lg font-bold text-gray-900'>{formatINR(totalEarned)}</p>
        </div>
        <div className={`rounded-2xl p-4 ${totalUnpaid > 0 ? 'bg-amber-50' : 'bg-green-50'}`}>
          <p className='text-xs text-gray-500 mb-1'>Unpaid</p>
          <p className={`text-lg font-bold ${totalUnpaid > 0 ? 'text-amber-700' : 'text-green-700'}`}>
            {formatINR(totalUnpaid)}
          </p>
        </div>
      </div>

      {/* No login warning */}
      {!customer.auth_user_id && (
        <div className='bg-amber-50 border border-amber-200 rounded-xl p-3 flex items-center justify-between'>
          <p className='text-sm text-amber-700'>This customer cannot log in (no phone)</p>
          <button
            onClick={() => setShowAddPhone(true)}
            className='text-xs font-semibold text-brand flex items-center gap-1'
          >
            <Plus size={12} /> Add Phone
          </button>
        </div>
      )}

      {/* Actions */}
      <div className='flex gap-2 flex-wrap'>
        <button
          onClick={() => setShowGenerateBill(true)}
          className='flex-1 bg-brand text-white rounded-xl py-2.5 text-sm font-semibold hover:bg-brand-light'
        >
          Generate Bill
        </button>
        {customer.phone && customer.auth_user_id && (
          <button
            onClick={handleResetPassword}
            className='px-3 border border-gray-200 rounded-xl text-sm text-gray-600 hover:bg-gray-50'
          >
            Reset Password
          </button>
        )}
        <button
          onClick={handleDeactivate}
          className='px-3 border border-red-100 text-red-500 rounded-xl text-sm hover:bg-red-50'
        >
          Deactivate
        </button>
      </div>

      {/* Period bills */}
      {periodBills.length > 0 && (
        <div>
          <h2 className='text-sm font-semibold text-gray-700 mb-2'>Period Bills</h2>
          <div className='space-y-2'>
            {periodBills.map(bill => (
              <div key={bill.id} className='bg-gray-50 rounded-xl p-3'>
                <div className='flex justify-between items-start mb-2'>
                  <div>
                    <p className='text-xs text-gray-500'>{formatDate(bill.period_start)} — {formatDate(bill.period_end)}</p>
                    <p className='font-semibold text-sm'>{formatINR(bill.total_amount)}</p>
                  </div>
                  <StatusBadge isPaid={bill.is_paid} />
                </div>
                <div className='flex gap-2'>
                  <button
                    onClick={() => setSelectedBill(bill as PeriodBillWithCustomer)}
                    className='flex-1 text-xs border border-gray-200 rounded-lg py-1.5 text-gray-600 hover:bg-gray-100'
                  >
                    View Bill
                  </button>
                  {!bill.is_paid && (
                    <button
                      onClick={() => markBillPaid.mutate(bill as PeriodBill)}
                      className='flex-1 text-xs border border-teal/30 text-teal rounded-lg py-1.5 hover:bg-teal/5'
                    >
                      Mark Paid
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Collection history */}
      <div>
        <h2 className='text-sm font-semibold text-gray-700 mb-2'>Collection History</h2>
        {collections.length === 0 ? (
          <p className='text-sm text-gray-400 text-center py-8'>No collections yet</p>
        ) : (
          <div className='space-y-2'>
            {collections.slice(0, 20).map(col => (
              <div
                key={col.id}
                className='flex items-center justify-between bg-gray-50 rounded-xl px-4 py-3 cursor-pointer hover:bg-orange-50'
                onClick={() => setSelectedCollection(col)}
              >
                <div>
                  <p className='text-sm font-medium text-gray-900'>{formatDate(col.collection_date)}</p>
                  <p className='text-xs text-gray-400'>{col.collection_items.map(i => i.flowers.name).join(', ')}</p>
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

      {/* Edit name modal */}
      {showEditName && (
        <div className='fixed inset-0 bg-black/40 z-50 flex items-end' onClick={() => setShowEditName(false)}>
          <div className='bg-white rounded-t-3xl w-full p-6' onClick={e => e.stopPropagation()}>
            <div className='flex justify-between mb-4'><h2 className='font-bold'>Edit Name</h2><button onClick={() => setShowEditName(false)}><X size={20} /></button></div>
            <input type='text' value={editName} onChange={e => setEditName(e.target.value)}
              className='w-full border border-gray-200 rounded-xl px-3 py-3 mb-1 focus:outline-none focus:ring-2 focus:ring-brand/30' />
            {editError && <p className='text-red-500 text-sm mb-2'>{editError}</p>}
            <button
              onClick={async () => {
                setEditError(null)
                await updateCustomer.mutateAsync({ id: id!, name: editName })
                setShowEditName(false)
              }}
              className='w-full bg-brand text-white rounded-xl py-3 font-semibold mt-2'
            >
              Save
            </button>
          </div>
        </div>
      )}

      {/* Add phone modal */}
      {showAddPhone && (
        <div className='fixed inset-0 bg-black/40 z-50 flex items-end' onClick={() => setShowAddPhone(false)}>
          <div className='bg-white rounded-t-3xl w-full p-6' onClick={e => e.stopPropagation()}>
            <div className='flex justify-between mb-4'>
              <h2 className='font-bold flex items-center gap-2'><Phone size={18} /> Add Phone Number</h2>
              <button onClick={() => setShowAddPhone(false)}><X size={20} /></button>
            </div>
            <input type='tel' value={editPhone} onChange={e => setEditPhone(e.target.value)}
              className='w-full border border-gray-200 rounded-xl px-3 py-3 mb-3 focus:outline-none focus:ring-2 focus:ring-brand/30'
              placeholder='9876543210' />
            <p className='text-xs text-gray-400 mb-4'>This will create a login account. Default password = phone number.</p>
            <button
              onClick={async () => {
                if (!editPhone) return
                await updateCustomer.mutateAsync({
                  id: id!,
                  phone: editPhone,
                  currentPhone: customer.phone,
                  currentAuthUserId: customer.auth_user_id,
                })
                setShowAddPhone(false)
              }}
              disabled={!editPhone || updateCustomer.isPending}
              className='w-full bg-brand text-white rounded-xl py-3 font-semibold disabled:opacity-50 flex items-center justify-center gap-2'
            >
              {updateCustomer.isPending && <Loader2 size={18} className='animate-spin' />}
              Save & Create Login
            </button>
          </div>
        </div>
      )}

      {/* Generate bill modal */}
      {showGenerateBill && (
        <div className='fixed inset-0 bg-black/40 z-50 flex items-end' onClick={() => setShowGenerateBill(false)}>
          <div className='bg-white rounded-t-3xl w-full p-6' onClick={e => e.stopPropagation()}>
            <div className='flex justify-between mb-4'><h2 className='font-bold'>Generate Bill</h2><button onClick={() => setShowGenerateBill(false)}><X size={20} /></button></div>
            <div className='grid grid-cols-2 gap-3 mb-4'>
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
              onClick={async () => {
                await generateBill.mutateAsync({ customerId: id!, periodStart: gbStart, periodEnd: gbEnd })
                setShowGenerateBill(false)
              }}
              disabled={generateBill.isPending}
              className='w-full bg-brand text-white rounded-xl py-3 font-semibold disabled:opacity-50 flex items-center justify-center gap-2'
            >
              {generateBill.isPending && <Loader2 size={18} className='animate-spin' />}
              Generate
            </button>
          </div>
        </div>
      )}

      {/* Period bill view modal */}
      {selectedBill && (
        <div className='fixed inset-0 bg-black/40 z-50 flex items-end' onClick={() => setSelectedBill(null)}>
          <div className='bg-white rounded-t-3xl w-full p-6 max-h-[90dvh] overflow-auto' onClick={e => e.stopPropagation()}>
            <div className='flex justify-between mb-4'><h2 className='font-bold'>Bill</h2><button onClick={() => setSelectedBill(null)}><X size={20} /></button></div>
            <BillView
              type='period'
              bill={selectedBill}
              collections={collections.filter(c =>
                c.collection_date >= selectedBill.period_start &&
                c.collection_date <= selectedBill.period_end
              )}
            />
          </div>
        </div>
      )}

      {/* Daily bill view modal */}
      {selectedCollection && (
        <div className='fixed inset-0 bg-black/40 z-50 flex items-end' onClick={() => setSelectedCollection(null)}>
          <div className='bg-white rounded-t-3xl w-full p-6 max-h-[90dvh] overflow-auto' onClick={e => e.stopPropagation()}>
            <div className='flex justify-between mb-4'><h2 className='font-bold'>Receipt</h2><button onClick={() => setSelectedCollection(null)}><X size={20} /></button></div>
            <BillView type='daily' collection={selectedCollection} />
          </div>
        </div>
      )}
    </div>
  )
}
