import { Link, useLocation } from 'react-router-dom'
import { useAdminAuth } from '../context/AdminAuthContext.jsx'
import { VS } from '../theme/precisionLens.js'

const bg = '#121212'
const muted = '#8B949E'
const gradient = `linear-gradient(90deg, ${VS.coralFrom}, ${VS.coralTo})`

function linkCls(active) {
  return `text-[11px] font-black uppercase tracking-[0.2em] transition ${
    active ? 'text-white underline decoration-2 underline-offset-8' : 'text-[#8B949E] hover:text-white/90'
  }`
}

export default function AdminTopBar() {
  const { pathname } = useLocation()
  const { admin } = useAdminAuth()
  const dash = pathname === '/admin' || pathname === '/admin/'
  const orders = pathname.startsWith('/admin/orders')
  const inventory = pathname.startsWith('/admin/inventory') || pathname.startsWith('/admin/stock')
  const analytics = pathname.startsWith('/admin/analytics')

  const label = admin?.email ? admin.email.split('@')[0] : 'Admin'
  const access = 'LEVEL 4 ACCESS'

  return (
    <header
      className="flex shrink-0 items-center justify-between gap-4 border-b border-white/[0.06] px-6 py-4 lg:px-10"
      style={{ backgroundColor: bg }}
    >
      <nav className="flex flex-wrap items-center gap-6 lg:gap-10">
        <Link to="/admin" className={linkCls(dash)} style={dash ? { textDecorationColor: VS.coralFrom } : undefined}>
          Dashboard
        </Link>
        <Link to="/admin/orders" className={linkCls(orders)} style={orders ? { textDecorationColor: VS.coralFrom } : undefined}>
          Orders
        </Link>
        <Link to="/admin/inventory" className={linkCls(inventory)}>
          Inventory
        </Link>
        <Link to="/admin" className={linkCls(analytics)}>
          Analytics
        </Link>
      </nav>

      <div className="flex items-center gap-4">
        <button
          type="button"
          className="relative flex h-10 w-10 items-center justify-center rounded-full border border-white/[0.08] bg-white/[0.04] text-white/80 transition hover:bg-white/[0.08]"
          aria-label="Notifications"
        >
          <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.5">
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M14.857 17.082A23.848 23.848 0 0 0 20.31 16c.44-.08.69-.53.62-1.02-.65-4.22-3.08-7.02-6.93-7.02s-6.28 2.8-6.93 7.02c-.07.49.18.94.62 1.02a23.85 23.85 0 0 0 5.453 1.082M9 17v.75a3 3 0 0 0 6 0V17"
            />
          </svg>
          <span className="absolute right-2 top-2 h-2 w-2 rounded-full" style={{ background: VS.coralFrom }} />
        </button>
        <button
          type="button"
          className="flex h-10 w-10 items-center justify-center rounded-full border border-white/[0.08] bg-white/[0.04] text-white/80 transition hover:bg-white/[0.08]"
          aria-label="Settings"
        >
          <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.5">
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M9.594 3.94c.09-.542.56-.94 1.11-.94h2.593c.55 0 1.02.398 1.11.94l.213 1.281c.063.374.313.686.645.87.074.04.147.083.22.127.325.196.72.257 1.075.124l1.217-.456a1.125 1.125 0 0 1 1.37.49l1.296 2.247a1.125 1.125 0 0 1-.26 1.431l-1.003.827c-.293.24-.438.613-.43.992a7.723 7.723 0 0 1 0 .255c-.008.378.137.75.43.99l1.005.828c.424.35.534.954.26 1.43l-1.298 2.247a1.125 1.125 0 0 1-1.37.491l-1.217-.456c-.355-.133-.75-.072-1.076.124a6.47 6.47 0 0 1-.22.128c-.331.183-.581.495-.644.869l-.213 1.281c-.09.543-.56.94-1.11.94h-2.594c-.55 0-1.02-.398-1.11-.94l-.213-1.281c-.062-.374-.312-.686-.644-.87a6.52 6.52 0 0 1-.22-.127c-.325-.196-.72-.257-1.075-.124l-1.217.456a1.125 1.125 0 0 1-1.37-.49l-1.297-2.247a1.125 1.125 0 0 1 .26-1.431l1.004-.827c.292-.24.437-.613.43-.992a7.723 7.723 0 0 1 0-.255c.007-.38-.138-.751-.43-.99l-1.004-.828a1.125 1.125 0 0 1-.26-1.43l1.297-2.247a1.125 1.125 0 0 1 1.37-.491l1.216.456c.356.133.751.072 1.076-.124.072-.044.146-.087.22-.128.332-.183.582-.495.644-.869l.214-1.281Z"
            />
            <path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z" />
          </svg>
        </button>
        <div className="hidden items-center gap-3 sm:flex">
          <div className="text-right">
            <p className="text-xs font-bold capitalize text-white">{label} Profile</p>
            <p className="text-[10px] font-mono uppercase tracking-wider" style={{ color: muted }}>
              {access}
            </p>
          </div>
          <div
            className="flex h-11 w-11 items-center justify-center rounded-full border border-white/[0.1] text-sm font-bold text-white"
            style={{ background: gradient }}
            aria-hidden
          >
            {label.slice(0, 1).toUpperCase()}
          </div>
        </div>
      </div>
    </header>
  )
}
