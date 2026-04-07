import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import {
  apiAdminCreateOrder,
  apiAdminOrderDetail,
  apiAdminOrderInvoiceBlob,
  apiAdminOrders,
  apiAdminOrderStats,
} from '../api/adminApi.js'
import { useToast } from '../context/ToastContext.jsx'
import { VS } from '../theme/precisionLens.js'

const surface = '#121212'
const card = '#1A1A1A'
const muted = '#A1A1AA'
const gradientBtn = `linear-gradient(135deg, ${VS.coralFrom}, ${VS.coralTo})`

const FILTERS = [
  { key: 'ALL', label: 'ALL' },
  { key: 'PROCESSING', label: 'PROCESSING' },
  { key: 'SHIPPED', label: 'SHIPPED' },
  { key: 'CANCELED', label: 'CANCELED' },
]

function formatMoney(n) {
  const v = Number(n) || 0
  return v.toLocaleString('en-US', { style: 'currency', currency: 'USD' })
}

function formatRevenueShort(n) {
  const v = Number(n) || 0
  if (v >= 1_000_000) return `$${(v / 1_000_000).toFixed(1)}M`
  if (v >= 1000) return `$${(v / 1000).toFixed(1)}K`
  return formatMoney(v)
}

function statusBadgeStyle(status) {
  const s = String(status || '').toLowerCase()
  if (s === 'processing')
    return { bg: 'rgba(234, 179, 8, 0.18)', color: '#FACC15', border: '1px solid rgba(234,179,8,0.35)' }
  if (s === 'delivered')
    return { bg: 'rgba(34, 197, 94, 0.15)', color: '#4ADE80', border: '1px solid rgba(34,197,94,0.3)' }
  if (s === 'shipped')
    return { bg: 'rgba(59, 130, 246, 0.15)', color: '#60A5FA', border: '1px solid rgba(59,130,246,0.3)' }
  if (s === 'canceled')
    return { bg: 'transparent', color: '#F87171', border: '1px solid rgba(248,113,113,0.55)' }
  return { bg: 'rgba(255,255,255,0.06)', color: muted, border: '1px solid rgba(255,255,255,0.08)' }
}

function StatusBadge({ status }) {
  const st = statusBadgeStyle(status)
  return (
    <span
      className="inline-block rounded-md px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide"
      style={{ backgroundColor: st.bg, color: st.color, border: st.border }}
    >
      {status}
    </span>
  )
}

export default function AdminOrders() {
  const { showToast } = useToast()
  const [searchParams, setSearchParams] = useSearchParams()
  const [stats, setStats] = useState(null)
  const [rows, setRows] = useState([])
  const [meta, setMeta] = useState({ total: 0, per_page: 5, current_page: 1, last_page: 1 })
  const [loading, setLoading] = useState(true)
  const [q, setQ] = useState('')
  const [qDebounced, setQDebounced] = useState('')
  const [filter, setFilter] = useState('PROCESSING')
  const [page, setPage] = useState(1)
  const [detail, setDetail] = useState(null)
  const [detailLoading, setDetailLoading] = useState(false)
  const [addOpen, setAddOpen] = useState(false)
  const [addBusy, setAddBusy] = useState(false)
  const [addForm, setAddForm] = useState({
    fullName: '',
    email: '',
    street: '',
    city: '',
    zip: '',
    country: 'USA',
    lineName: 'Sentinel X-400',
    quantity: 1,
    unitPrice: 1000,
  })

  useEffect(() => {
    const t = setTimeout(() => setQDebounced(q.trim()), 320)
    return () => clearTimeout(t)
  }, [q])

  useEffect(() => {
    if (searchParams.get('new') !== '1') return
    setAddOpen(true)
    const next = new URLSearchParams(searchParams)
    next.delete('new')
    setSearchParams(next, { replace: true })
  }, [searchParams, setSearchParams])

  const loadStats = useCallback(async () => {
    try {
      const s = await apiAdminOrderStats()
      setStats(s)
    } catch (e) {
      showToast(e?.message || 'Failed to load stats', 'error')
    }
  }, [showToast])

  const loadOrders = useCallback(async () => {
    setLoading(true)
    try {
      const status = filter === 'ALL' ? 'ALL' : filter
      const { data, meta: m } = await apiAdminOrders({
        q: qDebounced || undefined,
        status,
        page,
        per_page: 5,
      })
      setRows(data)
      setMeta(m)
    } catch (e) {
      showToast(e?.message || 'Failed to load orders', 'error')
    } finally {
      setLoading(false)
    }
  }, [filter, page, qDebounced, showToast])

  useEffect(() => {
    loadStats()
  }, [loadStats])

  useEffect(() => {
    loadOrders()
  }, [loadOrders])

  useEffect(() => {
    setPage(1)
  }, [filter, qDebounced])

  const openDetail = async (id) => {
    setDetailLoading(true)
    setDetail(null)
    try {
      const d = await apiAdminOrderDetail(id)
      setDetail(d)
    } catch (e) {
      showToast(e?.message || 'Failed to load order', 'error')
    } finally {
      setDetailLoading(false)
    }
  }

  const downloadInvoice = async (id) => {
    try {
      const blob = await apiAdminOrderInvoiceBlob(id)
      const url = URL.createObjectURL(blob)
      window.open(url, '_blank', 'noopener,noreferrer')
      setTimeout(() => URL.revokeObjectURL(url), 120_000)
    } catch (e) {
      showToast(e?.message || 'Invoice download failed', 'error')
    }
  }

  const submitAdd = async (e) => {
    e.preventDefault()
    setAddBusy(true)
    const subtotal = Number(addForm.quantity) * Number(addForm.unitPrice)
    const tax = Math.round(subtotal * 0.095 * 100) / 100
    const shipping = 0
    const total = subtotal + tax + shipping
    try {
      await apiAdminCreateOrder({
        total,
        subtotal,
        shipping,
        tax,
        lines: [
          {
            id: 'line-1',
            name: addForm.lineName,
            sku: '',
            quantity: Number(addForm.quantity),
            unitPrice: Number(addForm.unitPrice),
          },
        ],
        shipTo: {
          fullName: addForm.fullName,
          email: addForm.email,
          company: '',
          street: addForm.street,
          city: addForm.city,
          zip: addForm.zip,
          country: addForm.country,
        },
        customerProfile: { title: '', phone: '' },
      })
      showToast('Order created', 'success')
      setAddOpen(false)
      loadOrders()
      loadStats()
    } catch (err) {
      showToast(err?.message || 'Create failed', 'error')
    } finally {
      setAddBusy(false)
    }
  }

  const timelineSorted = useMemo(() => {
    const t = detail?.timeline
    if (!Array.isArray(t)) return []
    return [...t].sort((a, b) => {
      const da = a.at ? new Date(a.at).getTime() : 0
      const db = b.at ? new Date(b.at).getTime() : 0
      return db - da
    })
  }, [detail])

  const deltaStr = stats ? `${stats.ordersTodayDeltaPct >= 0 ? '+' : ''}${stats.ordersTodayDeltaPct}%` : '—'
  const ordersToday = stats?.ordersToday ?? '—'
  const pending = stats?.pendingShipments ?? '—'
  const overdue = stats?.pendingOverdue ?? 0
  const revPct = stats?.monthlyRevenueProgressPct ?? 0
  const revLabel = stats ? formatRevenueShort(stats.monthlyRevenue) : '—'

  return (
    <div className="min-h-full px-6 py-8 lg:px-10 lg:py-10" style={{ backgroundColor: surface }}>
      <header className="mb-8">
        <h1 className="text-2xl font-bold tracking-tight text-white lg:text-3xl">Orders</h1>
        <p className="mt-1 text-sm" style={{ color: muted }}>
          Fulfillment queue and customer shipments —{' '}
          <Link to="/admin" className="underline-offset-2 hover:underline" style={{ color: VS.coralFrom }}>
            Back to dashboard
          </Link>
        </p>
      </header>

      <section className="mb-8 grid grid-cols-1 gap-4 md:grid-cols-3">
        <div className="rounded-xl border border-white/[0.06] p-5" style={{ backgroundColor: card }}>
          <p className="text-[11px] font-bold uppercase tracking-wider" style={{ color: muted }}>
            Total orders today
          </p>
          <p className="mt-2 text-3xl font-black text-white">{ordersToday}</p>
          <p className="mt-1 text-xs" style={{ color: VS.coralFrom }}>
            {deltaStr} vs yesterday
          </p>
        </div>
        <div className="rounded-xl border border-white/[0.06] p-5" style={{ backgroundColor: card }}>
          <p className="text-[11px] font-bold uppercase tracking-wider" style={{ color: muted }}>
            Pending shipments
          </p>
          <p className="mt-2 text-3xl font-black text-white">{pending}</p>
          <p className="mt-1 text-xs text-amber-400/90">Critical: {overdue} overdue</p>
        </div>
        <div className="rounded-xl border border-white/[0.06] p-5" style={{ backgroundColor: card }}>
          <p className="text-[11px] font-bold uppercase tracking-wider" style={{ color: muted }}>
            Monthly revenue
          </p>
          <p className="mt-2 text-3xl font-black text-white">{revLabel}</p>
          <div className="mt-3 h-2 overflow-hidden rounded-full bg-white/[0.08]">
            <div className="h-full rounded-full transition-all" style={{ width: `${revPct}%`, background: gradientBtn }} />
          </div>
          <p className="mt-1 text-[11px]" style={{ color: muted }}>
            {revPct}% of monthly goal
          </p>
        </div>
      </section>

      <div className="mb-5 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div
          className="flex max-w-xl flex-1 items-center gap-2 rounded-lg border border-white/[0.08] px-3 py-2.5"
          style={{ backgroundColor: card }}
        >
          <svg className="h-4 w-4 shrink-0 text-white/40" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.5">
            <path strokeLinecap="round" strokeLinejoin="round" d="m21 21-4.2-4.2M19 11a8 8 0 1 1-16 0 8 8 0 0 1 16 0Z" />
          </svg>
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search Order ID, Customer, or Camera Model…"
            className="min-w-0 flex-1 bg-transparent text-sm text-white placeholder:text-white/35 focus:outline-none"
          />
        </div>
        <div className="flex flex-wrap gap-2">
          {FILTERS.map((f) => {
            const active = filter === f.key
            return (
              <button
                key={f.key}
                type="button"
                onClick={() => setFilter(f.key)}
                className="rounded-lg px-4 py-2 text-[10px] font-black uppercase tracking-wider transition"
                style={
                  active
                    ? { background: gradientBtn, color: '#fff' }
                    : { backgroundColor: 'rgba(255,255,255,0.06)', color: muted }
                }
              >
                {f.label}
              </button>
            )
          })}
        </div>
      </div>

      <div className="overflow-hidden rounded-xl border border-white/[0.06]" style={{ backgroundColor: card }}>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[720px] text-left text-sm">
            <thead>
              <tr className="border-b border-white/[0.06] text-[10px] font-bold uppercase tracking-wider" style={{ color: muted }}>
                <th className="px-5 py-3">Order ID</th>
                <th className="px-5 py-3">Customer name</th>
                <th className="px-5 py-3">Equipment</th>
                <th className="px-5 py-3">Status</th>
                <th className="px-5 py-3">Value</th>
                <th className="px-5 py-3">Date</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={6} className="px-5 py-10 text-center text-white/50">
                    Loading…
                  </td>
                </tr>
              ) : (
                rows.map((r) => (
                  <tr
                    key={r.id}
                    className="cursor-pointer border-b border-white/[0.04] transition hover:bg-white/[0.03]"
                    onClick={() => openDetail(r.id)}
                  >
                    <td className="px-5 py-4 font-mono text-xs text-white">{r.displayOrderId || `#${r.orderNumber}`}</td>
                    <td className="px-5 py-4 text-white">{r.customerName}</td>
                    <td className="max-w-[200px] truncate px-5 py-4" style={{ color: muted }}>
                      {r.equipment}
                    </td>
                    <td className="px-5 py-4">
                      <StatusBadge status={r.status} />
                    </td>
                    <td className="px-5 py-4 font-mono text-white">{formatMoney(r.value)}</td>
                    <td className="px-5 py-4 text-xs" style={{ color: muted }}>
                      {r.placedAt ? new Date(r.placedAt).toLocaleDateString() : '—'}
                    </td>
                  </tr>
                ))
              )}
              {!loading && rows.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-5 py-10 text-center text-white/50">
                    No orders match this filter.
                  </td>
                </tr>
              ) : null}
            </tbody>
          </table>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/[0.06] px-5 py-3 text-xs" style={{ color: muted }}>
          <span>
            Showing {rows.length} of {meta.total} orders
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={page <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="rounded border border-white/10 px-3 py-1 text-white transition enabled:hover:bg-white/10 disabled:opacity-30"
            >
              ←
            </button>
            <span className="tabular-nums text-white/80">
              {page} / {Math.max(1, meta.last_page)}
            </span>
            <button
              type="button"
              disabled={page >= meta.last_page}
              onClick={() => setPage((p) => p + 1)}
              className="rounded border border-white/10 px-3 py-1 text-white transition enabled:hover:bg-white/10 disabled:opacity-30"
            >
              →
            </button>
          </div>
        </div>
      </div>

      {/* Detail drawer */}
      {(detail || detailLoading) && (
        <div className="fixed inset-0 z-40 flex justify-end bg-black/60 backdrop-blur-sm" role="presentation" onClick={() => setDetail(null)}>
          <aside
            className="relative h-full w-full max-w-md overflow-y-auto border-l border-white/[0.08] shadow-2xl"
            style={{ backgroundColor: '#0d0d0d' }}
            role="dialog"
            aria-label="Order details"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              className="absolute right-4 top-4 rounded-lg border border-white/10 px-3 py-1 text-xs text-white/70 hover:bg-white/10"
              onClick={() => setDetail(null)}
            >
              Close
            </button>
            {detailLoading ? (
              <div className="p-10 text-center text-white/50">Loading…</div>
            ) : detail ? (
              <div className="p-8 pt-14">
                <h2 className="text-lg font-bold text-white">Order details</h2>
                <p className="mt-1 font-mono text-sm" style={{ color: VS.coralFrom }}>
                  {detail.displayOrderId}
                </p>

                <div className="mt-8 flex gap-4 border-b border-white/[0.06] pb-8">
                  <div
                    className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full border border-white/10 text-xl font-bold text-white"
                    style={{ background: gradientBtn }}
                  >
                    {(detail.customer?.fullName || '?').slice(0, 1)}
                  </div>
                  <div className="min-w-0">
                    <p className="text-lg font-semibold text-white">{detail.customer?.fullName}</p>
                    <p className="text-sm" style={{ color: muted }}>
                      {detail.customer?.title || '—'}
                    </p>
                    <p className="mt-2 text-xs break-all" style={{ color: muted }}>
                      {detail.customer?.email}
                    </p>
                    <p className="text-xs" style={{ color: muted }}>
                      {detail.customer?.phone || '—'}
                    </p>
                  </div>
                </div>

                <div className="mt-8">
                  <p className="text-[11px] font-bold uppercase tracking-wider" style={{ color: muted }}>
                    Shipping timeline
                  </p>
                  <ul className="relative mt-4 space-y-0 border-l border-white/10 pl-6">
                    {timelineSorted.map((step, i) => {
                      const done = step.state === 'complete'
                      return (
                        <li key={step.key || i} className="relative pb-6 pl-2">
                          <span
                            className="absolute -left-[25px] top-1.5 h-2.5 w-2.5 rounded-full border-2"
                            style={{
                              borderColor: done ? '#4ADE80' : '#52525B',
                              backgroundColor: done ? '#22C55E' : 'transparent',
                            }}
                          />
                          <p className={`text-sm font-medium ${done ? 'text-green-400' : 'text-zinc-500'}`}>{step.label}</p>
                          <p className="text-xs" style={{ color: muted }}>
                            {step.at ? new Date(step.at).toLocaleDateString(undefined, { month: 'short', day: 'numeric' }) : '—'}
                          </p>
                        </li>
                      )
                    })}
                  </ul>
                </div>

                <div className="mt-8 rounded-xl border border-white/[0.06] p-4" style={{ backgroundColor: card }}>
                  <p className="text-[11px] font-bold uppercase tracking-wider" style={{ color: muted }}>
                    Financial summary
                  </p>
                  <div className="mt-3 space-y-2 text-sm">
                    <div className="flex justify-between" style={{ color: muted }}>
                      <span>Subtotal</span>
                      <span className="font-mono text-white">{formatMoney(detail.subtotal)}</span>
                    </div>
                    <div className="flex justify-between" style={{ color: muted }}>
                      <span>Tax</span>
                      <span className="font-mono text-white">{formatMoney(detail.tax)}</span>
                    </div>
                    <div className="flex justify-between border-t border-white/[0.06] pt-2 text-base font-bold text-white">
                      <span>Total</span>
                      <span className="font-mono">{formatMoney(detail.total)}</span>
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => downloadInvoice(detail.id)}
                  className="mt-8 w-full rounded-lg py-3.5 text-center text-xs font-black uppercase tracking-widest text-white transition hover:brightness-110"
                  style={{ backgroundColor: '#000', border: '1px solid rgba(255,255,255,0.12)' }}
                >
                  Download invoice (PDF)
                </button>
                <p className="mt-2 text-center text-[10px]" style={{ color: muted }}>
                  Opens printable HTML — use Print → Save as PDF
                </p>
              </div>
            ) : null}
          </aside>
        </div>
      )}

      {/* Add order modal */}
      {addOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4" onClick={() => setAddOpen(false)} role="presentation">
          <form
            className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-xl border border-white/[0.08] p-6 shadow-2xl"
            style={{ backgroundColor: card }}
            onClick={(e) => e.stopPropagation()}
            onSubmit={submitAdd}
          >
            <h3 className="text-lg font-bold text-white">New order</h3>
            <p className="mt-1 text-xs" style={{ color: muted }}>
              Creates a guest order in MongoDB (Processing).
            </p>
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              <label className="block sm:col-span-2">
                <span className="text-[10px] font-bold uppercase tracking-wider" style={{ color: muted }}>
                  Full name
                </span>
                <input
                  required
                  className="mt-1 w-full rounded border border-white/10 bg-black/40 px-3 py-2 text-sm text-white"
                  value={addForm.fullName}
                  onChange={(e) => setAddForm((f) => ({ ...f, fullName: e.target.value }))}
                />
              </label>
              <label className="block sm:col-span-2">
                <span className="text-[10px] font-bold uppercase tracking-wider" style={{ color: muted }}>
                  Email
                </span>
                <input
                  required
                  type="email"
                  className="mt-1 w-full rounded border border-white/10 bg-black/40 px-3 py-2 text-sm text-white"
                  value={addForm.email}
                  onChange={(e) => setAddForm((f) => ({ ...f, email: e.target.value }))}
                />
              </label>
              <label className="block sm:col-span-2">
                <span className="text-[10px] font-bold uppercase tracking-wider" style={{ color: muted }}>
                  Street
                </span>
                <input
                  required
                  className="mt-1 w-full rounded border border-white/10 bg-black/40 px-3 py-2 text-sm text-white"
                  value={addForm.street}
                  onChange={(e) => setAddForm((f) => ({ ...f, street: e.target.value }))}
                />
              </label>
              <label className="block">
                <span className="text-[10px] font-bold uppercase tracking-wider" style={{ color: muted }}>
                  City
                </span>
                <input
                  required
                  className="mt-1 w-full rounded border border-white/10 bg-black/40 px-3 py-2 text-sm text-white"
                  value={addForm.city}
                  onChange={(e) => setAddForm((f) => ({ ...f, city: e.target.value }))}
                />
              </label>
              <label className="block">
                <span className="text-[10px] font-bold uppercase tracking-wider" style={{ color: muted }}>
                  ZIP
                </span>
                <input
                  required
                  className="mt-1 w-full rounded border border-white/10 bg-black/40 px-3 py-2 text-sm text-white"
                  value={addForm.zip}
                  onChange={(e) => setAddForm((f) => ({ ...f, zip: e.target.value }))}
                />
              </label>
              <label className="block sm:col-span-2">
                <span className="text-[10px] font-bold uppercase tracking-wider" style={{ color: muted }}>
                  Equipment line
                </span>
                <input
                  required
                  className="mt-1 w-full rounded border border-white/10 bg-black/40 px-3 py-2 text-sm text-white"
                  value={addForm.lineName}
                  onChange={(e) => setAddForm((f) => ({ ...f, lineName: e.target.value }))}
                />
              </label>
              <label className="block">
                <span className="text-[10px] font-bold uppercase tracking-wider" style={{ color: muted }}>
                  Qty
                </span>
                <input
                  required
                  type="number"
                  min={1}
                  className="mt-1 w-full rounded border border-white/10 bg-black/40 px-3 py-2 text-sm text-white"
                  value={addForm.quantity}
                  onChange={(e) => setAddForm((f) => ({ ...f, quantity: e.target.value }))}
                />
              </label>
              <label className="block">
                <span className="text-[10px] font-bold uppercase tracking-wider" style={{ color: muted }}>
                  Unit price
                </span>
                <input
                  required
                  type="number"
                  min={0}
                  step="0.01"
                  className="mt-1 w-full rounded border border-white/10 bg-black/40 px-3 py-2 text-sm text-white"
                  value={addForm.unitPrice}
                  onChange={(e) => setAddForm((f) => ({ ...f, unitPrice: e.target.value }))}
                />
              </label>
            </div>
            <div className="mt-6 flex justify-end gap-2">
              <button type="button" className="rounded-lg px-4 py-2 text-sm text-white/70 hover:bg-white/10" onClick={() => setAddOpen(false)}>
                Cancel
              </button>
              <button
                type="submit"
                disabled={addBusy}
                className="rounded-lg px-5 py-2 text-sm font-bold text-white disabled:opacity-50"
                style={{ background: gradientBtn }}
              >
                {addBusy ? 'Saving…' : 'Create'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  )
}
