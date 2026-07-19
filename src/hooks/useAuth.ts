import { useEffect, useState } from 'react'
import { Session, User } from '@supabase/supabase-js'
import { supabase } from '@/lib/supabase'
import { useNavigate } from 'react-router-dom'
import { queryClient } from '@/lib/queryClient'

export function useSession() {
  const [session, setSession] = useState<Session | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session)
      setLoading(false)
    })
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, s) => {
      setSession(s)
    })
    return () => subscription.unsubscribe()
  }, [])

  return { session, loading }
}

export function useIsAdmin(user: User | undefined | null): boolean {
  if (!user) return false
  const meta = user.app_metadata as Record<string, unknown>
  return meta?.role === 'admin'
}

export async function signOut(navigate: ReturnType<typeof useNavigate>) {
  await supabase.auth.signOut()
  queryClient.clear()
  navigate('/login')
}
