import { Link, useLocation } from 'react-router-dom'

import { PL } from '../theme/precisionLens.js'

const accent = PL.red
const bg = '#0d1117'
const muted = '#8B949E'

function itemCls(active) {
  return `flex items-center gap-3 rounded-r-lg border-l-[3px] px-4 py-3 text-sm font-medium transition ${
    active ? 'text-white' : 'border-transparent text-[#8B949E] hover:bg-white/[0.04] hover:text-white'
  }`
}

function itemStyle(active) {
  return active
    ? { borderLeftColor: accent, backgroundColor: 'rgba(220, 38, 38, 0.1)' }
    : { borderLeftColor: 'transparent' }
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

  return (
    <aside
      className="flex w-64 shrink-0 flex-col border-r border-white/[0.06] px-3 py-8"
      style={{ backgroundColor: bg }}
    >
      <div className="px-3 pb-8">
        <p className="text-lg font-semibold tracking-tight text-white">Creator Hub</p>
        <p className="mt-0.5 text-xs uppercase tracking-wider" style={{ color: muted }}>
          {tierLabel}
        </p>
      </div>

      <nav className="flex flex-col gap-1">
        <Link to="/account" className={itemCls(dash)} style={itemStyle(dash)}>
          <IconProfile />
          Overview
        </Link>
        <Link to="/account/profile" className={itemCls(profile)} style={itemStyle(profile)}>
          <IconProfile />
          My profile
        </Link>
        <Link to="/account/orders" className={itemCls(orders)} style={itemStyle(orders)}>
          <IconOrders />
          Orders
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
          className="flex w-full items-center justify-center rounded-lg border border-white/10 py-3 text-sm font-medium text-white/80 transition hover:border-white/20 hover:bg-white/[0.04] hover:text-white"
        >
          Back to store
        </Link>
      </div>
    </aside>
  )
}
