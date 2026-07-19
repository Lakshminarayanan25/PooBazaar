import { ReactNode, useEffect, useState } from 'react'
import { Navigate } from 'react-router-dom'
import { Session } from '@supabase/supabase-js'
import { supabase } from '@/lib/supabase'

interface Props {
  children: ReactNode
  role: 'admin' | 'customer'
}

export function ProtectedRoute({ children, role }: Props) {
  const [session, setSession] = useState<Session | null | undefined>(undefined)

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setSession(data.session))
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_e, s) => setSession(s))
    return () => subscription.unsubscribe()
  }, [])

  if (session === undefined) {
    return (
      <div className='flex items-center justify-center h-screen'>
        <div className='w-8 h-8 border-4 border-brand border-t-transparent rounded-full animate-spin' />
      </div>
    )
  }

  if (!session) {
    return <Navigate to={role === 'admin' ? '/login' : '/customer/login'} replace />
  }

  const userRole = (session.user.app_metadata as Record<string, unknown>)?.role as string

  if (role === 'admin' && userRole !== 'admin') {
    return <Navigate to='/customer' replace />
  }

  if (role === 'customer' && userRole === 'admin') {
    return <Navigate to='/admin' replace />
  }

  return <>{children}</>
}
