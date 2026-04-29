import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import ProductImage, { normalizeProductImageSrc } from '../components/ProductImage.jsx'
import { fetchProductCategories, fetchProducts } from '../api/products.js'
import { useCart } from '../context/CartContext.jsx'
import { useClientAccount } from '../context/ClientAccountContext.jsx'
import { useToast } from '../context/ToastContext.jsx'
import { PL } from '../theme/precisionLens.js'

const ACCENT = PL.red
const MUTED = PL.muted
const CARD = PL.card

function fallbackByCategory(categoryKey = '', category = '') {
  const hay = `${categoryKey} ${category}`.toLowerCase()
  if (hay.includes('storage') || hay.includes('ssd') || hay.includes('hdd') || hay.includes('nas')) return '/images/products/storage-devices/ssd1.jpg'
  if (hay.includes('sensor') || hay.includes('module') || hay.includes('electronic')) return '/images/products/sensor-modules/sensor1.jpg'
  if (hay.includes('lens') || hay.includes('cine')) return '/images/products/cinema-lenses/lens1.jpg'
  if (hay.includes('camera') || hay.includes('surveillance') || hay.includes('dvr') || hay.includes('nvr')) return '/images/products/surveillance-cameras/cam1.jpg'
  return '/images/default-product.jpg'
}

function dedupeProducts(rows) {
  const map = new Map()
  for (const row of rows || []) {
    const key = row?._id || row?.id || `${row?.sku || ''}:${row?.name || ''}`
    if (!key || map.has(key)) continue
    map.set(key, row)
  }
  return [...map.values()]
}

function diversifyVisibleImages(rows) {
  const seen = new Set()
  return (rows || []).map((row) => {
    const primary = row?.image_url || row?.image || fallbackByCategory(row?.category_key, row?.category)
    if (!primary || !seen.has(primary)) {
      if (primary) seen.add(primary)
      return row
    }
    const alternatives = Array.isArray(row?.images) ? row.images : []
    const replacement = alternatives.find((candidate) => candidate && !seen.has(candidate))
    const nextImage = replacement || fallbackByCategory(row?.category_key, row?.category)
    seen.add(nextImage)
    return { ...row, image_url: nextImage }
  })
}

export default function Catalog() {
  const { add } = useCart()
  const { recordProductView } = useClientAccount()
  const { showToast } = useToast()

  const [categories, setCategories] = useState([])
  const [products, setProducts] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [quickView, setQuickView] = useState(null)

  const [filters, setFilters] = useState({
    category_id: '',
    search: '',
    min_price: '',
    max_price: '',
    sort: 'latest',
    page: 1,
    limit: 12,
  })
  const [meta, setMeta] = useState({ page: 1, limit: 12, total: 0, last_page: 1 })

  useEffect(() => {
    fetchProductCategories()
      .then((rows) => setCategories(Array.isArray(rows) ? rows : []))
      .catch(() => setCategories([]))
  }, [])

  useEffect(() => {
    let cancelled = false
    setLoading(true)
    setError(null)
    ;(async () => {
      try {
        const payload = {
          ...filters,
          paginate: true,
          search: filters.search.trim() || undefined,
          category_id: filters.category_id || undefined,
          min_price: filters.min_price === '' ? undefined : Number(filters.min_price),
          max_price: filters.max_price === '' ? undefined : Number(filters.max_price),
        }
        const res = await fetchProducts(payload)
        if (cancelled) return
        setProducts(diversifyVisibleImages(dedupeProducts(res.data)))
        setMeta(res.meta || { page: 1, limit: 12, total: 0, last_page: 1 })
      } catch (e) {
        if (!cancelled) setError(e.message || 'Failed to load products')
      } finally {
        if (!cancelled) setLoading(false)
      }
    })()
    return () => {
      cancelled = true
    }
  }, [filters])

  const quickSpecs = useMemo(() => {
    const s = quickView?.specs || {}
    return [
      ['Resolution', s.resolution || 'N/A'],
      ['Night Vision', s.nightVision == null ? 'N/A' : s.nightVision ? 'Yes' : 'No'],
      ['Sensor Type', s.sensorType || 'N/A'],
      ['Stock', quickView?.stock_quantity ?? quickView?.stock ?? 0],
    ]
  }, [quickView])

  const onFilterChange = (patch) => setFilters((f) => ({ ...f, ...patch, page: 1 }))

  const onAdd = (product) => {
    add(product)
    showToast(`${product.name} added to cart`)
  }

  return (
    <div className="min-h-screen bg-black text-white">
      <div className="mx-auto max-w-[1400px] px-6 py-10 md:px-10">
        <header className="mb-8">
          <h1 className="text-4xl font-black uppercase">Products</h1>
          <p className="mt-2 text-sm" style={{ color: MUTED }}>
            Professional catalog with category filters, search, sorting, and server-side pagination.
          </p>
        </header>

        <div className="grid gap-6 lg:grid-cols-[260px_1fr]">
          <aside className="space-y-4 rounded-xl border border-white/10 bg-[#111] p-4">
            <div>
              <p className="mb-2 text-xs font-bold uppercase tracking-wide text-white/70">Search</p>
              <input
                value={filters.search}
                onChange={(e) => onFilterChange({ search: e.target.value })}
                placeholder="Search product..."
                className="w-full rounded border border-white/15 bg-black px-3 py-2 text-sm"
              />
            </div>

            <div>
              <p className="mb-2 text-xs font-bold uppercase tracking-wide text-white/70">Category</p>
              <select
                value={filters.category_id}
                onChange={(e) => onFilterChange({ category_id: e.target.value })}
                className="w-full rounded border border-white/15 bg-black px-3 py-2 text-sm"
              >
                <option value="">All categories</option>
                {categories.map((c) => (
                  <option key={c.filter_value || c.slug || c.id} value={c.filter_value || c.slug || c.id}>
                    {c.label || c.name || c.slug}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <p className="mb-2 text-xs font-bold uppercase tracking-wide text-white/70">Min $</p>
                <input
                  type="number"
                  value={filters.min_price}
                  onChange={(e) => onFilterChange({ min_price: e.target.value })}
                  className="w-full rounded border border-white/15 bg-black px-3 py-2 text-sm"
                />
              </div>
              <div>
                <p className="mb-2 text-xs font-bold uppercase tracking-wide text-white/70">Max $</p>
                <input
                  type="number"
                  value={filters.max_price}
                  onChange={(e) => onFilterChange({ max_price: e.target.value })}
                  className="w-full rounded border border-white/15 bg-black px-3 py-2 text-sm"
                />
              </div>
            </div>

            <div>
              <p className="mb-2 text-xs font-bold uppercase tracking-wide text-white/70">Sort</p>
              <select
                value={filters.sort}
                onChange={(e) => onFilterChange({ sort: e.target.value })}
                className="w-full rounded border border-white/15 bg-black px-3 py-2 text-sm"
              >
                <option value="latest">Latest</option>
                <option value="price_asc">Price: Low to high</option>
                <option value="price_desc">Price: High to low</option>
              </select>
            </div>
          </aside>

          <main>
            <div className="mb-4 flex items-center justify-between">
              <p className="text-sm" style={{ color: MUTED }}>
                {meta.total} products found
              </p>
              <p className="text-xs text-white/50">
                Page {meta.page} / {meta.last_page}
              </p>
            </div>

            {loading ? (
              <div className="py-16 text-center text-white/60">Loading products...</div>
            ) : error ? (
              <div className="py-16 text-center text-red-300">{error}</div>
            ) : (
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
                {products.map((p) => (
                  <article key={p._id || p.id} className="rounded-2xl border border-white/10 p-4 shadow-sm" style={{ backgroundColor: CARD }}>
                    <Link to={`/catalog/${p._id || p.id}`} onClick={() => recordProductView(p)}>
                      <ProductImage
                        src={normalizeProductImageSrc(p.image_url || p.image || fallbackByCategory(p.category_key, p.category))}
                        alt={p.name}
                        className="mb-3"
                      />
                    </Link>
                    <div className="mt-1 flex items-start justify-between gap-2">
                      <h3 className="line-clamp-2 text-sm font-semibold">{p.name}</h3>
                      <span className="rounded bg-red-900/40 px-2 py-1 text-[10px] uppercase text-red-300">
                        {p.category || p.category_key || 'Uncategorized'}
                      </span>
                    </div>
                    <p className="mt-2 text-lg font-bold text-white">${Number(p.price || 0).toLocaleString()}</p>
                    <div className="mt-3 flex gap-2">
                      <button type="button" onClick={() => onAdd(p)} className="flex-1 rounded px-3 py-2 text-xs font-bold text-black" style={{ backgroundColor: ACCENT }}>
                        Add to cart
                      </button>
                      <button
                        type="button"
                        onClick={() => setQuickView(p)}
                        className="rounded border border-white/20 px-3 py-2 text-xs font-bold"
                      >
                        Quick view
                      </button>
                    </div>
                  </article>
                ))}
              </div>
            )}

            <div className="mt-6 flex items-center justify-center gap-3">
              <button
                type="button"
                onClick={() => setFilters((f) => ({ ...f, page: Math.max(1, f.page - 1) }))}
                disabled={filters.page <= 1}
                className="rounded border border-white/20 px-3 py-1.5 text-sm disabled:opacity-40"
              >
                Previous
              </button>
              <button
                type="button"
                onClick={() => setFilters((f) => ({ ...f, page: Math.min(meta.last_page, f.page + 1) }))}
                disabled={filters.page >= meta.last_page}
                className="rounded border border-white/20 px-3 py-1.5 text-sm disabled:opacity-40"
              >
                Next
              </button>
            </div>
          </main>
        </div>
      </div>

      {quickView ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4" onClick={() => setQuickView(null)}>
          <div className="w-full max-w-xl rounded-xl border border-white/10 bg-[#111] p-5" onClick={(e) => e.stopPropagation()}>
            <div className="grid gap-4 sm:grid-cols-[180px_1fr]">
              <ProductImage src={normalizeProductImageSrc(quickView.image_url || quickView.image)} alt={quickView.name} />
              <div>
                <h3 className="text-lg font-bold">{quickView.name}</h3>
                <p className="mt-1 text-sm text-white/70">{quickView.description}</p>
                <p className="mt-2 text-lg font-bold text-white">${Number(quickView.price || 0).toLocaleString()}</p>
                <ul className="mt-3 space-y-1 text-xs text-white/70">
                  {quickSpecs.map(([k, v]) => (
                    <li key={k}>
                      <span className="font-semibold text-white">{k}:</span> {String(v)}
                    </li>
                  ))}
                </ul>
              </div>
            </div>
            <div className="mt-4 flex justify-end">
              <button type="button" className="rounded border border-white/20 px-3 py-1.5 text-sm" onClick={() => setQuickView(null)}>
                Close
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  )
}
