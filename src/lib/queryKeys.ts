export const queryKeys = {
  customers: {
    all: ['customers'] as const,
    list: (search?: string) => ['customers', 'list', search] as const,
    detail: (id: string) => ['customers', 'detail', id] as const,
    stats: (id: string) => ['customers', 'stats', id] as const,
  },
  flowers: {
    all: ['flowers'] as const,
    active: ['flowers', 'active'] as const,
  },
  prices: {
    byDate: (date: string) => ['prices', date] as const,
    today: ['prices', 'today'] as const,
  },
  collections: {
    all: ['collections'] as const,
    byDate: (date: string) => ['collections', 'date', date] as const,
    byCustomer: (customerId: string) => ['collections', 'customer', customerId] as const,
    byCustomerDate: (customerId: string, date: string) =>
      ['collections', 'customer', customerId, 'date', date] as const,
    detail: (id: string) => ['collections', 'detail', id] as const,
    todayStats: ['collections', 'today-stats'] as const,
  },
  periodBills: {
    all: ['period-bills'] as const,
    byCustomer: (customerId: string) => ['period-bills', 'customer', customerId] as const,
    detail: (id: string) => ['period-bills', 'detail', id] as const,
  },
  settings: {
    all: ['settings'] as const,
  },
}
