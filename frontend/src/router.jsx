import { lazy, Suspense } from 'react'
import { createBrowserRouter } from 'react-router-dom'
import ShopLayout from './layouts/ShopLayout.jsx'
import Home from './pages/Home.jsx'
import Catalog from './pages/Catalog.jsx'

const ProductDetail = lazy(() => import('./pages/ProductDetail.jsx'))
import AdminLayout from './layouts/AdminLayout.jsx'
import AdminDashboard from './pages/AdminDashboard.jsx'
import AdminStock from './pages/AdminStock.jsx'
import AdminAlerts from './pages/AdminAlerts.jsx'
import Login from './pages/Login.jsx'
import Register from './pages/Register.jsx'
import ForgotPassword from './pages/ForgotPassword.jsx'
import About from './pages/About.jsx'
import Support from './pages/Support.jsx'
import ServiceRequest from './pages/ServiceRequest.jsx'
import Cart from './pages/Cart.jsx'
import Checkout from './pages/Checkout.jsx'
import ClientHubLayout from './layouts/ClientHubLayout.jsx'
import AccountDashboard from './pages/AccountDashboard.jsx'
import AccountProfile from './pages/AccountProfile.jsx'
import AccountOrders from './pages/AccountOrders.jsx'
import AccountActivity from './pages/AccountActivity.jsx'
import AccountSettings from './pages/AccountSettings.jsx'
import AccountServiceRequests from './pages/AccountServiceRequests.jsx'
import AdminInventory from './pages/AdminInventory.jsx'
import AdminLogin from './pages/AdminLogin.jsx'
import AdminProductEdit from './pages/AdminProductEdit.jsx'
import AdminWarehouseMap from './pages/AdminWarehouseMap.jsx'
import AdminOrders from './pages/AdminOrders.jsx'
import AdminAnalytics from './pages/AdminAnalytics.jsx'
import AdminServiceRequests from './pages/AdminServiceRequests.jsx'
import RequireAdmin from './components/RequireAdmin.jsx'
import RequireClient from './components/RequireClient.jsx'

export const router = createBrowserRouter([
  {
    path: '/',
    element: <ShopLayout />,
    children: [
      { index: true, element: <Home /> },
      { path: 'cart', element: <Cart /> },
      { path: 'checkout', element: <Checkout /> },
      { path: 'about', element: <About /> },
      { path: 'support', element: <Support /> },
      { path: 'services', element: <ServiceRequest /> },
      { path: 'login', element: <Login /> },
      { path: 'register', element: <Register /> },
      { path: 'forgot-password', element: <ForgotPassword /> },
      { path: 'catalog', element: <Catalog /> },
      {
        path: 'catalog/:productId',
        element: (
          <Suspense
            fallback={
              <div className="flex min-h-[50vh] items-center justify-center bg-black text-sm text-white/50">
                Loading…
              </div>
            }
          >
            <ProductDetail />
          </Suspense>
        ),
      },
      {
        path: 'account',
        element: (
          <RequireClient>
            <ClientHubLayout />
          </RequireClient>
        ),
        children: [
          { index: true, element: <AccountDashboard /> },
          { path: 'profile', element: <AccountProfile /> },
          { path: 'orders', element: <AccountOrders /> },
          { path: 'activity', element: <AccountActivity /> },
          { path: 'settings', element: <AccountSettings /> },
          { path: 'services', element: <AccountServiceRequests /> },
        ],
      },
    ],
  },
  {
    path: '/admin',
    element: (
      <RequireAdmin>
        <AdminLayout />
      </RequireAdmin>
    ),
    children: [
      { index: true, element: <AdminDashboard /> },
      { path: 'analytics', element: <AdminAnalytics /> },
      { path: 'service-requests', element: <AdminServiceRequests /> },
      { path: 'orders', element: <AdminOrders /> },
      { path: 'stock', element: <AdminStock /> },
      { path: 'alerts', element: <AdminAlerts /> },
      { path: 'inventory', element: <AdminInventory /> },
      { path: 'warehouse-layout', element: <AdminWarehouseMap /> },
      { path: 'products/new/edit', element: <AdminProductEdit /> },
      { path: 'products/:id/edit', element: <AdminProductEdit /> },
    ],
  },
  {
    path: '/admin/login',
    element: <AdminLogin />,
  },
])
