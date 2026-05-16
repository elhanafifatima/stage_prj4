import { Link, useLocation } from 'react-router-dom'

import { BRAND, PL } from '../theme/precisionLens.js'

function itemCls(active) {
  return `flex items-center gap-3 rounded-lg px-4 py-3 text-sm font-medium transition ${
    active ? '' : 'text-slate-600 hover:bg-white/80'
  }`
}

function itemStyle(active) {
  return active
    ? { backgroundColor: PL.white, color: PL.red, boxShadow: '0 1px 2px rgba(15,23,42,0.06)' }
    : { color: PL.muted }
}

function IconDashboard() {
  return (
    <svg className="h-5 w-5 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.5">
      <path strokeLinecap="round" strokeLinejoin="round" d="M4 5a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V5Zm10 0a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2a1 1 0 0 1-1 1h-4a1 1 0 0 1-1-1V5ZM4 16a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v3a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1v-3Zm10-3a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v6a1 1 0 0 1-1 1h-4a1 1 0 0 1-1-1v-6Z" />
    </svg>
  )
}

function IconProfile() {
  return (
    <svg className="h-5 w-5 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.5">
      <path strokeLinecap="round" strokeLinejoin="round" d="M16 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0ZM4 21a8 8 0 0 1 16 0" />
    </svg>
  )
}

function IconOrders() {
  return (
    <svg className="h-5 w-5 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.5">
      <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 10.5V6a3.75 3.75 0 1 0-7.5 0v4.5M4.5 9.75h15l.75 12H3.75l.75-12Z" />
    </svg>
  )
}

function IconActivity() {
  return (
    <svg className="h-5 w-5 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.5">
      <path strokeLinecap="round" strokeLinejoin="round" d="M3.75 13.5 10.5 6.75l4.5 4.5L20.25 4.5M20.25 4.5h-4.5M20.25 4.5v4.5" />
    </svg>
  )
}

function IconWrench() {
  return (
    <svg className="h-5 w-5 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.5">
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M11.42 15.17 17.25 21A2.652 2.652 0 0 0 21 17.25l-5.877-5.877M11.42 15.17l2.496-3.03c.317-.384.74-.626 1.208-.766M11.42 15.17l-4.655-5.653a2.548 2.548 0 0 1-.722-1.657V5.634a2.548 2.548 0 0 1 1.059-2.06l1.737-1.23a2.548 2.548 0 0 1 2.884 0l1.737 1.23a2.548 2.548 0 0 1 1.059 2.06v4.146c0 .62-.26 1.215-.722 1.657l-4.655 5.653"
      />
    </svg>
  )
}

function IconSettings() {
  return (
    <svg className="h-5 w-5 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.5">
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M9.594 3.94c.09-.542.56-.94 1.11-.94h2.593c.55 0 1.02.398 1.11.94l.213 1.281c.063.374.313.686.645.87.074.04.147.083.22.127.325.196.72.257 1.075.124l1.217-.456a1.125 1.125 0 0 1 1.37.49l1.296 2.247a1.125 1.125 0 0 1-.26 1.431l-1.003.827c-.293.24-.438.613-.43.992a7.723 7.723 0 0 1 0 .255c-.008.378.137.75.43.99l1.005.828c.424.35.534.954.26 1.43l-1.298 2.247a1.125 1.125 0 0 1-1.37.491l-1.217-.456c-.355-.133-.75-.072-1.076.124a6.47 6.47 0 0 1-.22.128c-.331.183-.581.495-.644.869l-.213 1.281c-.09.543-.56.94-1.11.94h-2.594c-.55 0-1.02-.398-1.11-.94l-.213-1.281c-.062-.374-.312-.686-.644-.87a6.52 6.52 0 0 1-.22-.127c-.325-.196-.72-.257-1.075-.124l-1.217.456a1.125 1.125 0 0 1-1.37-.49l-1.297-2.247a1.125 1.125 0 0 1 .26-1.431l1.004-.827c.292-.24.437-.613.43-.992a7.723 7.723 0 0 1 0-.255c.007-.38-.138-.751-.43-.99l-1.004-.828a1.125 1.125 0 0 1-.26-1.43l1.297-2.247a1.125 1.125 0 0 1 1.37-.491l1.216.456c.356.133.751.072 1.076-.124.072-.044.146-.087.22-.128.332-.183.582-.495.644-.869l.214-1.281Z"
      />
      <path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z" />
    </svg>
  )
}

export default function ClientHubSidebar({ tierLabel }) {
  const { pathname } = useLocation()
  const dash = pathname === '/account' || pathname === '/account/'
  const profile = pathname.startsWith('/account/profile')
  const orders = pathname.startsWith('/account/orders')
  const activity = pathname.startsWith('/account/activity')
  const settings = pathname.startsWith('/account/settings')
  const services = pathname.startsWith('/account/services')

  return (
    <aside
      className="flex w-64 shrink-0 flex-col border-r px-3 py-8"
      style={{ backgroundColor: PL.peachSidebar, borderColor: PL.border }}
    >
      <div className="px-3 pb-8">
        <p className="text-xl font-bold uppercase tracking-tight" style={{ color: PL.red }}>
          {BRAND.clientHubName}
        </p>
        <p className="mt-1 text-xs uppercase tracking-wider" style={{ color: PL.muted }}>
          {tierLabel}
        </p>
      </div>

      <nav className="flex flex-col gap-1">
        <Link to="/account" className={itemCls(dash)} style={itemStyle(dash)}>
          <IconDashboard />
          Dashboard
        </Link>
        <Link to="/account/profile" className={itemCls(profile)} style={itemStyle(profile)}>
          <IconProfile />
          My profile
        </Link>
        <Link to="/account/orders" className={itemCls(orders)} style={itemStyle(orders)}>
          <IconOrders />
          Orders
        </Link>
        <Link to="/account/services" className={itemCls(services)} style={itemStyle(services)}>
          <IconWrench />
          Services
        </Link>
        <Link to="/account/activity" className={itemCls(activity)} style={itemStyle(activity)}>
          <IconActivity />
          Activity
        </Link>
        <Link to="/account/settings" className={itemCls(settings)} style={itemStyle(settings)}>
          <IconSettings />
          Settings
        </Link>
      </nav>

      <div className="min-h-8 flex-1" />

      <div className="px-2">
        <Link
          to="/catalog"
          className="flex w-full items-center justify-center rounded-lg border-2 py-3 text-sm font-semibold transition hover:bg-white/60"
          style={{ borderColor: PL.red, color: PL.red, backgroundColor: 'transparent' }}
        >
          Back to store
        </Link>
      </div>
    </aside>
  )
}
