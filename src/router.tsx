import { createBrowserRouter, Navigate } from 'react-router-dom'
import { LoginPage } from '@/pages/auth/LoginPage'
import { AdminLayout } from '@/components/layout/AdminLayout'
import { CustomerLayout } from '@/components/layout/CustomerLayout'
import { ProtectedRoute } from '@/components/layout/ProtectedRoute'
import { DashboardPage } from '@/pages/admin/DashboardPage'
import { CollectPage } from '@/pages/admin/CollectPage'
import { HistoryPage } from '@/pages/admin/HistoryPage'
import { CustomersPage } from '@/pages/admin/CustomersPage'
import { CustomerDetailPage } from '@/pages/admin/CustomerDetailPage'
import { SettingsPage } from '@/pages/admin/SettingsPage'
import { CustomerHomePage } from '@/pages/customer/CustomerHomePage'
import { CustomerBillPage } from '@/pages/customer/CustomerBillPage'

export const router = createBrowserRouter([
  { path: '/', element: <Navigate to='/login' replace /> },
  { path: '/login', element: <LoginPage /> },
  {
    path: '/admin',
    element: <ProtectedRoute role='admin'><AdminLayout /></ProtectedRoute>,
    children: [
      { index: true, element: <DashboardPage /> },
      { path: 'collect', element: <CollectPage /> },
      { path: 'history', element: <HistoryPage /> },
      { path: 'customers', element: <CustomersPage /> },
      { path: 'customers/:id', element: <CustomerDetailPage /> },
      { path: 'settings', element: <SettingsPage /> },
    ],
  },
  {
    path: '/customer',
    element: <ProtectedRoute role='customer'><CustomerLayout /></ProtectedRoute>,
    children: [
      { index: true, element: <CustomerHomePage /> },
      { path: 'bill/:id', element: <CustomerBillPage /> },
    ],
  },
])
