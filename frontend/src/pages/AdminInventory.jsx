import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { fetchProducts } from '../api/products.js'
import { apiDeleteProduct } from '../api/adminApi.js'
import { useToast } from '../context/ToastContext.jsx'

import { ADMIN } from '../theme/precisionLens.js'

const accent = ADMIN.red
const red = '#FF4D4D'
const bg = '#000000'
const card = '#1E1E1E'
const muted = '#8B949E'

function IconSearch() {
  return (
    <svg className="h-4 w-4 text-white/40" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.5">
      <path strokeLinecap="round" strokeLinejoin="round" d="m21 21-4.2-4.2M19 11a8 8 0 1 1-16 0 8 8 0 0 1 16 0Z" />
    </svg>
  )
}

function IconWarning() {
  return (
    <svg className="h-8 w-8 shrink-0 text-red-300" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.5">
      <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v4m0 4h.01M10.29 3.86 1.82 18a2 2 0 0 0 1.99 2.14h14.38a2 2 0 0 0 1.99-2.14L13.71 3.86a2 2 0 0 0-3.42 0Z" />
    </svg>
  )
}

function IconTrend() {
  return (
    <svg className="h-4 w-4" style={{ color: accent }} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
      <path strokeLinecap="round" strokeLinejoin="round" d="M4 14l4-4 4 4 8-8" />
    </svg>
  )
}

function IconPencil() {
  return (
    <svg className="h-4 w-4 text-white/50" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.5">
      <path strokeLinecap="round" strokeLinejoin="round" d="m16.862 4.487 1.687-1.688a1.875 1.875 0 1 1 2.652 2.652L10.582 16.07a4.5 4.5 0 0 1-1.897 1.13L6 18l.8-2.685a4.5 4.5 0 0 1 1.13-1.897l8.932-8.931Zm0 0L19.5 7.125" />
    </svg>
  )
}

function IconMore() {
  return (
    <svg className="h-5 w-5 text-white/45" fill="currentColor" viewBox="0 0 24 24">
      <path d="M12 8a2 2 0 1 1 0-4 2 2 0 0 1 0 4Zm0 6a2 2 0 1 1 0-4 2 2 0 0 1 0 4Zm0 6a2 2 0 1 1 0-4 2 2 0 0 1 0 4Z" />
    </svg>
  )
}

function categoryLabel(p) {
  const c = p.catalog_category || ''
  if (c === 'surveillance_cameras') return 'SURVEILLANCE'
  if (c === 'cine_lenses') return 'LENSES'
  if (c === 'sensor_modules') return 'SENSORS'
  if (c === 'accessories') return 'ACCESSORIES'
  if (String(p.section || '').startsWith('monitoring')) return 'SURVEILLANCE'
  if (p.section === 'essential') return 'LENSES'
  return (p.category || 'PRODUCT').toUpperCase().slice(0, 14)
}

function isSurveillance(p) {
  return p.catalog_category === 'surveillance_cameras' || String(p.section || '').startsWith('monitoring')
}

function isCritical(p) {
  const s = p.stock_quantity ?? 0
  if (isSurveillance(p)) return s < 20
  return s < 15
}

function stockCap(p) {
  return isCritical(p) ? 20 : 100
}

function formatValuationM(total) {
  if (total >= 1_000_000) {
    return `$${(total / 1_000_000).toFixed(2)}M`
  }
  if (total >= 1000) {
    return `$${(total / 1000).toFixed(2)}K`
  }
  return `$${Math.round(total).toLocaleString()}`
}

const PAGE_SIZE = 4

export default function AdminInventory() {
  const { showToast } = useToast()
  const [products, setProducts] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const [alertDismissed, setAlertDismissed] = useState(false)

  useEffect(() => {
    let c = false
    ;(async () => {
      setLoading(true)
      setError(null)
      try {
        const res = await fetchProducts({ paginate: false, limit: 120 })
        if (!c) {
          setProducts(Array.isArray(res?.data) ? res.data : [])
        }
      } catch (e) {
        if (!c) {
          setError(e.message)
        }
      } finally {
        if (!c) {
          setLoading(false)
        }
      }
    })()
    return () => {
      c = true
    }
  }, [])

  const criticalSurveillance = useMemo(
    () => products.filter((p) => isSurveillance(p) && (p.stock_quantity ?? 0) < 20),
    [products],
  )

  const valuation = useMemo(
    () => products.reduce((sum, p) => sum + (Number(p.price) || 0) * (p.stock_quantity ?? 0), 0),
    [products],
  )

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    if (!q) {
      return products
    }
    return products.filter(
      (p) =>
        (p.name || '').toLowerCase().includes(q) ||
        (p.sku || '').toLowerCase().includes(q) ||
        categoryLabel(p).toLowerCase().includes(q),
    )
  }, [products, search])

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE))
  const safePage = Math.min(page, totalPages)
  const slice = useMemo(() => {
    const start = (safePage - 1) * PAGE_SIZE
    return filtered.slice(start, start + PAGE_SIZE)
  }, [filtered, safePage])

  useEffect(() => {
    setPage((p) => Math.min(p, totalPages))
  }, [totalPages])

  useEffect(() => {
    setPage(1)
  }, [search])

  return (
    <div className="min-h-full px-6 py-10 lg:px-10" style={{ backgroundColor: bg }}>
      <div className="mb-10 flex flex-col gap-6 lg:flex-row lg:items-start lg:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white md:text-3xl">Inventory Management</h1>
          <p className="mt-2 text-sm" style={{ color: muted }}>
            Real-time stock levels for optical sensors and surveillance hardware.
          </p>
        </div>
        <div
          className="flex w-full max-w-md items-center gap-3 rounded-xl border border-white/[0.06] px-4 py-3 lg:w-80"
          style={{ backgroundColor: card }}
        >
          <IconSearch />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search inventory..."
            className="min-w-0 flex-1 bg-transparent text-sm text-white placeholder:text-white/35 focus:outline-none"
          />
        </div>
      </div>

      {error ? <p className="mb-6 text-sm text-red-400">{error}</p> : null}

      {loading ? (
        <div className="mb-10 flex flex-col items-center justify-center gap-4 py-16" role="status" aria-live="polite">
          <div className="h-10 w-10 animate-spin rounded-full border-2 border-white/15 border-t-red-500" />
          <p className="text-sm" style={{ color: muted }}>
            Loading inventory from the API…
          </p>
        </div>
      ) : (
        <>
      <div className="mb-8 grid gap-5 lg:grid-cols-2">
        {!alertDismissed && criticalSurveillance.length > 0 ? (
          <div
            className="rounded-xl border p-6 md:p-8"
            style={{
              backgroundColor: 'rgba(255, 77, 77, 0.08)',
              borderColor: 'rgba(255, 77, 77, 0.35)',
            }}
          >
            <div className="flex gap-4">
              <IconWarning />
              <div>
                <h2 className="text-lg font-bold text-white">Critical Stock Alert</h2>
                <p className="mt-2 text-sm leading-relaxed text-white/70">
                  {criticalSurveillance.length} item{criticalSurveillance.length === 1 ? '' : 's'} in surveillance SKUs
                  are below the minimum threshold. Automated replenishment is recommended.
                </p>
                <div className="mt-6 flex flex-wrap gap-3">
                  <button
                    type="button"
                    className="rounded-lg px-5 py-2.5 text-xs font-bold uppercase tracking-wide text-white transition hover:brightness-110"
                    style={{ backgroundColor: '#E85D6F' }}
                  >
                    Bulk reorder
                  </button>
                  <button
                    type="button"
                    onClick={() => setAlertDismissed(true)}
                    className="rounded-lg border border-white/30 px-5 py-2.5 text-xs font-bold uppercase tracking-wide text-white/90 transition hover:bg-white/5"
                  >
                    Dismiss alert
                  </button>
                </div>
              </div>
            </div>
          </div>
        ) : (
          <div className="rounded-xl border border-white/[0.06] p-6 text-sm" style={{ backgroundColor: card, color: muted }}>
            {criticalSurveillance.length === 0
              ? 'No critical surveillance alerts. All channels within threshold.'
              : 'Alert dismissed. You can refresh the page to show it again.'}
          </div>
        )}

        <div className="rounded-xl border border-white/[0.06] p-6 md:p-8" style={{ backgroundColor: card }}>
          <p className="text-[10px] font-bold uppercase tracking-[0.2em]" style={{ color: muted }}>
            Total valuation
          </p>
          <p className="mt-3 text-4xl font-bold tracking-tight text-white md:text-5xl">{formatValuationM(valuation)}</p>
          <div className="mt-4 flex items-center gap-2 text-sm">
            <IconTrend />
            <span style={{ color: accent }}>12% vs last month</span>
          </div>
        </div>
      </div>

      <div className="overflow-hidden rounded-xl border border-white/[0.06]" style={{ backgroundColor: card }}>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[900px] text-left text-sm">
            <thead>
              <tr className="border-b border-white/[0.06] text-[10px] font-bold uppercase tracking-wider text-white/40">
                <th className="px-5 py-4">Product details</th>
                <th className="px-5 py-4">SKU</th>
                <th className="px-5 py-4">Category</th>
                <th className="px-5 py-4">Stock level</th>
                <th className="px-5 py-4">Status</th>
                <th className="px-5 py-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {slice.map((p) => {
                const crit = isCritical(p)
                const cap = stockCap(p)
                const stock = p.stock_quantity ?? 0
                const pct = Math.min(100, (stock / cap) * 100)
                return (
                  <tr key={p.id} className="border-b border-white/[0.04] last:border-0">
                    <td className="px-5 py-5">
                      <div className="flex gap-4">
                        <div
                          className="h-14 w-14 shrink-0 rounded-lg bg-cover bg-center"
                          style={{
                            backgroundImage: p.image_url ? `url(${p.image_url})` : undefined,
                            backgroundColor: '#1a1a1a',
                          }}
                        />
                        <div className="min-w-0">
                          <p className="font-semibold text-white">{p.name}</p>
                          <p className={`mt-1 text-xs ${crit ? 'text-red-400' : 'text-white/40'}`}>
                            {crit ? 'Low stock warning' : 'Inventory stable'}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="px-5 py-5 font-mono text-xs text-white/70">{p.sku}</td>
                    <td className="px-5 py-5">
                      <span className="inline-block rounded-full border border-white/10 bg-white/[0.04] px-2.5 py-1 text-[10px] font-bold tracking-wide text-white/80">
                        {categoryLabel(p)}
                      </span>
                    </td>
                    <td className="px-5 py-5">
                      <div className="max-w-[140px]">
                        <div className="h-2 overflow-hidden rounded-full bg-white/[0.08]">
                          <div
                            className="h-full rounded-full transition-all"
                            style={{
                              width: `${pct}%`,
                              backgroundColor: crit ? red : accent,
                            }}
                          />
                        </div>
                        <p className="mt-2 text-xs tabular-nums text-white/55">
                          {stock} / {cap} units
                        </p>
                      </div>
                    </td>
                    <td className="px-5 py-5">
                      <span className="inline-flex items-center gap-2 text-xs font-medium">
                        <span className="h-2 w-2 rounded-full" style={{ backgroundColor: crit ? red : accent }} />
                        <span className={crit ? 'text-red-400' : 'text-white/80'}>{crit ? 'Critical' : 'In stock'}</span>
                      </span>
                    </td>
                    <td className="px-5 py-5 text-right">
                      <div className="flex items-center justify-end gap-2">
                        {crit ? (
                          <>
                            <button
                              type="button"
                              className="rounded-lg px-4 py-2 text-[10px] font-bold uppercase tracking-wide text-black"
                              style={{ backgroundColor: accent }}
                            >
                              Reorder
                            </button>
                            <Link
                              to={`/admin/products/${p.id}/edit`}
                              className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-white/10 transition hover:bg-white/5"
                              aria-label="Edit"
                            >
                              <IconPencil />
                            </Link>
                          </>
                        ) : (
                          <>
                            <Link
                              to={`/admin/products/${p.id}/edit`}
                              className="rounded-lg border border-white/15 px-4 py-2 text-[10px] font-bold uppercase tracking-wide text-white/90 transition hover:bg-white/5"
                            >
                              Edit
                            </Link>
                            <button
                              type="button"
                              onClick={async () => {
                                try {
                                  await apiDeleteProduct(p.id)
                                  setProducts((prev) => prev.filter((row) => row.id !== p.id))
                                  showToast('Product deleted.', 'success')
                                } catch (e) {
                                  showToast(e?.message || 'Delete failed.', 'error')
                                }
                              }}
                              className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-white/10 transition hover:bg-white/5"
                              aria-label="Delete"
                            >
                              <IconMore />
                            </button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4 border-t border-white/[0.06] px-5 py-4">
          <p className="text-xs text-white/45">
            {filtered.length === 0
              ? 'Showing 0 of 0 products'
              : `Showing ${(safePage - 1) * PAGE_SIZE + 1}-${Math.min(safePage * PAGE_SIZE, filtered.length)} of ${filtered.length} products`}
          </p>
          <div className="flex gap-2">
            <button
              type="button"
              disabled={safePage <= 1}
              onClick={() => setPage((x) => Math.max(1, x - 1))}
              className="flex h-9 w-9 items-center justify-center rounded border border-white/15 text-white/60 disabled:opacity-30"
              aria-label="Previous page"
            >
              ‹
            </button>
            <button
              type="button"
              disabled={safePage >= totalPages}
              onClick={() => setPage((x) => Math.min(totalPages, x + 1))}
              className="flex h-9 w-9 items-center justify-center rounded border border-white/15 text-white/60 disabled:opacity-30"
              aria-label="Next page"
            >
              ›
            </button>
          </div>
        </div>
      </div>
        </>
      )}

    </div>
  )
}
