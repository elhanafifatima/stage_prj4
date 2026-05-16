import { Link, useLocation } from 'react-router-dom'
import { useAdminAuth } from '../context/AdminAuthContext.jsx'
import { ADMIN } from '../theme/precisionLens.js'

function linkCls(active) {
  return `pb-1 text-[11px] font-bold uppercase tracking-[0.18em] transition border-b-2 ${
    active ? 'border-current' : 'border-transparent hover:opacity-80'
  }`
}

export default function AdminTopBar() {
  const { pathname } = useLocation()
  const { admin } = useAdminAuth()
  const dash = pathname === '/admin' || pathname === '/admin/'
  const inventory = pathname.startsWith('/admin/inventory') || pathname.startsWith('/admin/stock')
  const analytics = pathname.startsWith('/admin/analytics')

  const label = admin?.email ? admin.email.split('@')[0] : 'Admin'
  const access = 'LEVEL 5 ACCESS'

  const linkStyle = (active) => ({
    color: active ? ADMIN.navy : ADMIN.muted,
    borderBottomColor: active ? ADMIN.red : 'transparent',
  })

  return (
    <header
      className="flex shrink-0 items-center justify-between gap-4 border-b px-6 py-4 lg:px-10"
      style={{ backgroundColor: ADMIN.topBar, borderColor: ADMIN.border }}
    >
      <nav className="flex flex-wrap items-center gap-6 lg:gap-10">
        <Link to="/admin" className={linkCls(dash)} style={linkStyle(dash)}>
          System overview
        </Link>
        <Link to="/admin/inventory" className={linkCls(inventory)} style={linkStyle(inventory)}>
          Stock audit
        </Link>
        <Link to="/admin/warehouse-layout" className={linkCls(pathname.startsWith('/admin/warehouse'))} style={linkStyle(pathname.startsWith('/admin/warehouse'))}>
          Live map
        </Link>
        <Link to="/admin/analytics" className={linkCls(analytics)} style={linkStyle(analytics)}>
          Analytics
        </Link>
      </nav>

      <div className="flex min-w-0 flex-1 items-center justify-end gap-3 lg:max-w-md">
        <div
          className="hidden min-w-0 flex-1 items-center gap-2 rounded-lg border px-3 py-2 md:flex"
          style={{ backgroundColor: ADMIN.pageBg, borderColor: ADMIN.border }}
        >
          <svg className="h-4 w-4 shrink-0 text-slate-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.5">
            <path strokeLinecap="round" strokeLinejoin="round" d="m21 21-4.2-4.2M19 11a8 8 0 1 1-16 0 8 8 0 0 1 16 0Z" />
          </svg>
          <input
            type="search"
            placeholder="Global system search…"
            className="min-w-0 flex-1 bg-transparent text-sm text-slate-800 placeholder:text-slate-400 focus:outline-none"
          />
        </div>
      </div>

      <div className="flex shrink-0 items-center gap-3">
        <button
          type="button"
          className="relative flex h-10 w-10 items-center justify-center rounded-full border text-slate-600 transition hover:bg-slate-50"
          style={{ borderColor: ADMIN.border }}
          aria-label="Notifications"
        >
          <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.5">
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M14.857 17.082A23.848 23.848 0 0 0 20.31 16c.44-.08.69-.53.62-1.02-.65-4.22-3.08-7.02-6.93-7.02s-6.28 2.8-6.93 7.02c-.07.49.18.94.62 1.02a23.85 23.85 0 0 0 5.453 1.082M9 17v.75a3 3 0 0 0 6 0V17"
            />
          </svg>
          <span className="absolute right-2 top-2 h-2 w-2 rounded-full" style={{ backgroundColor: ADMIN.red }} />
        </button>
        <button
          type="button"
          className="flex h-10 w-10 items-center justify-center rounded-full border text-slate-600 transition hover:bg-slate-50"
          style={{ borderColor: ADMIN.border }}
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
          <div className="min-w-0 text-right">
            <p className="truncate text-xs font-bold capitalize text-slate-900">{label}</p>
            <p className="text-[10px] font-semibold uppercase tracking-wider" style={{ color: ADMIN.muted }}>
              {access}
            </p>
          </div>
          <div
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border text-sm font-bold text-white"
            style={{ backgroundColor: ADMIN.navy, borderColor: ADMIN.border }}
            aria-hidden
          >
            {label.slice(0, 1).toUpperCase()}
          </div>
        </div>
      </div>
    </header>
  )
}
