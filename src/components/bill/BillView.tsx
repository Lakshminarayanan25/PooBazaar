import { useRef } from 'react'
import { useReactToPrint } from 'react-to-print'
import { Printer } from 'lucide-react'
import { CollectionWithItems, PeriodBillWithCustomer } from '@/types'
import { formatINR, formatWeight, formatDate } from '@/lib/utils'
import { format, parseISO, eachDayOfInterval } from 'date-fns'

interface DailyBillProps {
  type: 'daily'
  collection: CollectionWithItems
  showPrint?: boolean
}

interface PeriodBillProps {
  type: 'period'
  bill: PeriodBillWithCustomer
  collections: CollectionWithItems[]
  showPrint?: boolean
}

type Props = DailyBillProps | PeriodBillProps

function StatusBadge({ isPaid }: { isPaid: boolean }) {
  return isPaid ? (
    <span className='inline-flex items-center gap-1 text-teal font-semibold'>PAID ✓</span>
  ) : (
    <span className='inline-flex items-center gap-1 text-amber font-semibold'>PENDING ⏳</span>
  )
}

export function BillView(props: Props) {
  const printRef = useRef<HTMLDivElement>(null)

  const handlePrint = useReactToPrint({ contentRef: printRef })

  return (
    <div>
      {(props.showPrint ?? true) && (
        <div className='no-print flex justify-end mb-4'>
          <button
            onClick={() => handlePrint()}
            className='flex items-center gap-2 px-4 py-2 border border-gray-200 rounded-xl text-sm font-medium text-gray-600 hover:bg-gray-50 transition-colors'
          >
            <Printer size={16} />
            Print
          </button>
        </div>
      )}

      <div ref={printRef} className='bill-print-area'>
        {props.type === 'daily' ? (
          <DailyBill collection={props.collection} />
        ) : (
          <PeriodBillContent bill={props.bill} collections={props.collections} />
        )}
      </div>
    </div>
  )
}

function DailyBill({ collection }: { collection: CollectionWithItems }) {
  const customer = collection.customers
  const items = collection.collection_items

  return (
    <div className='font-mono text-sm max-w-sm mx-auto'>
      <div className='text-center mb-4'>
        <div className='font-bold text-lg'>🌸 PooBazaar</div>
        <div className='text-xs text-gray-500'>Collection Receipt</div>
      </div>

      <div className='border-t border-gray-300 pt-3 mb-3 space-y-1 text-xs'>
        <div className='flex justify-between'>
          <span className='text-gray-500'>Date</span>
          <span className='font-medium'>{formatDate(collection.collection_date)}</span>
        </div>
        <div className='flex justify-between'>
          <span className='text-gray-500'>Name</span>
          <span className='font-medium'>{customer.name}</span>
        </div>
        {customer.phone && (
          <div className='flex justify-between'>
            <span className='text-gray-500'>Phone</span>
            <span className='font-medium'>{customer.phone}</span>
          </div>
        )}
      </div>

      <div className='border-t border-gray-300 pt-2'>
        <div className='grid grid-cols-4 gap-1 text-xs font-bold text-gray-500 mb-1 uppercase'>
          <span className='col-span-1'>Flower</span>
          <span className='col-span-1 text-right'>Qty</span>
          <span className='text-right'>₹/kg</span>
          <span className='text-right'>Amt</span>
        </div>

        <div className='border-t border-dashed border-gray-200 my-1' />

        {items.map(item => (
          <div key={item.id} className='grid grid-cols-4 gap-1 text-xs py-0.5'>
            <span className='col-span-1 truncate'>{item.flowers.name}</span>
            <span className='col-span-1 text-right'>{formatWeight(item.quantity_kg)}</span>
            <span className='text-right'>{formatINR(item.price_per_kg)}</span>
            <span className='text-right font-medium'>{formatINR(item.subtotal)}</span>
          </div>
        ))}

        <div className='border-t border-dashed border-gray-200 mt-1 pt-1'>
          <div className='flex justify-between text-sm font-bold'>
            <span>TOTAL</span>
            <span>{formatINR(collection.total_amount)}</span>
          </div>
        </div>
      </div>

      <div className='border-t border-gray-300 mt-3 pt-2 text-xs text-center'>
        <StatusBadge isPaid={collection.is_paid} />
      </div>
    </div>
  )
}

function PeriodBillContent({
  bill,
  collections,
}: {
  bill: PeriodBillWithCustomer
  collections: CollectionWithItems[]
}) {
  const customer = bill.customers
  const sortedCollections = [...collections].sort((a, b) =>
    a.collection_date.localeCompare(b.collection_date)
  )

  const days = eachDayOfInterval({
    start: parseISO(bill.period_start),
    end: parseISO(bill.period_end),
  })

  const collectionsByDate: Record<string, CollectionWithItems> = {}
  for (const c of sortedCollections) {
    collectionsByDate[c.collection_date] = c
  }

  const activeDays = days.filter(d => collectionsByDate[format(d, 'yyyy-MM-dd')])

  return (
    <div className='font-mono text-sm max-w-sm mx-auto'>
      <div className='text-center mb-4'>
        <div className='font-bold text-lg'>🌸 PooBazaar</div>
        <div className='text-xs text-gray-500'>Payment Statement</div>
      </div>

      <div className='border-t border-gray-300 pt-3 mb-3 space-y-1 text-xs'>
        {bill.bill_number && (
          <div className='flex justify-between'>
            <span className='text-gray-500'>Bill No</span>
            <span className='font-medium text-xs'>{bill.bill_number}</span>
          </div>
        )}
        <div className='flex justify-between'>
          <span className='text-gray-500'>Period</span>
          <span className='font-medium'>{formatDate(bill.period_start)} — {formatDate(bill.period_end)}</span>
        </div>
        <div className='flex justify-between'>
          <span className='text-gray-500'>Name</span>
          <span className='font-medium'>{customer.name}</span>
        </div>
        {customer.phone && (
          <div className='flex justify-between'>
            <span className='text-gray-500'>Phone</span>
            <span className='font-medium'>{customer.phone}</span>
          </div>
        )}
      </div>

      <div className='border-t border-gray-300 pt-2'>
        <div className='grid grid-cols-3 text-xs font-bold text-gray-500 mb-1 uppercase'>
          <span>Date</span>
          <span>Flowers</span>
          <span className='text-right'>Amount</span>
        </div>
        <div className='border-t border-dashed border-gray-200 my-1' />

        {activeDays.map(day => {
          const dateKey = format(day, 'yyyy-MM-dd')
          const col = collectionsByDate[dateKey]!
          return (
            <div key={dateKey} className='mb-2'>
              <div className='text-xs font-bold text-gray-700'>{formatDate(dateKey)}</div>
              {col.collection_items.map(item => (
                <div key={item.id} className='grid grid-cols-3 text-xs pl-2 py-0.5'>
                  <span />
                  <span>{item.flowers.name} {formatWeight(item.quantity_kg)}</span>
                  <span className='text-right'>{formatINR(item.subtotal)}</span>
                </div>
              ))}
              <div className='grid grid-cols-3 text-xs pl-2 border-t border-dashed border-gray-100 pt-0.5'>
                <span />
                <span className='text-gray-500 italic'>Day total</span>
                <span className='text-right font-semibold'>{formatINR(col.total_amount)}</span>
              </div>
            </div>
          )
        })}

        <div className='border-t border-gray-300 mt-2 pt-2'>
          <div className='flex justify-between text-sm font-bold'>
            <span>TOTAL ({activeDays.length} days)</span>
            <span>{formatINR(bill.total_amount)}</span>
          </div>
        </div>
      </div>

      <div className='border-t border-gray-300 mt-3 pt-2 text-xs text-center'>
        <StatusBadge isPaid={bill.is_paid} />
      </div>
    </div>
  )
}
