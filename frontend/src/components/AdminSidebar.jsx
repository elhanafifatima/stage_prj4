import { Link, useLocation, useNavigate } from 'react-router-dom'
import { useAdminAuth } from '../context/AdminAuthContext.jsx'
import { BRAND, ADMIN } from '../theme/precisionLens.js'

function NavIconDashboard() {
  return (
    <svg className="h-5 w-5 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.5">
      <path strokeLinecap="round" strokeLinejoin="round" d="M4 5a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V5Zm10 0a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2a1 1 0 0 1-1 1h-4a1 1 0 0 1-1-1V5ZM4 16a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v3a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1v-3Zm10-3a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v6a1 1 0 0 1-1 1h-4a1 1 0 0 1-1-1v-6Z" />
    </svg>
  )
}

function NavIconInventory() {
  return (
    <svg className="h-5 w-5 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.5">
      <path strokeLinecap="round" strokeLinejoin="round" d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" />
    </svg>
  )
}

function NavIconOrders() {
  return (
    <svg className="h-5 w-5 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.5">
      <path strokeLinecap="round" strokeLinejoin="round" d="M9 12h6m-6 4h6m2 5H7a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5.586a1 1 0 0 1 .707.293l5.414 5.414a1 1 0 0 1 .293.707V19a2 2 0 0 1-2 2Z" />
    </svg>
  )
}

function NavIconCamera() {
  return (
    <svg className="h-5 w-5 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.5">
      <path strokeLinecap="round" strokeLinejoin="round" d="m15.75 10.5 4.72-4.72a.75.75 0 0 1 1.28.53v11.38a.75.75 0 0 1-1.28.53l-4.72-4.72M4.5 18.75h9a2.25 2.25 0 0 0 2.25-2.25v-9a2.25 2.25 0 0 0-2.25-2.25h-9A2.25 2.25 0 0 0 2.25 7.5v9a2.25 2.25 0 0 0 2.25 2.25Z" />
    </svg>
  )
}

function NavIconChart() {
  return (
    <svg className="h-5 w-5 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.5">
      <path strokeLinecap="round" strokeLinejoin="round" d="M3 13.125C3 12.504 3.504 12 4.125 12h2.25c.621 0 1.125.504 1.125 1.125v6.75C7.5 20.496 6.996 21 6.375 21h-2.25A1.125 1.125 0 0 1 3 19.875v-6.75ZM9.75 8.625c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125 1.125v11.25c0 .621-.504 1.125-1.125 1.125h-2.25a1.125 1.125 0 0 1-1.125-1.125V8.625ZM16.5 4.125c0-.621.504-1.125 1.125-1.125h2.25C20.496 3 21 3.504 21 4.125v15.75c0 .621-.504 1.125-1.125 1.125h-2.25a1.125 1.125 0 0 1-1.125-1.125V4.125Z" />
    </svg>
  )
}

function NavIconLogs() {
  return (
    <svg className="h-5 w-5 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.5">
      <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 14.25v-2.625a3.375 3.375 0 0 0-3.375-3.375h-1.5A1.125 1.125 0 0 1 13.5 7.125v-1.5a3.375 3.375 0 0 0-3.375-3.375H8.25m0 12.75h7.5m-7.5 3H12M10.5 2.25H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 0 0-9-9Z" />
    </svg>
  )
}

function NavIconHelp() {
  return (
    <svg className="h-5 w-5 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.5">
      <path strokeLinecap="round" strokeLinejoin="round" d="M9.879 7.519c1.171-1.025 3.071-1.025 4.242 0 1.172 1.025 1.172 2.687 0 3.712-.203.179-.43.326-.67.442-.745.361-1.45.999-1.45 1.827v.75M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Zm-9 5.25h.008v.008H12v-.008Z" />
    </svg>
  )
}

function NavIconLogout() {
  return (
    <svg className="h-5 w-5 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.5">
      <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 9V5.25A2.25 2.25 0 0 0 13.5 3h-6a2.25 2.25 0 0 0-2.25 2.25v13.5A2.25 2.25 0 0 0 7.5 21h6a2.25 2.25 0 0 0 2.25-2.25V15M18 12H9m6 0 3-3m-3 3 3 3" />
    </svg>
  )
}

function ShieldMark() {
  return (
    <div
      className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md text-white"
      style={{ backgroundColor: ADMIN.red }}
      aria-hidden
    >
      <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.8">
        <path strokeLinecap="round" strokeLinejoin="round" d="M12 3 5 6v5c0 5 3.5 9.5 7 11 3.5-1.5 7-6 7-11V6l-7-3Z" />
        <path strokeLinecap="round" strokeLinejoin="round" d="m9 12 2 2 4-4" />
      </svg>
    </div>
  )
}

function itemCls(active) {
  return `flex items-center gap-3 rounded-r-lg border-l-[3px] px-4 py-3 text-sm font-medium transition ${
    active ? '' : 'border-transparent text-slate-600 hover:bg-white/60 hover:text-slate-900'
  }`
}

function itemStyle(active) {
  return active
    ? {
        borderLeftColor: ADMIN.activeNavBar,
        backgroundColor: ADMIN.activeNavBg,
        color: ADMIN.navy,
      }
    : { borderLeftColor: 'transparent', color: ADMIN.muted }
}

export default function AdminSidebar() {
  const { pathname } = useLocation()
  const navigate = useNavigate()
  const { logout } = useAdminAuth()
  const dashActive = pathname === '/admin' || pathname === '/admin/'
  const analyticsActive = pathname.startsWith('/admin/analytics')
  const productsNavActive =
    pathname.startsWith('/admin/inventory') ||
    pathname.startsWith('/admin/stock') ||
    pathname.startsWith('/admin/products')
  const ordersActive = pathname.startsWith('/admin/orders')
  const warehouseActive = pathname.startsWith('/admin/warehouse-layout')
  const serviceRequestsActive = pathname.startsWith('/admin/service-requests')

  return (
    <aside
      className="flex min-h-0 w-64 shrink-0 flex-col border-r px-3 py-8"
      style={{ backgroundColor: ADMIN.sidebarBg, borderColor: ADMIN.border }}
    >
      <div className="px-3 pb-6">
        <div className="flex items-start gap-3">
          <ShieldMark />
          <div>
            <p className="text-lg font-bold tracking-tight" style={{ color: ADMIN.navy }}>
              {BRAND.adminName}
            </p>
            <p className="mt-1 text-[9px] font-bold uppercase tracking-[0.2em]" style={{ color: ADMIN.muted }}>
              {BRAND.adminTagline}
            </p>
          </div>
        </div>
      </div>

      <p className="px-3 pb-2 text-[10px] font-bold uppercase tracking-[0.2em]" style={{ color: ADMIN.muted }}>
        Admin portal
      </p>

      <nav className="flex flex-col gap-1">
        <Link to="/admin" className={itemCls(dashActive)} style={itemStyle(dashActive)}>
          <NavIconDashboard />
          Dashboard
        </Link>
        <Link to="/admin/inventory" className={itemCls(productsNavActive)} style={itemStyle(productsNavActive)}>
          <NavIconInventory />
          Inventory
        </Link>
        <Link to="/admin/orders" className={itemCls(ordersActive)} style={itemStyle(ordersActive)}>
          <NavIconOrders />
          Orders
        </Link>
        <Link to="/admin/warehouse-layout" className={itemCls(warehouseActive)} style={itemStyle(warehouseActive)}>
          <NavIconCamera />
          Live map
        </Link>
        <Link to="/admin/analytics" className={itemCls(analyticsActive)} style={itemStyle(analyticsActive)}>
          <NavIconChart />
          Analytics
        </Link>
        <Link to="/admin/service-requests" className={itemCls(serviceRequestsActive)} style={itemStyle(serviceRequestsActive)}>
          <NavIconHelp />
          Service requests
        </Link>
        <Link to="/admin/alerts" className={itemCls(pathname.startsWith('/admin/alerts'))} style={itemStyle(pathname.startsWith('/admin/alerts'))}>
          <NavIconLogs />
          Logs
        </Link>
      </nav>

      <div className="min-h-4 flex-1" aria-hidden />

      <div className="px-2">
        <Link
          to="/admin/products/new/edit"
          className="flex w-full items-center justify-center rounded-lg py-3 text-xs font-bold uppercase tracking-wide text-white shadow transition hover:opacity-95"
          style={{ backgroundColor: ADMIN.red }}
        >
          + New deployment
        </Link>
      </div>

      <div className="mt-6 space-y-1 border-t pt-6" style={{ borderColor: ADMIN.border }}>
        <div className="flex items-center gap-2 px-4 py-2 text-xs" style={{ color: ADMIN.muted }}>
          <span className="flex h-6 w-6 items-center justify-center rounded-full bg-emerald-500/15 text-emerald-600">
            <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2.5">
              <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
            </svg>
          </span>
          System status: operational
        </div>
        <Link
          to="/support"
          className="flex w-full items-center gap-3 rounded-lg px-4 py-2.5 text-sm transition hover:bg-white/50"
          style={{ color: ADMIN.muted }}
        >
          <NavIconHelp />
          Support
        </Link>
        <button
          type="button"
          onClick={async () => {
            await logout()
            navigate('/admin/login', { replace: true })
          }}
          className="flex w-full items-center gap-3 rounded-lg px-4 py-2.5 text-sm transition hover:bg-white/50"
          style={{ color: ADMIN.muted }}
        >
          <NavIconLogout />
          Logout
        </button>
      </div>
    </aside>
  )
}
