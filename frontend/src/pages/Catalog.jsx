import { useEffect, useMemo, useState, useCallback } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import ProductImage, { normalizeProductImageSrc } from '../components/ProductImage.jsx'
import { PRODUCT_IMAGE_DEBUG, resolveProductImageSrcForRow, rowHasValidProductImage } from '../lib/productImagePath.js'
import { fetchProductCategories, fetchProducts } from '../api/products.js'
import { useCart } from '../context/CartContext.jsx'
import { useClientAccount } from '../context/ClientAccountContext.jsx'
import { useToast } from '../context/ToastContext.jsx'
import { PL } from '../theme/precisionLens.js'

const ACCENT = PL.red
const MUTED = PL.muted
const CARD = PL.card

function dedupeProducts(rows) {
  const map = new Map()
  for (const row of rows || []) {
    const key = row?._id || row?.id || `${row?.sku || ''}:${row?.name || ''}`
    if (!key || map.has(key)) continue
    map.set(key, row)
  }
  return [...map.values()]
}

function onlyValidImageProducts(rows) {
  return (rows || []).filter((row) => rowHasValidProductImage(row))
}

export default function Catalog() {
  const { add } = useCart()
  const { recordProductView } = useClientAccount()
  const { showToast } = useToast()
  const [searchParams, setSearchParams] = useSearchParams()
  const catFromUrl = searchParams.get('cat') || ''
  const qFromUrl = searchParams.get('q') || ''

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

  const syncCatalogQueryString = useCallback(
    (nextCat, nextSearch) => {
      const p = new URLSearchParams()
      if (nextCat) {
        p.set('cat', nextCat)
      }
      if (nextSearch.trim()) {
        p.set('q', nextSearch.trim())
      }
      setSearchParams(p, { replace: true })
    },
    [setSearchParams],
  )

  useEffect(() => {
    setFilters((f) => ({
      ...f,
      category_id: catFromUrl,
      search: qFromUrl,
      page: 1,
    }))
  }, [catFromUrl, qFromUrl])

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
        setProducts(onlyValidImageProducts(dedupeProducts(res.data)))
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

  const inputCls =
    'w-full rounded-md border px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#C8102E]/25'
  const inputStyle = { borderColor: PL.border, backgroundColor: PL.white, color: PL.navy }

  return (
    <div className="min-h-screen" style={{ backgroundColor: '#ffffff', color: PL.navy }}>
      <div className="mx-auto max-w-[1400px] px-6 py-10 md:px-10">
        <header className="mb-8">
          <p className="text-[10px] font-bold uppercase tracking-[0.28em]" style={{ color: ACCENT }}>
            Precision security standards applied
          </p>
          <h1 className="mt-2 text-4xl font-bold tracking-tight md:text-5xl" style={{ color: PL.navy }}>
            Digital flagship.
          </h1>
          <p className="mt-2 max-w-xl text-sm leading-relaxed" style={{ color: MUTED }}>
            Surveillance optics, cinema glass, and sensor modules — filtered, sorted, and paginated from your catalog.
          </p>
        </header>

        <div className="grid gap-6 lg:grid-cols-[260px_1fr]">
          <aside className="space-y-4 rounded-lg border bg-white p-4" style={{ borderColor: PL.border }}>
            <div>
              <p className="mb-2 text-xs font-bold uppercase tracking-wide" style={{ color: MUTED }}>
                Search
              </p>
              <input
                value={filters.search}
                onChange={(e) => onFilterChange({ search: e.target.value })}
                onBlur={() => syncCatalogQueryString(filters.category_id, filters.search)}
                placeholder="Search product..."
                className={inputCls}
                style={inputStyle}
              />
            </div>

            <div>
              <p className="mb-2 text-xs font-bold uppercase tracking-wide" style={{ color: MUTED }}>
                Category
              </p>
              <select
                value={filters.category_id}
                onChange={(e) => {
                  const v = e.target.value
                  syncCatalogQueryString(v, filters.search)
                  onFilterChange({ category_id: v })
                }}
                className={inputCls}
                style={inputStyle}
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
                <p className="mb-2 text-xs font-bold uppercase tracking-wide" style={{ color: MUTED }}>
                  Min $
                </p>
                <input
                  type="number"
                  value={filters.min_price}
                  onChange={(e) => onFilterChange({ min_price: e.target.value })}
                  className={inputCls}
                  style={inputStyle}
                />
              </div>
              <div>
                <p className="mb-2 text-xs font-bold uppercase tracking-wide" style={{ color: MUTED }}>
                  Max $
                </p>
                <input
                  type="number"
                  value={filters.max_price}
                  onChange={(e) => onFilterChange({ max_price: e.target.value })}
                  className={inputCls}
                  style={inputStyle}
                />
              </div>
            </div>

            <div>
              <p className="mb-2 text-xs font-bold uppercase tracking-wide" style={{ color: MUTED }}>
                Sort
              </p>
              <select
                value={filters.sort}
                onChange={(e) => onFilterChange({ sort: e.target.value })}
                className={inputCls}
                style={inputStyle}
              >
                <option value="latest">Latest</option>
                <option value="price_asc">Price: Low to high</option>
                <option value="price_desc">Price: High to low</option>
              </select>
            </div>
          </aside>

          <main>
            <div className="mb-4 flex items-center justify-between">
              <p className="text-sm font-semibold" style={{ color: PL.navy }}>
                {meta.total} products
              </p>
              <p className="text-xs" style={{ color: MUTED }}>
                Page {meta.page} / {meta.last_page}
              </p>
            </div>

            {loading ? (
              <div className="py-16 text-center" style={{ color: MUTED }}>
                Loading products…
              </div>
            ) : error ? (
              <div className="py-16 text-center text-red-700">{error}</div>
            ) : (
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
                {products.map((p) => (
                  <article
                    key={p._id || p.id}
                    className="rounded-lg border bg-white p-4 shadow-sm transition hover:shadow-md"
                    style={{ borderColor: PL.border }}
                  >
                    <Link to={`/catalog/${p._id || p.id}`} onClick={() => recordProductView(p)}>
                      <ProductImage
                        src={resolveProductImageSrcForRow(p) || p.image_url || p.image}
                        alt={p.name}
                        className="mb-3"
                        debugRow={PRODUCT_IMAGE_DEBUG ? p : null}
                        debugContext="Catalog:grid"
                      />
                    </Link>
                    <div className="mt-1 flex items-start justify-between gap-2">
                      <h3 className="line-clamp-2 text-sm font-semibold" style={{ color: PL.navy }}>
                        {p.name}
                      </h3>
                      <span
                        className="shrink-0 rounded px-2 py-1 text-[10px] font-bold uppercase"
                        style={{ backgroundColor: PL.redMuted, color: ACCENT }}
                      >
                        {p.category || p.category_key || 'Item'}
                      </span>
                    </div>
                    <p className="mt-2 text-lg font-bold tabular-nums" style={{ color: PL.navy }}>
                      ${Number(p.price || 0).toLocaleString()}
                    </p>
                    <div className="mt-3 flex gap-2">
                      <button
                        type="button"
                        onClick={() => onAdd(p)}
                        className="flex flex-1 items-center justify-center gap-2 rounded-md px-3 py-2 text-xs font-bold text-white"
                        style={{ backgroundColor: ACCENT }}
                      >
                        Add
                      </button>
                      <button
                        type="button"
                        onClick={() => setQuickView(p)}
                        className="rounded-md border px-3 py-2 text-xs font-bold"
                        style={{ borderColor: PL.border, color: PL.navy }}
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
                className="rounded-md border px-3 py-1.5 text-sm disabled:opacity-40"
                style={{ borderColor: PL.border, color: PL.navy }}
              >
                Previous
              </button>
              <button
                type="button"
                onClick={() => setFilters((f) => ({ ...f, page: Math.min(meta.last_page, f.page + 1) }))}
                disabled={filters.page >= meta.last_page}
                className="rounded-md border px-3 py-1.5 text-sm disabled:opacity-40"
                style={{ borderColor: PL.border, color: PL.navy }}
              >
                Next
              </button>
            </div>
          </main>
        </div>
      </div>

      {quickView ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4" onClick={() => setQuickView(null)}>
          <div
            className="w-full max-w-xl rounded-xl border bg-white p-5 shadow-xl"
            style={{ borderColor: PL.border }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="grid gap-4 sm:grid-cols-[180px_1fr]">
              <ProductImage
                src={resolveProductImageSrcForRow(quickView) || quickView.image_url || quickView.image}
                alt={quickView.name}
                debugRow={PRODUCT_IMAGE_DEBUG ? quickView : null}
                debugContext="Catalog:quickView"
              />
              <div>
                <h3 className="text-lg font-bold" style={{ color: PL.navy }}>
                  {quickView.name}
                </h3>
                <p className="mt-1 text-sm" style={{ color: MUTED }}>
                  {quickView.description}
                </p>
                <p className="mt-2 text-lg font-bold" style={{ color: PL.navy }}>
                  ${Number(quickView.price || 0).toLocaleString()}
                </p>
                <ul className="mt-3 space-y-1 text-xs" style={{ color: MUTED }}>
                  {quickSpecs.map(([k, v]) => (
                    <li key={k}>
                      <span className="font-semibold" style={{ color: PL.navy }}>
                        {k}:
                      </span>{' '}
                      {String(v)}
                    </li>
                  ))}
                </ul>
              </div>
            </div>
            <div className="mt-4 flex justify-end">
              <button
                type="button"
                className="rounded-md border px-3 py-1.5 text-sm"
                style={{ borderColor: PL.border, color: PL.navy }}
                onClick={() => setQuickView(null)}
              >
                Close
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  )
}
