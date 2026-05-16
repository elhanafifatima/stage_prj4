import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { apiAdminOrderStats, apiAdminOrders } from '../api/adminApi.js'
import { useToast } from '../context/ToastContext.jsx'
import { ADMIN } from '../theme/precisionLens.js'

const surface = '#121212'
const card = '#1A1A1A'
const muted = '#A1A1AA'

export default function AdminAnalytics() {
  const { showToast } = useToast()
  const [stats, setStats] = useState(null)
  const [recent, setRecent] = useState([])
  const [loading, setLoading] = useState(true)

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const [s, list] = await Promise.all([
        apiAdminOrderStats(),
        apiAdminOrders({ per_page: 8, page: 1, status: 'ALL' }),
      ])
      setStats(s)
      setRecent(Array.isArray(list.data) ? list.data : [])
    } catch (e) {
      showToast(e?.message || 'Failed to load analytics', 'error')
    } finally {
      setLoading(false)
    }
  }, [showToast])

  useEffect(() => {
    load()
  }, [load])

  const barData = useMemo(() => {
    if (!stats) return []
    return [
      { name: 'Products', n: stats.productsTotal ?? 0 },
      { name: 'Orders', n: stats.ordersTotal ?? 0 },
    ]
  }, [stats])

  return (
    <div className="min-h-full px-6 py-8 lg:px-10 lg:py-10" style={{ backgroundColor: surface }}>
      <header className="mb-8">
        <h1 className="text-2xl font-bold tracking-tight text-white lg:text-3xl">Analytics</h1>
        <p className="mt-1 text-sm" style={{ color: muted }}>
          Order volume and revenue snapshot —{' '}
          <Link to="/admin" className="underline-offset-2 hover:underline" style={{ color: ADMIN.coralFrom }}>
            Dashboard
          </Link>
        </p>
      </header>

      {loading ? (
        <p className="text-sm text-white/50">Loading…</p>
      ) : (
        <div className="grid gap-6 lg:grid-cols-2">
          <section className="rounded-xl border border-white/[0.06] p-6" style={{ backgroundColor: card }}>
            <h2 className="text-xs font-bold uppercase tracking-wider text-white">Fulfillment</h2>
            <ul className="mt-4 space-y-3 text-sm" style={{ color: muted }}>
              <li className="flex justify-between">
                <span>Orders today</span>
                <span className="font-mono text-white">{stats?.ordersToday ?? '—'}</span>
              </li>
              <li className="flex justify-between">
                <span>Pending shipments</span>
                <span className="font-mono text-white">{stats?.pendingShipments ?? '—'}</span>
              </li>
              <li className="flex justify-between">
                <span>Total orders (DB)</span>
                <span className="font-mono text-white">{stats?.ordersTotal ?? '—'}</span>
              </li>
              <li className="flex justify-between">
                <span>Products in catalog</span>
                <span className="font-mono text-white">{stats?.productsTotal ?? '—'}</span>
              </li>
            </ul>
          </section>
          <section className="rounded-xl border border-white/[0.06] p-6" style={{ backgroundColor: card }}>
            <h2 className="text-xs font-bold uppercase tracking-wider text-white">Revenue (month)</h2>
            <p className="mt-4 text-3xl font-black text-white">
              {stats?.monthlyRevenue != null
                ? `$${Number(stats.monthlyRevenue).toLocaleString('en-US', { maximumFractionDigits: 0 })}`
                : '—'}
            </p>
            <p className="mt-2 text-xs" style={{ color: muted }}>
              Goal progress: {stats?.monthlyRevenueProgressPct ?? 0}% of monthly target
            </p>
            <p className="mt-2 text-xs" style={{ color: muted }}>
              All-time revenue (excl. canceled):{' '}
              <span className="font-mono text-white/90">
                ${stats?.revenueTotal != null ? Number(stats.revenueTotal).toLocaleString('en-US', { maximumFractionDigits: 0 }) : '—'}
              </span>
            </p>
          </section>

          <section className="rounded-xl border border-white/[0.06] p-6 lg:col-span-2" style={{ backgroundColor: card }}>
            <h2 className="text-xs font-bold uppercase tracking-wider text-white">Catalog vs orders</h2>
            <div className="mt-4 h-56 w-full min-w-0">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={barData} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" />
                  <XAxis dataKey="name" tick={{ fill: '#A1A1AA', fontSize: 11 }} />
                  <YAxis tick={{ fill: '#A1A1AA', fontSize: 11 }} allowDecimals={false} />
                  <Tooltip
                    contentStyle={{ backgroundColor: '#1A1A1A', border: '1px solid rgba(255,255,255,0.08)' }}
                    formatter={(v) => [v, 'Count']}
                  />
                  <Bar dataKey="n" fill={ADMIN.coralFrom} radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </section>

          <section className="rounded-xl border border-white/[0.06] p-6 lg:col-span-2" style={{ backgroundColor: card }}>
            <h2 className="text-xs font-bold uppercase tracking-wider text-white">Recent orders</h2>
            <ul className="mt-4 divide-y divide-white/[0.06]">
              {recent.length === 0 ? (
                <li className="py-4 text-sm text-white/40">No orders yet.</li>
              ) : (
                recent.map((r) => (
                  <li key={r.id} className="flex flex-wrap items-center justify-between gap-2 py-3 text-sm">
                    <span className="font-mono text-white">{r.displayOrderId || r.orderNumber}</span>
                    <span style={{ color: muted }}>{r.customerName}</span>
                    <span className="text-white/80">{r.status}</span>
                  </li>
                ))
              )}
            </ul>
            <Link
              to="/admin/orders"
              className="mt-4 inline-block text-xs font-bold uppercase tracking-wider hover:underline"
              style={{ color: ADMIN.coralFrom }}
            >
              Open orders →
            </Link>
          </section>
        </div>
      )}
    </div>
  )
}
