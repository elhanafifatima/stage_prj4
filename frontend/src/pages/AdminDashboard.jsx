import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { apiAdminClients, apiAdminOrders } from '../api/adminApi.js'
import { useToast } from '../context/ToastContext.jsx'
import { VS } from '../theme/precisionLens.js'

const accent = VS.red
const bg = '#000000'
const card = '#1E1E1E'
const muted = '#A1A1AA'

function IconBoxTeal() {
  return (
    <div className="flex h-11 w-11 items-center justify-center rounded-lg" style={{ backgroundColor: 'rgba(211,47,47,0.18)' }}>
      <svg className="h-5 w-5" style={{ color: accent }} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.5">
        <path strokeLinecap="round" strokeLinejoin="round" d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" />
      </svg>
    </div>
  )
}

function IconWalletPurple() {
  const c = '#A78BFA'
  return (
    <div className="flex h-11 w-11 items-center justify-center rounded-lg" style={{ backgroundColor: 'rgba(167,139,250,0.15)' }}>
      <svg className="h-5 w-5" style={{ color: c }} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.5">
        <path strokeLinecap="round" strokeLinejoin="round" d="M21 12c0 1.657-1.567 3-3.5 3H17v2.25A2.25 2.25 0 0 1 14.75 19.5h-9.5A2.25 2.25 0 0 1 3 17.25V8.25A2.25 2.25 0 0 1 5.25 6H6c1.933 0 3.5 1.343 3.5 3v.75M9 6h7.125c.621 0 1.125.504 1.125 1.125v11.25c0 .621-.504 1.125-1.125 1.125H9a3 3 0 0 1-3-3V9a3 3 0 0 1 3-3Z" />
      </svg>
    </div>
  )
}

function IconWarningRed() {
  return (
    <div className="flex h-11 w-11 items-center justify-center rounded-lg" style={{ backgroundColor: 'rgba(248,113,113,0.12)' }}>
      <svg className="h-5 w-5 text-red-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.5">
        <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v4m0 4h.01M10.29 3.86 1.82 18a2 2 0 0 0 1.99 2.14h14.38a2 2 0 0 0 1.99-2.14L13.71 3.86a2 2 0 0 0-3.42 0Z" />
      </svg>
    </div>
  )
}

function IconTruck() {
  return (
    <div className="flex h-11 w-11 items-center justify-center rounded-lg bg-white/[0.06]">
      <svg className="h-5 w-5 text-white/90" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.5">
        <path strokeLinecap="round" strokeLinejoin="round" d="M8.25 18.75a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3Zm12 0a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3Zm-9-3.75h3.75m-9-3H12M3.375 5.25h9.75v9.75h-9.75V5.25Zm9.75 0 2.25 4.5h3.75v5.25h-3.75" />
      </svg>
    </div>
  )
}

function TrendUpTeal() {
  return (
    <svg className="h-5 w-5" style={{ color: accent }} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
      <path strokeLinecap="round" strokeLinejoin="round" d="M4 14l4-4 4 4 8-8" />
    </svg>
  )
}

function TrendDownRed() {
  return (
    <svg className="h-5 w-5 text-red-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
      <path strokeLinecap="round" strokeLinejoin="round" d="M4 10l4 4 4-4 8 8" />
    </svg>
  )
}

function TrendFlat() {
  return (
    <svg className="h-5 w-5 text-white/35" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
      <path strokeLinecap="round" strokeLinejoin="round" d="M4 12h16" />
    </svg>
  )
}

function IconSearch() {
  return (
    <svg className="h-4 w-4 text-white/40" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.5">
      <path strokeLinecap="round" strokeLinejoin="round" d="m21 21-4.2-4.2M19 11a8 8 0 1 1-16 0 8 8 0 0 1 16 0Z" />
    </svg>
  )
}

function IconUser() {
  return (
    <svg className="h-5 w-5 text-white/80" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.5">
      <path strokeLinecap="round" strokeLinejoin="round" d="M16 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0ZM4 21a8 8 0 0 1 16 0" />
    </svg>
  )
}

function IconEfficiency() {
  return (
    <svg className="mx-auto h-8 w-8" style={{ color: accent }} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.5">
      <path strokeLinecap="round" strokeLinejoin="round" d="M4 18v-6m4 6V9m4 9V6m4 12v-3m4 3v-9" />
    </svg>
  )
}

function StatCard({ icon, title, value, sub, subColor }) {
  return (
    <div className="rounded-xl border border-white/[0.06] p-5" style={{ backgroundColor: card }}>
      <div className="flex items-start justify-between gap-3">
        {icon}
        <div className="min-w-0 text-right">
          <p className="text-xs font-medium uppercase tracking-wider" style={{ color: muted }}>
            {title}
          </p>
          <p className="mt-2 text-2xl font-bold tracking-tight text-white">{value}</p>
          {sub ? (
            <p className="mt-1 text-xs" style={{ color: subColor || muted }}>
              {sub}
            </p>
          ) : null}
        </div>
      </div>
    </div>
  )
}

export default function AdminDashboard() {
  const { showToast } = useToast()
  const [orders, setOrders] = useState([])
  const [clients, setClients] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  useEffect(() => {
    let cancel = false
    ;(async () => {
      try {
        const [{ data: orderRows }, clientRows] = await Promise.all([apiAdminOrders({ per_page: 500 }), apiAdminClients()])
        if (cancel) return
        setOrders(orderRows)
        setClients(clientRows)
      } catch (e) {
        if (cancel) return
        setError(e?.message || 'Failed to load dashboard data')
        showToast(e?.message || 'Failed to load admin data', 'error')
      } finally {
        if (!cancel) setLoading(false)
      }
    })()
    return () => {
      cancel = true
    }
  }, [showToast])

  const totalRevenue = useMemo(() => orders.reduce((sum, o) => sum + (Number(o.total) || 0), 0), [orders])
  const totalOrders = orders.length
  const totalClients = clients.length
  const pendingOrders = useMemo(() => orders.filter((o) => String(o.status || '').toLowerCase() !== 'delivered').length, [orders])

  const tableRows = useMemo(
    () =>
      orders.slice(0, 8).map((o) => ({
        id: o.id,
        name: o.shipTo?.fullName || o.customerName || 'Client order',
        sku: o.orderNumber || 'N/A',
        category: `${o.lines?.length || 0} line(s)`,
        stock: `$${Number(o.total || 0).toFixed(2)}`,
        status: o.status || 'Processing',
        statusType: String(o.status || '').toLowerCase() === 'processing' ? 'red' : 'teal',
        trend: 'flat',
      })),
    [orders],
  )

  return (
    <div className="min-h-full px-6 py-8 lg:px-10 lg:py-10" style={{ backgroundColor: bg }}>
      <header className="mb-10 flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-white lg:text-4xl">Inventory Command Center</h1>
          <p className="mt-2 text-sm lg:text-base" style={{ color: muted }}>
            Real-time status of your VisionSecur operations
          </p>
        </div>
        <div className="flex items-center gap-3">
          <div
            className="flex flex-1 items-center gap-2 rounded-lg border border-white/[0.08] px-3 py-2.5 lg:w-72"
            style={{ backgroundColor: card }}
          >
            <IconSearch />
            <input
              type="search"
              placeholder="Search components..."
              className="min-w-0 flex-1 bg-transparent text-sm text-white placeholder:text-white/35 focus:outline-none"
            />
          </div>
          <button
            type="button"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-white/[0.08] bg-white/[0.06] transition hover:bg-white/[0.1]"
            aria-label="Profile"
          >
            <IconUser />
          </button>
        </div>
      </header>

      {error ? <p className="mb-4 text-sm text-red-400">{error}</p> : null}
      <section className="mb-10 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          icon={<IconBoxTeal />}
          title="Total Clients"
          value={String(totalClients)}
          sub={loading ? 'Loading…' : 'From MongoDB users collection'}
          subColor={accent}
        />
        <StatCard
          icon={<IconWalletPurple />}
          title="Orders Revenue"
          value={`$${totalRevenue.toFixed(2)}`}
          sub={loading ? 'Loading…' : 'Sum of all order totals'}
          subColor="#A78BFA"
        />
        <StatCard
          icon={<IconWarningRed />}
          title="Pending Orders"
          value={String(pendingOrders)}
          sub="Orders requiring fulfillment"
          subColor="#F87171"
        />
        <StatCard
          icon={<IconTruck />}
          title="Total Orders"
          value={String(totalOrders)}
          sub="Fetched from MongoDB"
          subColor={muted}
        />
      </section>

      <section className="mb-10 grid grid-cols-1 gap-6 xl:grid-cols-5">
        <div className="rounded-xl border border-white/[0.06] xl:col-span-3" style={{ backgroundColor: card }}>
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.06] px-5 py-4">
            <h2 className="text-base font-semibold text-white">Recent Orders</h2>
            <Link to="/admin/orders" className="text-xs font-bold uppercase tracking-wider hover:underline" style={{ color: accent }}>
              View all orders
            </Link>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] text-left text-sm">
              <thead>
                <tr className="border-b border-white/[0.06] text-[11px] font-semibold uppercase tracking-wider" style={{ color: muted }}>
                  <th className="px-5 py-3">Component</th>
                  <th className="px-5 py-3">Category</th>
                  <th className="px-5 py-3">Stock</th>
                  <th className="px-5 py-3">Status</th>
                  <th className="px-5 py-3 text-center">Trend</th>
                </tr>
              </thead>
              <tbody>
                {tableRows.map((row) => (
                  <tr key={row.id || row.sku} className="border-b border-white/[0.04] last:border-0">
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-3">
                        <div className="h-9 w-9 shrink-0 rounded-lg bg-white/[0.06]" />
                        <div>
                          <p className="font-medium text-white">{row.name}</p>
                          <p className="text-xs" style={{ color: muted }}>
                            SKU: {row.sku}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="px-5 py-4" style={{ color: muted }}>
                      {row.category}
                    </td>
                    <td className="px-5 py-4 font-mono text-white">{row.stock}</td>
                    <td className="px-5 py-4">
                      <span
                        className="inline-block rounded-md px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide"
                        style={{
                          backgroundColor:
                            row.statusType === 'teal'
                              ? 'rgba(211,47,47,0.18)'
                              : row.statusType === 'red'
                                ? 'rgba(248,113,113,0.15)'
                                : 'rgba(255,255,255,0.08)',
                          color:
                            row.statusType === 'teal' ? accent : row.statusType === 'red' ? '#F87171' : muted,
                        }}
                      >
                        {row.status}
                      </span>
                    </td>
                    <td className="px-5 py-4 text-center">
                      {row.trend === 'up' ? <TrendUpTeal /> : row.trend === 'down' ? <TrendDownRed /> : <TrendFlat />}
                    </td>
                  </tr>
                ))}
                {!loading && tableRows.length === 0 ? (
                  <tr>
                    <td className="px-5 py-4 text-white/50" colSpan={5}>
                      No orders found.
                    </td>
                  </tr>
                ) : null}
              </tbody>
            </table>
          </div>
        </div>

        <div className="rounded-xl border border-white/[0.06] xl:col-span-2" style={{ backgroundColor: card }}>
          <div className="border-b border-white/[0.06] px-5 py-4">
            <h2 className="text-base font-semibold text-white">Recent Clients</h2>
          </div>
          <ul className="divide-y divide-white/[0.04] px-5 py-2">
            {clients.slice(0, 6).map((a, i) => (
              <li key={i} className="flex gap-3 py-4">
                <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full" style={{ backgroundColor: accent }} />
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-bold uppercase tracking-wide text-white">{a.displayName || a.email}</p>
                  <p className="mt-1 text-[11px] uppercase tracking-wider" style={{ color: muted }}>
                    {a.email}
                  </p>
                </div>
              </li>
            ))}
            {!loading && clients.length === 0 ? <li className="py-4 text-xs text-white/50">No clients found.</li> : null}
          </ul>
        </div>
      </section>

      <section className="mb-12 grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="rounded-xl border border-white/[0.06] p-5" style={{ backgroundColor: card }}>
          <h3 className="text-sm font-semibold text-white">Stock Utilization</h3>
          <div className="mt-5 space-y-5">
            {[
              { label: 'Lenses', pct: 84 },
              { label: 'Sensors', pct: 22 },
              { label: 'Casings', pct: 61 },
            ].map((b) => (
              <div key={b.label}>
                <div className="mb-1.5 flex justify-between text-xs" style={{ color: muted }}>
                  <span>{b.label}</span>
                  <span className="font-mono text-white">{b.pct}%</span>
                </div>
                <div className="h-2 overflow-hidden rounded-full bg-white/[0.06]">
                  <div
                    className="h-full rounded-full transition-all"
                    style={{ width: `${b.pct}%`, backgroundColor: accent }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-xl border border-white/[0.06] p-6 text-center" style={{ backgroundColor: card }}>
          <h3 className="text-sm font-semibold text-white">Efficiency Score</h3>
          <IconEfficiency />
          <p className="mt-2 text-4xl font-bold text-white">94.2</p>
          <p className="mt-3 text-[10px] font-bold uppercase tracking-[0.2em]" style={{ color: accent }}>
            Optimized logistical flow
          </p>
        </div>

        <div className="rounded-xl border border-white/[0.06] p-6" style={{ backgroundColor: card }}>
          <h3 className="text-sm font-semibold text-white">Need Maintenance?</h3>
          <p className="mt-2 text-sm leading-relaxed" style={{ color: muted }}>
            Schedule a calibration visit or firmware audit for field-deployed units.
          </p>
          <a href="#" className="mt-4 inline-flex items-center text-xs font-bold uppercase tracking-wider hover:underline" style={{ color: accent }}>
            Open support ticket →
          </a>
        </div>
      </section>

      <footer className="border-t border-white/[0.06] pt-8">
        <div className="flex flex-wrap justify-center gap-x-8 gap-y-2">
          {['Privacy Policy', 'Terms of Service', 'Shipping', 'Returns'].map((label) => (
            <a key={label} href="#" className="text-[11px] font-semibold uppercase tracking-[0.2em] hover:text-white" style={{ color: muted }}>
              {label}
            </a>
          ))}
        </div>
        <p className="mt-6 text-center text-[10px] font-medium uppercase tracking-[0.15em]" style={{ color: muted }}>
          © 2024 VisionSecur Digital Flagship. All rights reserved.
        </p>
      </footer>
    </div>
  )
}
