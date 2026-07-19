import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { supabase } from '@/lib/supabase'
import { useNavigate } from 'react-router-dom'
import { useState } from 'react'
import { Loader2, Flower } from 'lucide-react'

const schema = z.object({
  phone: z.string().min(10, 'Enter your 10-digit mobile number').max(15),
  password: z.string().min(1, 'Password is required'),
})
type FormData = z.infer<typeof schema>

export function LoginPage() {
  const navigate = useNavigate()
  const [serverError, setServerError] = useState<string | null>(null)

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<FormData>({ resolver: zodResolver(schema) })

  async function onSubmit(data: FormData) {
    setServerError(null)

    const { error, data: authData } = await supabase.auth.signInWithPassword({
      phone: data.phone,
      password: data.password,
    })
    
    if (error) {
      setServerError('Invalid mobile number or password')
      return
    }

    const role = (authData.user.app_metadata as Record<string, unknown>)?.role
    if (role === 'admin') {
      navigate('/admin')
    } else {
      navigate('/customer')
    }
  }

  return (
    <div className='min-h-dvh flex items-center justify-center bg-gradient-to-br from-teal-50 to-cyan-50 p-4'>
      <div className='w-full max-w-sm'>
        <div className='text-center mb-8'>
          <div className='w-16 h-16 bg-teal rounded-2xl flex items-center justify-center mx-auto mb-4 shadow-lg'>
            <Flower className='text-white' size={32} />
          </div>
          <h1 className='text-2xl font-bold text-gray-900'>PooBazaar</h1>
          <p className='text-gray-500 mt-1 text-sm'>Login to your account</p>
        </div>

        <div className='bg-white rounded-2xl shadow-sm border border-gray-100 p-6'>
          <form onSubmit={handleSubmit(onSubmit)} className='space-y-4' noValidate>
            <div>
              <label className='block text-sm font-medium text-gray-700 mb-1' htmlFor='phone'>
                Mobile Number
              </label>
              <input
                id='phone'
                type='tel'
                inputMode='numeric'
                autoComplete='tel'
                className='w-full border border-gray-200 rounded-xl px-3 py-3 text-base focus:outline-none focus:ring-2 focus:ring-teal/30 focus:border-teal transition-colors'
                placeholder='9876543210'
                {...register('phone')}
              />
              {errors.phone && <p className='text-red-500 text-sm mt-1'>{errors.phone.message}</p>}
            </div>

            <div>
              <label className='block text-sm font-medium text-gray-700 mb-1' htmlFor='password'>
                Password
              </label>
              <input
                id='password'
                type='password'
                autoComplete='current-password'
                className='w-full border border-gray-200 rounded-xl px-3 py-3 text-base focus:outline-none focus:ring-2 focus:ring-teal/30 focus:border-teal transition-colors'
                placeholder='Your mobile number'
                {...register('password')}
              />
              {errors.password && <p className='text-red-500 text-sm mt-1'>{errors.password.message}</p>}
            </div>

            {serverError && (
              <div className='bg-red-50 border border-red-100 text-red-600 rounded-xl px-3 py-2 text-sm'>
                {serverError}
              </div>
            )}

            <button
              type='submit'
              disabled={isSubmitting}
              className='w-full bg-teal hover:opacity-90 text-white font-semibold py-3 rounded-xl transition-colors disabled:opacity-50 flex items-center justify-center gap-2'
            >
              {isSubmitting && <Loader2 size={18} className='animate-spin' />}
              Sign In
            </button>
          </form>
        </div>
      </div>
    </div>
  )
}
