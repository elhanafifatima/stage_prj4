import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { apiWarehouseLayout } from '../api/adminApi.js'
import { useToast } from '../context/ToastContext.jsx'
import { ADMIN } from '../theme/precisionLens.js'

const bg = '#000000'
const card = '#1E1E1E'
const accent = ADMIN.red
const muted = '#A1A1AA'

export default function AdminWarehouseMap() {
  const { showToast } = useToast()
  const [items, setItems] = useState([])
  const [error, setError] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let c = false
    ;(async () => {
      try {
        const data = await apiWarehouseLayout()
        if (!c) {
          setItems(Array.isArray(data) ? data : [])
        }
      } catch (e) {
        if (!c) {
          setError(e?.message || 'Could not load layout')
          showToast(e?.message || 'Could not load warehouse map', 'error')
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
  }, [showToast])

  const grouped = useMemo(() => {
    const m = new Map()
    for (const it of items) {
      const wh = it.warehouse || '—'
      if (!m.has(wh)) {
        m.set(wh, [])
      }
      m.get(wh).push(it)
    }
    return [...m.entries()].sort(([a], [b]) => String(a).localeCompare(String(b)))
  }, [items])

  return (
    <div className="min-h-full px-6 py-10 lg:px-10" style={{ backgroundColor: bg }}>
      <div className="mx-auto max-w-6xl">
        <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-white md:text-3xl">Warehouse layout</h1>
            <p className="mt-2 text-sm" style={{ color: muted }}>
              Physical locations: warehouse → row → section. Data comes from MongoDB products.
            </p>
          </div>
          <Link to="/admin/inventory" className="text-sm font-medium hover:underline" style={{ color: accent }}>
            ← Inventory
          </Link>
        </div>

        {loading ? <p style={{ color: muted }}>Loading map…</p> : null}
        {error && !loading ? <p className="text-sm text-red-400">{error}</p> : null}

        <div className="space-y-10">
          {grouped.map(([warehouse, rows]) => (
            <section key={warehouse} className="rounded-xl border border-white/[0.06] p-6" style={{ backgroundColor: card }}>
              <h2 className="text-lg font-bold text-white">{warehouse}</h2>
              <p className="mt-1 text-xs uppercase tracking-wider" style={{ color: muted }}>
                {rows.length} SKU{rows.length === 1 ? '' : 's'}
              </p>
              <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                {rows.map((p) => (
                  <div
                    key={p.id}
                    className="rounded-lg border border-white/[0.08] bg-black/30 p-4 transition hover:border-white/15"
                  >
                    <p className="font-mono text-[10px] uppercase tracking-wider" style={{ color: accent }}>
                      {p.warehouse_row} · {p.warehouse_section}
                    </p>
                    <p className="mt-2 line-clamp-2 text-sm font-semibold text-white">{p.name}</p>
                    <p className="mt-1 font-mono text-xs text-white/50">{p.sku}</p>
                    <p className="mt-3 text-xs" style={{ color: muted }}>
                      Stock: <span className="tabular-nums text-white/90">{p.stock_quantity}</span>
                    </p>
                    <Link
                      to={`/admin/products/${p.id}/edit`}
                      className="mt-3 inline-block text-xs font-bold uppercase tracking-wide hover:underline"
                      style={{ color: accent }}
                    >
                      Edit location
                    </Link>
                  </div>
                ))}
              </div>
            </section>
          ))}
        </div>

        {!loading && items.length === 0 ? (
          <p className="mt-8 text-sm" style={{ color: muted }}>
            No products with warehouse data. Add products or run{' '}
            <code className="rounded bg-black/40 px-1">php artisan db:seed</code>.
          </p>
        ) : null}
      </div>
    </div>
  )
}
