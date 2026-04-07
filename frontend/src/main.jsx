import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { RouterProvider } from 'react-router-dom'
import './index.css'
import { router } from './router.jsx'
import { AdminAuthProvider } from './context/AdminAuthContext.jsx'
import { CartProvider } from './context/CartContext.jsx'
import { ClientAccountProvider } from './context/ClientAccountContext.jsx'
import { ToastProvider } from './context/ToastContext.jsx'
import RootErrorBoundary from './components/RootErrorBoundary.jsx'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <RootErrorBoundary>
      <AdminAuthProvider>
        <ClientAccountProvider>
          <CartProvider>
            <ToastProvider>
              <RouterProvider router={router} />
            </ToastProvider>
          </CartProvider>
        </ClientAccountProvider>
      </AdminAuthProvider>
    </RootErrorBoundary>
  </StrictMode>,
)
