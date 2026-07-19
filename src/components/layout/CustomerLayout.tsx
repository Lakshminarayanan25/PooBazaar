import { Outlet, useNavigate } from 'react-router-dom'
import { LogOut } from 'lucide-react'
import { supabase } from '@/lib/supabase'
import { queryClient } from '@/lib/queryClient'

export function CustomerLayout() {
  const navigate = useNavigate()

  async function handleSignOut() {
    await supabase.auth.signOut()
    queryClient.clear()
    navigate('/customer/login')
  }

  return (
    <div className='flex flex-col min-h-dvh bg-gray-50'>
      <header className='sticky top-0 z-40 bg-white border-b border-gray-100 px-4 py-3 flex items-center justify-between'>
        <span className='font-bold text-lg text-gray-900'>🌸 PooBazaar</span>
        <button
          onClick={handleSignOut}
          className='p-2 text-gray-500 hover:text-red-500 transition-colors rounded-lg hover:bg-red-50'
          aria-label='Sign out'
        >
          <LogOut size={20} />
        </button>
      </header>
      <main className='flex-1'>
        <Outlet />
      </main>
    </div>
  )
}
