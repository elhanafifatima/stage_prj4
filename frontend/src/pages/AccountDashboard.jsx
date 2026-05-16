import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { useClientAccount } from '../context/ClientAccountContext.jsx'
import { useToast } from '../context/ToastContext.jsx'
import { fetchProducts } from '../api/products.js'

import { BRAND, PL } from '../theme/precisionLens.js'

const accent = PL.red
const muted = PL.muted

function formatMoney(n) {
  return new Intl.NumberFormat('de-DE', { style: 'currency', currency: 'EUR' }).format(n)
}

function formatDate(iso) {
  if (!iso) {
    return '—'
  }
  try {
    return new Intl.DateTimeFormat(undefined, { dateStyle: 'medium' }).format(new Date(iso))
  } catch {
    return iso
  }
}

function IconEye() {
  return (
    <svg className="h-5 w-5 shrink-0 text-blue-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.5">
      <path strokeLinecap="round" strokeLinejoin="round" d="M2.036 12.322a1.012 1.012 0 0 1 0-.639C3.423 7.51 7.36 4.5 12 4.5c4.638 0 8.573 3.007 9.963 7.178.07.207.07.431 0 .639C20.577 16.49 16.64 19.5 12 19.5c-4.638 0-8.573-3.007-9.963-7.178Z" />
      <path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z" />
    </svg>
  )
}

function IconSync() {
  return (
    <svg className="h-5 w-5 shrink-0" style={{ color: accent }} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.5">
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M16.023 9.348h4.992v-4.992m0 4.992-6.746-6.746a9.014 9.014 0 0 0-4.02-2.502 9.014 9.014 0 0 0-10.52 10.52 9.014 9.014 0 0 0 2.5 4.022M9.348 16.023v4.992m0 0h4.992m-4.992 0 6.746-6.746a9.014 9.014 0 0 0 4.02-2.502 9.014 9.014 0 0 0-2.501-4.023"
      />
    </svg>
  )
}

export default function AccountDashboard() {
  const { firstName, orders, recentViews, profile, reorderPrefs } = useClientAccount()
  const { showToast } = useToast()
  const [catalog, setCatalog] = useState([])

  useEffect(() => {
    let c = false
    ;(async () => {
      try {
        const res = await fetchProducts({ paginate: false, limit: 120 })
        if (!c) {
          setCatalog(Array.isArray(res?.data) ? res.data : [])
        }
      } catch {
        if (!c) {
          setCatalog([])
        }
      }
    })()
    return () => {
      c = true
    }
  }, [])

  const lastOrder = orders[0]
  const primaryLine = lastOrder?.lines?.[0]
  const recent = recentViews[0]

  const reorderProgress = useMemo(() => {
    if (!lastOrder?.placedAt || !reorderPrefs?.intervalDays) {
      return { pct: 0, label: 'Complete a purchase to see auto-reorder timing.' }
    }
    const start = new Date(lastOrder.placedAt).getTime()
    const end = start + reorderPrefs.intervalDays * 86400000
    const now = Date.now()
    const pct = Math.min(100, Math.max(0, ((now - start) / (end - start)) * 100))
    const next = new Date(end)
    return {
      pct,
      label: `Next cycle around ${formatDate(next.toISOString())}`,
    }
  }, [lastOrder, reorderPrefs])

  const recommendations = useMemo(() => {
    const boughtIds = new Set()
    orders.forEach((o) => {
      o.lines?.forEach((l) => boughtIds.add(l.id))
    })
    const recentIds = new Set(recentViews.map((r) => r.id))
    const pool = catalog.filter((p) => !boughtIds.has(p.id))
    const accessories = pool.filter((p) => p.catalog_category === 'accessories')
    const pick = (accessories.length ? accessories : pool).filter((p) => !recentIds.has(p.id))
    return pick.slice(0, 4)
  }, [catalog, orders, recentViews])

  const cardClass = 'rounded-xl border bg-white p-5 shadow-sm'
  const cardStyle = { borderColor: PL.border }

  return (
    <div className="min-h-full px-6 py-10 lg:px-10" style={{ backgroundColor: PL.white }}>
      <div
        className="-mx-6 mb-10 rounded-none px-6 py-10 lg:-mx-10 lg:rounded-xl lg:px-10"
        style={{
          background: `linear-gradient(135deg, ${PL.peachSidebar} 0%, ${PL.peach} 45%, ${PL.white} 100%)`,
        }}
      >
        <p className="text-[10px] font-bold uppercase tracking-[0.25em]" style={{ color: accent }}>
          Dashboard overview
        </p>
        <h1 className="mt-3 text-3xl font-bold tracking-tight md:text-4xl" style={{ color: PL.navy }}>
          Welcome back, <span style={{ color: accent }}>{firstName}.</span>
        </h1>
        <p className="mt-4 max-w-2xl text-sm leading-relaxed" style={{ color: muted }}>
          Here&apos;s a live snapshot of your {BRAND.storeName} gear: recent orders, what you&apos;ve browsed, and add-ons
          that match your setup. Firmware checks live in{' '}
          <Link to="/account/settings" className="font-semibold underline decoration-slate-300 underline-offset-4 hover:opacity-80" style={{ color: PL.navy }}>
            settings
          </Link>
          .
        </p>
      </div>

      <div className="mb-6 flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-lg font-semibold" style={{ color: PL.navy }}>
          Recent activity
        </h2>
        <Link to="/account/activity" className="text-xs font-bold uppercase tracking-wider hover:underline" style={{ color: accent }}>
          View timeline →
        </Link>
      </div>

      <div className="mt-2 grid gap-6 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-8">
          {lastOrder && primaryLine ? (
            <div className={`overflow-hidden ${cardClass}`} style={cardStyle}>
              <div className="grid md:grid-cols-2">
                <div
                  className="min-h-[200px] bg-cover bg-center md:min-h-[280px]"
                  style={{
                    backgroundImage: primaryLine.image_url ? `url(${primaryLine.image_url})` : undefined,
                    backgroundColor: '#0a0a0a',
                  }}
                />
                <div className="flex flex-col justify-center p-6 md:p-8">
                  <span
                    className="w-fit rounded-full px-2.5 py-1 text-[9px] font-bold uppercase tracking-wider text-white"
                    style={{ backgroundColor: accent }}
                  >
                    Last purchase
                  </span>
                  <h2 className="mt-4 text-xl font-bold md:text-2xl" style={{ color: PL.navy }}>
                    {primaryLine.name}
                  </h2>
                  <p className="mt-2 text-sm" style={{ color: muted }}>
                    Order <span className="font-mono text-slate-700">{lastOrder.orderNumber}</span> ·{' '}
                    {formatDate(lastOrder.placedAt)} · {lastOrder.status}
                  </p>
                  <p className="mt-3 text-sm" style={{ color: muted }}>
                    Register serial coverage to unlock extended calibration and priority RMA.
                  </p>
                  <div className="mt-6 flex flex-wrap gap-3">
                    <button
                      type="button"
                      onClick={() => showToast('Warranty registration submitted (demo).', 'success')}
                      className="rounded-lg px-5 py-2.5 text-xs font-bold uppercase tracking-wide text-white"
                      style={{ backgroundColor: accent }}
                    >
                      Register gear
                    </button>
                    <Link
                      to="/support"
                      className="rounded-lg border px-5 py-2.5 text-xs font-bold uppercase tracking-wide transition hover:bg-slate-50"
                      style={{ borderColor: PL.border, color: PL.navy }}
                    >
                      Support
                    </Link>
                  </div>
                </div>
              </div>
            </div>
          ) : (
            <div className={`${cardClass} p-8 text-center`} style={cardStyle}>
              <p className="text-sm" style={{ color: muted }}>
                No orders yet. Explore the{' '}
                <Link to="/catalog" className="font-semibold underline" style={{ color: accent }}>
                  catalog
                </Link>{' '}
                and your last checkout will appear here.
              </p>
            </div>
          )}

          <div>
            <h3 className="text-lg font-semibold" style={{ color: PL.navy }}>
              Precision add-ons
            </h3>
            <p className="mt-1 text-sm" style={{ color: muted }}>
              Recommended from our catalog based on what you haven&apos;t bought yet.
            </p>
            <div className="mt-6 grid gap-4 sm:grid-cols-2">
              {recommendations.length === 0 ? (
                <p className="text-sm" style={{ color: muted }}>
                  Load catalog products (API) to see tailored accessories.
                </p>
              ) : (
                recommendations.map((p) => (
                  <Link
                    key={p.id}
                    to={`/catalog?cat=${encodeURIComponent(p.catalog_category || 'accessories')}`}
                    className={`group flex gap-4 ${cardClass} p-4 transition hover:shadow-md`}
                    style={cardStyle}
                  >
                    <div
                      className="h-24 w-24 shrink-0 rounded-lg bg-cover bg-center"
                      style={{
                        backgroundImage: p.image_url ? `url(${p.image_url})` : undefined,
                        backgroundColor: '#0a0a0a',
                      }}
                    />
                    <div className="min-w-0 flex-1">
                      <p className="font-semibold group-hover:underline" style={{ color: PL.navy }}>
                        {p.name}
                      </p>
                      <p className="mt-1 text-xs uppercase tracking-wider text-slate-400">
                        {(p.catalog_category || p.category || '').replace(/_/g, ' ')}
                      </p>
                      <p className="mt-2 text-sm font-bold tabular-nums" style={{ color: accent }}>
                        {formatMoney(Number(p.price) || 0)}
                      </p>
                      <div className="mt-2 flex flex-wrap gap-1.5">
                        {(p.stock_quantity ?? 0) > 5 ? (
                          <span className="rounded px-2 py-0.5 text-[9px] font-bold uppercase tracking-wide text-emerald-800 bg-emerald-100">
                            In stock
                          </span>
                        ) : (
                          <span className="rounded px-2 py-0.5 text-[9px] font-bold uppercase tracking-wide text-amber-900 bg-amber-100">
                            Limited
                          </span>
                        )}
                        <span className="rounded px-2 py-0.5 text-[9px] font-bold uppercase tracking-wide bg-slate-100 text-slate-600">
                          Fast ship
                        </span>
                      </div>
                    </div>
                  </Link>
                ))
              )}
            </div>
          </div>
        </div>

        <div className="space-y-5 lg:col-span-4">
          <div className={cardClass} style={cardStyle}>
            <div className="flex items-start gap-3">
              <IconEye />
              <div className="min-w-0">
                <p className="text-xs font-bold uppercase tracking-wider text-slate-500">Recently viewed</p>
                {recent ? (
                  <>
                    <p className="mt-2 font-semibold" style={{ color: PL.navy }}>
                      {recent.name}
                    </p>
                    <p className="mt-1 text-sm tabular-nums" style={{ color: accent }}>
                      {formatMoney(recent.price)}
                    </p>
                    <p className="mt-2 text-[11px]" style={{ color: muted }}>
                      Seen {formatDate(recent.viewedAt)}
                    </p>
                  </>
                ) : (
                  <p className="mt-2 text-sm" style={{ color: muted }}>
                    Open product pages in the catalog to build this list.
                  </p>
                )}
              </div>
            </div>
          </div>

          <div className={cardClass} style={cardStyle}>
            <div className="flex items-start gap-3">
              <IconSync />
              <div className="min-w-0 flex-1">
                <p className="text-xs font-bold uppercase tracking-wider text-slate-500">Auto-reorder set</p>
                <p className="mt-2 text-sm" style={{ color: PL.navy }}>
                  {reorderPrefs.enabled ? 'Enabled' : 'Off'} · {reorderPrefs.intervalDays ?? 60}-day cycle
                </p>
                <p className="mt-2 text-xs" style={{ color: muted }}>
                  {reorderProgress.label}
                </p>
                <div className="mt-4 h-2 overflow-hidden rounded-full bg-slate-100">
                  <div className="h-full rounded-full transition-all" style={{ width: `${reorderProgress.pct}%`, backgroundColor: accent }} />
                </div>
                <Link to="/account/settings" className="mt-3 inline-block text-xs font-semibold hover:underline" style={{ color: accent }}>
                  Adjust in settings →
                </Link>
              </div>
            </div>
          </div>

          <div className={cardClass} style={cardStyle}>
            <p className="text-xs font-bold uppercase tracking-wider text-slate-500">Account</p>
            <p className="mt-2 text-sm" style={{ color: PL.navy }}>
              {profile?.displayName}
            </p>
            <p className="mt-1 text-xs" style={{ color: muted }}>
              {profile?.email}
            </p>
            <Link to="/account/profile" className="mt-4 inline-block text-xs font-semibold hover:underline" style={{ color: accent }}>
              Edit profile →
            </Link>
          </div>
        </div>
      </div>
    </div>
  )
}
