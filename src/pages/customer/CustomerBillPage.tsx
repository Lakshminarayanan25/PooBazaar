import { useParams } from 'react-router-dom'
import { usePeriodBillDetail } from '@/hooks/usePeriodBills'
import { useCollectionsByCustomer } from '@/hooks/useCollections'
import { BillView } from '@/components/bill/BillView'
import { Loader2 } from 'lucide-react'

export function CustomerBillPage() {
  const { id } = useParams<{ id: string }>()
  const { data: bill, isLoading: billLoading } = usePeriodBillDetail(id!)
  const { data: collections = [], isLoading: colLoading } = useCollectionsByCustomer(
    bill?.customer_id ?? ''
  )

  if (billLoading || colLoading) {
    return (
      <div className='flex items-center justify-center h-64'>
        <Loader2 className='animate-spin text-teal' size={32} />
      </div>
    )
  }

  if (!bill) return <div className='p-4 text-gray-500'>Bill not found</div>

  const billCollections = collections.filter(
    c => c.collection_date >= bill.period_start && c.collection_date <= bill.period_end
  )

  return (
    <div className='px-4 py-6'>
      <BillView type='period' bill={bill} collections={billCollections} />
    </div>
  )
}
