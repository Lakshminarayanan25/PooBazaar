import { useState, useEffect } from 'react'
import { useAllFlowers, useAddFlower, useUpdateFlower } from '@/hooks/useFlowers'
import { usePricesToday, usePricesByDate, useSavePrices } from '@/hooks/usePrices'
import { useSettings, useUpdateSetting } from '@/hooks/useSettings'
import { format } from 'date-fns'
import { todayISO } from '@/lib/utils'
import { Plus, Loader2, Check } from 'lucide-react'

function PricesTab() {
  const today = todayISO()
  const yesterday = format(new Date(Date.now() - 864e5), 'yyyy-MM-dd')
  const { data: flowers = [] } = useAllFlowers()
  const { data: todayPrices = [] } = usePricesToday()
  const { data: yesterdayPrices = [] } = usePricesByDate(yesterday)
  const savePrices = useSavePrices()

  const [priceInputs, setPriceInputs] = useState<Record<string, string>>({})
  const [saved, setSaved] = useState(false)

  useEffect(() => {
    const init: Record<string, string> = {}
    for (const f of flowers) {
      const todayPrice = todayPrices.find(p => p.flower_id === f.id)
      const yesterdayPrice = yesterdayPrices.find(p => p.flower_id === f.id)
      init[f.id] = todayPrice
        ? String(todayPrice.price_per_kg)
        : yesterdayPrice
          ? String(yesterdayPrice.price_per_kg)
          : ''
    }
    setPriceInputs(init)
  }, [flowers, todayPrices, yesterdayPrices])

  const activeFlowers = flowers.filter(f => f.is_active)
  const pricesSetToday = activeFlowers.filter(f => todayPrices.some(p => p.flower_id === f.id)).length

  async function handleSaveAll() {
    const toSave = activeFlowers
      .filter(f => priceInputs[f.id])
      .map(f => ({
        flower_id: f.id,
        price_per_kg: parseFloat(priceInputs[f.id]!),
        price_date: today,
      }))
      .filter(p => !isNaN(p.price_per_kg) && p.price_per_kg > 0)

    await savePrices.mutateAsync(toSave)
    setSaved(true)
    setTimeout(() => setSaved(false), 2000)
  }

  return (
    <div className='space-y-4'>
      <div className='flex items-center justify-between'>
        <p className='text-sm text-gray-500'>Set today's prices for each flower</p>
        <span className='text-xs font-semibold bg-orange-100 text-brand px-2 py-1 rounded-full'>
          {pricesSetToday}/{activeFlowers.length} priced
        </span>
      </div>

      {activeFlowers.map(flower => {
        const isSetToday = todayPrices.some(p => p.flower_id === flower.id)
        return (
          <div key={flower.id} className='bg-gray-50 rounded-xl p-4'>
            <div className='flex items-center justify-between mb-2'>
              <div className='flex items-center gap-2'>
                <span className='font-medium text-gray-900'>{flower.name}</span>
                {isSetToday && <span className='w-2 h-2 rounded-full bg-green-400' />}
              </div>
            </div>
            <div className='flex items-center gap-2'>
              <span className='text-gray-500 text-sm'>₹</span>
              <input
                type='number'
                min='0'
                step='0.01'
                value={priceInputs[flower.id] ?? ''}
                onChange={e => setPriceInputs(prev => ({ ...prev, [flower.id]: e.target.value }))}
                className='flex-1 border border-gray-200 rounded-xl px-3 py-2.5 text-base focus:outline-none focus:ring-2 focus:ring-brand/30 focus:border-brand'
                placeholder='Price per kg'
              />
              <span className='text-gray-500 text-sm'>/kg</span>
            </div>
          </div>
        )
      })}

      <button
        onClick={handleSaveAll}
        disabled={savePrices.isPending}
        className='w-full bg-brand text-white rounded-xl py-3 font-semibold disabled:opacity-50 flex items-center justify-center gap-2'
      >
        {savePrices.isPending ? <Loader2 size={18} className='animate-spin' /> : saved ? <Check size={18} /> : null}
        {saved ? 'Saved!' : 'Save All Prices'}
      </button>
    </div>
  )
}

function ManageTab() {
  const { data: flowers = [], isLoading } = useAllFlowers()
  const { data: settings } = useSettings()
  const addFlower = useAddFlower()
  const updateFlower = useUpdateFlower()
  const updateSetting = useUpdateSetting()

  const [newFlowerName, setNewFlowerName] = useState('')
  const [billingPeriod, setBillingPeriod] = useState<string>('15')
  const [customDays, setCustomDays] = useState('')
  const [appName, setAppName] = useState('')

  useEffect(() => {
    if (settings) {
      const days = settings.billing_period_days
      setAppName(settings.app_name)
      if ([7, 15, 30].includes(days)) {
        setBillingPeriod(String(days))
      } else {
        setBillingPeriod('custom')
        setCustomDays(String(days))
      }
    }
  }, [settings])

  async function handleSaveBilling() {
    const days = billingPeriod === 'custom' ? customDays : billingPeriod
    await updateSetting.mutateAsync({ key: 'billing_period_days', value: days })
  }

  async function handleSaveAppName() {
    if (!appName) return
    await updateSetting.mutateAsync({ key: 'app_name', value: appName })
  }

  async function handleAddFlower() {
    if (!newFlowerName.trim()) return
    await addFlower.mutateAsync(newFlowerName.trim())
    setNewFlowerName('')
  }

  return (
    <div className='space-y-6'>
      {/* Billing period */}
      <div>
        <h2 className='font-semibold text-gray-900 mb-1'>Generate bills every:</h2>
        <div className='flex gap-2 mb-3 flex-wrap'>
          {['7', '15', '30', 'custom'].map(opt => (
            <button
              key={opt}
              onClick={() => setBillingPeriod(opt)}
              className={`px-4 py-2 rounded-xl text-sm font-medium border transition-colors ${
                billingPeriod === opt
                  ? 'bg-brand text-white border-brand'
                  : 'border-gray-200 text-gray-600 hover:border-brand'
              }`}
            >
              {opt === 'custom' ? 'Custom' : `${opt} days`}
            </button>
          ))}
        </div>
        {billingPeriod === 'custom' && (
          <div className='flex items-center gap-2 mb-3'>
            <input
              type='number'
              min='1'
              max='90'
              value={customDays}
              onChange={e => setCustomDays(e.target.value)}
              className='w-24 border border-gray-200 rounded-xl px-3 py-2 focus:outline-none focus:ring-2 focus:ring-brand/30'
              placeholder='N'
            />
            <span className='text-sm text-gray-500'>days</span>
          </div>
        )}
        <button
          onClick={handleSaveBilling}
          disabled={updateSetting.isPending}
          className='bg-brand text-white px-6 py-2 rounded-xl text-sm font-semibold disabled:opacity-50'
        >
          Save
        </button>
      </div>

      {/* App name */}
      <div>
        <h2 className='font-semibold text-gray-900 mb-2'>App Name</h2>
        <div className='flex gap-2'>
          <input
            type='text'
            value={appName}
            onChange={e => setAppName(e.target.value)}
            className='flex-1 border border-gray-200 rounded-xl px-3 py-2.5 focus:outline-none focus:ring-2 focus:ring-brand/30'
          />
          <button
            onClick={handleSaveAppName}
            className='bg-brand text-white px-4 py-2 rounded-xl text-sm font-semibold'
          >
            Save
          </button>
        </div>
      </div>

      {/* Flowers */}
      <div>
        <h2 className='font-semibold text-gray-900 mb-2'>Flowers</h2>
        <div className='flex gap-2 mb-3'>
          <input
            type='text'
            value={newFlowerName}
            onChange={e => setNewFlowerName(e.target.value)}
            onKeyDown={e => e.key === 'Enter' && handleAddFlower()}
            className='flex-1 border border-gray-200 rounded-xl px-3 py-2.5 focus:outline-none focus:ring-2 focus:ring-brand/30'
            placeholder='Flower name...'
          />
          <button
            onClick={handleAddFlower}
            disabled={addFlower.isPending || !newFlowerName.trim()}
            className='bg-brand text-white px-4 py-2 rounded-xl text-sm font-semibold disabled:opacity-50 flex items-center gap-1'
          >
            <Plus size={16} /> Add
          </button>
        </div>

        {isLoading ? (
          <div className='space-y-2'>{[1, 2, 3].map(i => <div key={i} className='h-12 bg-gray-50 rounded-xl animate-pulse' />)}</div>
        ) : (
          <div className='space-y-2'>
            {flowers.map(f => (
              <div key={f.id} className='flex items-center justify-between bg-gray-50 rounded-xl px-4 py-3'>
                <span className='font-medium text-sm text-gray-900'>{f.name}</span>
                <button
                  onClick={() => updateFlower.mutate({ id: f.id, is_active: !f.is_active })}
                  className={`text-xs px-3 py-1 rounded-full border font-medium ${
                    f.is_active
                      ? 'border-green-200 text-green-600 hover:bg-red-50 hover:text-red-500 hover:border-red-200'
                      : 'border-gray-200 text-gray-400 hover:bg-green-50 hover:text-green-600 hover:border-green-200'
                  }`}
                >
                  {f.is_active ? 'Active' : 'Inactive'}
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}

export function SettingsPage() {
  const [activeTab, setActiveTab] = useState<'prices' | 'manage'>('prices')

  return (
    <div className='px-4 py-4'>
      <h1 className='text-xl font-bold text-gray-900 mb-4'>Settings</h1>

      {/* Tabs */}
      <div className='flex bg-gray-100 rounded-xl p-1 mb-6'>
        {(['prices', 'manage'] as const).map(tab => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            className={`flex-1 py-2 rounded-lg text-sm font-medium transition-colors capitalize ${
              activeTab === tab ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-500'
            }`}
          >
            {tab === 'prices' ? 'Prices' : 'Manage'}
          </button>
        ))}
      </div>

      {activeTab === 'prices' ? <PricesTab /> : <ManageTab />}
    </div>
  )
}
