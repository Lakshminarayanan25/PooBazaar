import { useState } from 'react'
import { CollectionForm } from '@/components/collection/CollectionForm'
import { formatINR } from '@/lib/utils'
import { CheckCircle2, X } from 'lucide-react'

export function CollectPage() {
  const [toast, setToast] = useState<{ name: string; total: number } | null>(null)

  function handleSaved(customerName: string, total: number) {
    setToast({ name: customerName, total })
    setTimeout(() => setToast(null), 4000)
  }

  return (
    <div className='relative'>
      <div className='px-4 pt-4 pb-2'>
        <h1 className='text-xl font-bold text-gray-900'>Record Collection</h1>
        <p className='text-sm text-gray-400'>Add today's flower pickups</p>
      </div>

      <CollectionForm onSaved={handleSaved} />

      {/* Toast */}
      {toast && (
        <div className='fixed bottom-24 left-4 right-4 bg-gray-900 text-white rounded-2xl px-4 py-3 flex items-center justify-between shadow-xl z-50 animate-in slide-in-from-bottom-4'>
          <div className='flex items-center gap-3'>
            <CheckCircle2 size={20} className='text-green-400 shrink-0' />
            <div>
              <p className='font-medium text-sm'>Saved</p>
              <p className='text-xs text-gray-300'>{toast.name} — {formatINR(toast.total)}</p>
            </div>
          </div>
          <button onClick={() => setToast(null)} className='text-gray-400 hover:text-white p-1'>
            <X size={16} />
          </button>
        </div>
      )}
    </div>
  )
}
