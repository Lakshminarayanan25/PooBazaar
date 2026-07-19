import { Outlet, NavLink, useNavigate } from 'react-router-dom'
import { Home, Leaf, History, Users, Settings, LogOut } from 'lucide-react'
import { supabase } from '@/lib/supabase'
import { queryClient } from '@/lib/queryClient'
import { useSettings } from '@/hooks/useSettings'
import { cn } from '@/lib/utils'

const navItems = [
  { to: '/admin', label: 'Home', icon: Home, end: true },
  { to: '/admin/collect', label: 'Collect', icon: Leaf, end: false },
  { to: '/admin/history', label: 'History', icon: History, end: false },
  { to: '/admin/customers', label: 'Customers', icon: Users, end: false },
  { to: '/admin/settings', label: 'Settings', icon: Settings, end: false },
]

export function AdminLayout() {
  const navigate = useNavigate()
  const { data: settings } = useSettings()

  async function handleSignOut() {
    await supabase.auth.signOut()
    queryClient.clear()
    navigate('/login')
  }

  return (
    <div className='flex flex-col min-h-dvh bg-white'>
      {/* Header */}
      <header className='sticky top-0 z-40 bg-white border-b border-gray-100 px-4 py-3 flex items-center justify-between'>
        <span className='font-bold text-lg text-gray-900'>{settings?.app_name ?? 'PooBazaar'}</span>
        <button
          onClick={handleSignOut}
          className='p-2 text-gray-500 hover:text-red-500 transition-colors rounded-lg hover:bg-red-50'
          aria-label='Sign out'
        >
          <LogOut size={20} />
        </button>
      </header>

      {/* Main content */}
      <main className='flex-1 overflow-auto pb-20'>
        <Outlet />
      </main>

      {/* Bottom nav */}
      <nav className='fixed bottom-0 left-0 right-0 z-40 bg-white border-t border-gray-100 flex'>
        {navItems.map(({ to, label, icon: Icon, end }) => (
          <NavLink
            key={to}
            to={to}
            end={end}
            className={({ isActive }) =>
              cn(
                'flex-1 flex flex-col items-center gap-0.5 py-2 text-xs font-medium transition-colors',
                isActive ? 'text-brand' : 'text-gray-400 hover:text-gray-600'
              )
            }
          >
            <Icon size={22} />
            <span>{label}</span>
          </NavLink>
        ))}
      </nav>
    </div>
  )
}
