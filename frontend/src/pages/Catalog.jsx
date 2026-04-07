import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { fetchCatalogProducts } from '../api/catalog.js'
import ProductImage from '../components/ProductImage.jsx'
import { useCart } from '../context/CartContext.jsx'
import { useClientAccount } from '../context/ClientAccountContext.jsx'
import { useToast } from '../context/ToastContext.jsx'
import { PL } from '../theme/precisionLens.js'

const ACCENT = PL.red
const MUTED = PL.muted
const CARD = PL.card

const CATEGORIES = [
  { id: 'surveillance_cameras', label: 'Surveillance Cameras' },
  { id: 'cine_lenses', label: 'Cine Lenses' },
  { id: 'sensor_modules', label: 'Sensor Modules' },
  { id: 'accessories', label: 'Accessories' },
]

const BRANDS = [
  { id: 'vision_secur', label: 'VisionSecur' },
  { id: 'lumix_systems', label: 'Lumix Systems' },
  { id: 'vanguard_labs', label: 'Vanguard Labs' },
]

const PRICE_MIN = 100
const PRICE_MAX = 7000
const PER_PAGE = 6

function StarIcon() {
  return (
    <svg className="h-4 w-4 shrink-0" viewBox="0 0 24 24" fill={ACCENT} aria-hidden>
      <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" />
    </svg>
  )
}

function IconGrid() {
  return (
    <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.5">
      <path strokeLinecap="round" d="M4 5.5h6v6H4v-6Zm10 0h6v6h-6v-6ZM4 15.5h6v6H4v-6Zm10 0h6v6h-6v-6Z" />
    </svg>
  )
}

function IconList() {
  return (
    <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.5">
      <path strokeLinecap="round" d="M4 6h16M4 12h16M4 18h10" />
    </svg>
  )
}

function IconCartSmall() {
  return (
    <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M2 5h2l1.2 9h11.6L18 9H6.4M9 21a1 1 0 1 0 0-2 1 1 0 0 0 0 2Zm7 0a1 1 0 1 0 0-2 1 1 0 0 0 0 2Z"
      />
    </svg>
  )
}

function DualRangeSlider({ minVal, maxVal, onChange }) {
  const minChange = (e) => {
    const v = Number(e.target.value)
    onChange([Math.min(v, maxVal), maxVal])
  }
  const maxChange = (e) => {
    const v = Number(e.target.value)
    onChange([minVal, Math.max(v, minVal)])
  }

  const minPct = ((minVal - PRICE_MIN) / (PRICE_MAX - PRICE_MIN)) * 100
  const maxPct = ((maxVal - PRICE_MIN) / (PRICE_MAX - PRICE_MIN)) * 100

  return (
    <div className="relative pt-2 pb-1">
      <div
        className="pointer-events-none absolute left-0 right-0 top-1/2 h-1 -translate-y-1/2 rounded-full bg-white/10"
        style={{ marginTop: 6 }}
      />
      <div
        className="pointer-events-none absolute top-1/2 h-1 -translate-y-1/2 rounded-full"
        style={{
          marginTop: 6,
          left: `${minPct}%`,
          width: `${maxPct - minPct}%`,
          backgroundColor: ACCENT,
        }}
      />
      <input
        type="range"
        min={PRICE_MIN}
        max={PRICE_MAX}
        value={minVal}
        onChange={minChange}
        className="catalog-range absolute z-10 w-full cursor-pointer opacity-0"
        aria-label="Minimum price"
      />
      <input
        type="range"
        min={PRICE_MIN}
        max={PRICE_MAX}
        value={maxVal}
        onChange={maxChange}
        className="catalog-range catalog-range-max absolute z-20 w-full cursor-pointer opacity-0"
        aria-label="Maximum price"
      />
      <div
        className="pointer-events-none absolute z-30 w-full"
        style={{ marginTop: 2 }}
      >
        <div
          className="absolute top-1/2 h-4 w-4 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white bg-black"
          style={{ left: `${minPct}%` }}
        />
        <div
          className="absolute top-1/2 h-4 w-4 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white bg-black"
          style={{ left: `${maxPct}%` }}
        />
      </div>
    </div>
  )
}

function formatMoney(n) {
  if (n >= PRICE_MAX) {
    return `$${PRICE_MAX.toLocaleString()}+`
  }
  return `$${Math.round(n).toLocaleString()}`
}

function categoryTitle(id) {
  return CATEGORIES.find((c) => c.id === id)?.label ?? 'Products'
}

export default function Catalog() {
  const { add } = useCart()
  const { recordProductView } = useClientAccount()
  const { showToast } = useToast()
  const [searchParams, setSearchParams] = useSearchParams()
  const catParam = searchParams.get('cat')
  const qParam = searchParams.get('q') || ''
  const [products, setProducts] = useState([])
  const [loadError, setLoadError] = useState(null)
  const [selectedCategories, setSelectedCategories] = useState(() => new Set(['surveillance_cameras']))
  const selectedCategoriesRef = useRef(selectedCategories)
  const [brand, setBrand] = useState(null)
  const [priceRange, setPriceRange] = useState([PRICE_MIN, PRICE_MAX])
  const [view, setView] = useState('grid')
  const [page, setPage] = useState(1)

  useEffect(() => {
    selectedCategoriesRef.current = selectedCategories
  }, [selectedCategories])

  useEffect(() => {
    if (catParam && CATEGORIES.some((c) => c.id === catParam)) {
      const next = new Set([catParam])
      selectedCategoriesRef.current = next
      setSelectedCategories(next)
      setPage(1)
    }
  }, [catParam])

  useEffect(() => {
    let c = false
    ;(async () => {
      try {
        const data = await fetchCatalogProducts()
        if (!c) {
          setProducts(data)
        }
      } catch (e) {
        if (!c) {
          setLoadError(e.message)
        }
      }
    })()
    return () => {
      c = true
    }
  }, [])

  const toggleCategory = useCallback(
    (id) => {
      const prev = selectedCategoriesRef.current
      const next = new Set(prev)
      if (next.has(id)) {
        if (next.size === 1) {
          return
        }
        next.delete(id)
      } else {
        next.add(id)
      }
      selectedCategoriesRef.current = next
      setSelectedCategories(next)
      if (next.size === 1) {
        const [only] = [...next]
        setSearchParams(qParam ? { cat: only, q: qParam } : { cat: only }, { replace: true })
      } else {
        setSearchParams(qParam ? { q: qParam } : {}, { replace: true })
      }
      setPage(1)
    },
    [setSearchParams, qParam],
  )

  const filtered = useMemo(() => {
    const [lo, hi] = priceRange
    const q = qParam.trim().toLowerCase()
    return products.filter((p) => {
      if (!selectedCategories.has(p.catalog_category)) {
        return false
      }
      if (brand && p.brand !== brand) {
        return false
      }
      if (p.price < lo || p.price > hi) {
        return false
      }
      if (q) {
        const hay = `${p.name ?? ''} ${p.sku ?? ''} ${p.description ?? ''}`.toLowerCase()
        if (!hay.includes(q)) {
          return false
        }
      }
      return true
    })
  }, [products, selectedCategories, brand, priceRange, qParam])

  const primaryCategoryLabel = useMemo(() => {
    if (selectedCategories.size !== 1) {
      return 'All selected'
    }
    const [only] = [...selectedCategories]
    return categoryTitle(only)
  }, [selectedCategories])

  useEffect(() => {
    setPage(1)
  }, [brand, priceRange])

  const totalPages = Math.max(1, Math.ceil(filtered.length / PER_PAGE))

  useEffect(() => {
    setPage((p) => Math.min(p, totalPages))
  }, [totalPages])

  const pageSlice = useMemo(() => {
    const p = Math.min(page, totalPages)
    const start = (p - 1) * PER_PAGE
    return filtered.slice(start, start + PER_PAGE)
  }, [filtered, page, totalPages])

  const addProduct = useCallback(
    (e, p) => {
      e?.stopPropagation?.()
      add(p)
      showToast(`${p.name} added to cart`)
    },
    [add, showToast],
  )

  return (
    <div className="min-h-screen bg-black text-white">
      <div className="mx-auto max-w-[1400px] px-6 py-12 md:px-10 md:py-16">
        <header className="mb-14 max-w-2xl">
          <h1 className="text-4xl font-black uppercase tracking-tight text-white md:text-5xl">
            <span style={{ color: ACCENT }}>Precision</span> catalog
          </h1>
          <p className="mt-4 text-base leading-relaxed md:text-lg" style={{ color: MUTED }}>
            High-performance imaging systems — cinema glass, surveillance, and sensor modules for professionals who
            demand fidelity in every frame.
          </p>
        </header>

        {loadError ? (
          <p className="mb-8 text-sm text-red-300">{loadError}</p>
        ) : null}

        <div className="flex flex-col gap-12 lg:flex-row lg:gap-16">
          <aside className="w-full shrink-0 lg:w-64">
            <div className="space-y-10">
              <div>
                <h2 className="mb-4 text-xs font-semibold uppercase tracking-[0.2em]" style={{ color: MUTED }}>
                  Category
                </h2>
                <ul className="space-y-3">
                  {CATEGORIES.map((c) => {
                    const checked = selectedCategories.has(c.id)
                    return (
                      <li key={c.id}>
                        <button
                          type="button"
                          onClick={() => toggleCategory(c.id)}
                          className="flex w-full cursor-pointer items-center gap-3 text-left text-sm"
                          style={{ color: MUTED }}
                        >
                          <span
                            className="flex h-[18px] w-[18px] shrink-0 items-center justify-center rounded border transition"
                            style={{
                              borderColor: checked ? ACCENT : 'rgba(255,255,255,0.25)',
                              backgroundColor: checked ? ACCENT : 'transparent',
                            }}
                            aria-hidden
                          >
                            {checked ? (
                              <svg className="h-3 w-3 text-black" viewBox="0 0 12 10" fill="none">
                                <path d="M1 5l3.5 3.5L11 1" stroke="currentColor" strokeWidth="2" />
                              </svg>
                            ) : null}
                          </span>
                          <span className={checked ? 'text-white' : ''}>{c.label}</span>
                        </button>
                      </li>
                    )
                  })}
                </ul>
              </div>

              <div>
                <h2 className="mb-4 text-xs font-semibold uppercase tracking-[0.2em]" style={{ color: MUTED }}>
                  Price Range
                </h2>
                <DualRangeSlider minVal={priceRange[0]} maxVal={priceRange[1]} onChange={setPriceRange} />
                <div className="mt-4 flex justify-between font-mono text-xs" style={{ color: MUTED }}>
                  <span>{formatMoney(priceRange[0])}</span>
                  <span>{formatMoney(priceRange[1])}</span>
                </div>
              </div>

              <div>
                <h2 className="mb-4 text-xs font-semibold uppercase tracking-[0.2em]" style={{ color: MUTED }}>
                  Brand
                </h2>
                <ul className="space-y-1">
                  {BRANDS.map((b) => {
                    const active = brand === b.id
                    return (
                      <li key={b.id}>
                        <button
                          type="button"
                          onClick={() => setBrand((prev) => (prev === b.id ? null : b.id))}
                          className="w-full rounded-md px-3 py-2.5 text-left text-sm transition"
                          style={{
                            color: MUTED,
                            backgroundColor: active ? 'rgba(255,255,255,0.06)' : 'transparent',
                          }}
                        >
                          <span style={{ color: active ? '#fff' : MUTED }}>{b.label}</span>
                        </button>
                      </li>
                    )
                  })}
                </ul>
              </div>
            </div>
          </aside>

          <main className="min-w-0 flex-1">
            <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
              <h2 className="text-lg font-semibold text-white md:text-xl">
                {primaryCategoryLabel}{' '}
                <span style={{ color: MUTED }}>({filtered.length} items)</span>
              </h2>
              <div className="flex gap-2 rounded-md border border-white/10 p-1">
                <button
                  type="button"
                  onClick={() => setView('grid')}
                  className="rounded p-2 transition"
                  style={{
                    color: view === 'grid' ? ACCENT : MUTED,
                    backgroundColor: view === 'grid' ? 'rgba(79,209,237,0.12)' : 'transparent',
                  }}
                  aria-label="Grid view"
                >
                  <IconGrid />
                </button>
                <button
                  type="button"
                  onClick={() => setView('list')}
                  className="rounded p-2 transition"
                  style={{
                    color: view === 'list' ? ACCENT : MUTED,
                    backgroundColor: view === 'list' ? 'rgba(79,209,237,0.12)' : 'transparent',
                  }}
                  aria-label="List view"
                >
                  <IconList />
                </button>
              </div>
            </div>

            {pageSlice.length === 0 ? (
              <p className="py-16 text-center text-sm" style={{ color: MUTED }}>
                No products match these filters.
              </p>
            ) : null}

            {view === 'grid' ? (
              <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 xl:grid-cols-3">
                {pageSlice.map((p) => (
                  <article
                    key={p.id}
                    className="group flex flex-col overflow-hidden rounded-lg outline-none ring-red-600/25 transition hover:-translate-y-0.5 hover:shadow-lg hover:shadow-red-900/20 focus-within:ring-2"
                    style={{ backgroundColor: CARD }}
                  >
                    <Link
                      to={`/catalog/${p.id}`}
                      className="block text-left focus:outline-none"
                      onClick={() => recordProductView(p)}
                    >
                      <div className="relative aspect-square overflow-hidden">
                        <ProductImage
                          src={p.image_url || p.image}
                          alt={p.name}
                          aspectClass="aspect-square h-full w-full"
                          imgClassName="transition duration-500 ease-out group-hover:scale-[1.04]"
                        />
                        {p.badge ? (
                          <span
                            className="pointer-events-none absolute left-3 top-3 z-10 px-2 py-1 text-[10px] font-bold uppercase tracking-wider"
                            style={{ backgroundColor: 'rgba(220,38,38,0.2)', color: ACCENT }}
                          >
                            {p.badge}
                          </span>
                        ) : null}
                      </div>
                    </Link>
                    <div className="flex flex-1 flex-col p-5">
                      <div className="flex items-start justify-between gap-2">
                        <Link
                          to={`/catalog/${p.id}`}
                          className="text-base font-semibold leading-snug text-white transition hover:text-red-500"
                          onClick={() => recordProductView(p)}
                        >
                          {p.name}
                        </Link>
                        <span className="flex shrink-0 items-center gap-1 text-sm" style={{ color: MUTED }}>
                          <StarIcon />
                          {p.rating?.toFixed(1) ?? '—'}
                        </span>
                      </div>
                      <p className="mt-2 line-clamp-3 text-sm leading-relaxed" style={{ color: MUTED }}>
                        {p.description}
                      </p>
                      <div className="mt-auto flex items-center justify-between pt-6">
                        <span className="text-lg font-bold text-white">
                          ${p.price.toLocaleString('en-US', { minimumFractionDigits: 0, maximumFractionDigits: 0 })}
                        </span>
                        <button
                          type="button"
                          onClick={(e) => addProduct(e, p)}
                          className="flex items-center gap-2 rounded px-4 py-2.5 text-xs font-bold uppercase tracking-wide text-black"
                          style={{ backgroundColor: ACCENT }}
                        >
                          <IconCartSmall />
                          Add
                        </button>
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            ) : (
              <div className="space-y-4">
                {pageSlice.map((p) => (
                  <article
                    key={p.id}
                    className="group flex flex-col gap-4 overflow-hidden rounded-lg p-4 outline-none ring-red-600/25 transition hover:border-white/[0.08] focus-within:ring-2 sm:flex-row sm:items-stretch"
                    style={{ backgroundColor: CARD }}
                  >
                    <Link
                      to={`/catalog/${p.id}`}
                      className="relative block h-44 w-full shrink-0 overflow-hidden rounded-md sm:h-auto sm:w-52"
                      onClick={() => recordProductView(p)}
                    >
                      <ProductImage
                        src={p.image_url || p.image}
                        alt={p.name}
                        aspectClass="h-full min-h-[11rem] w-full sm:min-h-[200px]"
                        imgClassName="transition duration-500 group-hover:scale-[1.03]"
                      />
                      {p.badge ? (
                        <span
                          className="pointer-events-none absolute left-2 top-2 z-10 px-2 py-0.5 text-[9px] font-bold uppercase tracking-wider"
                          style={{ backgroundColor: 'rgba(220,38,38,0.2)', color: ACCENT }}
                        >
                          {p.badge}
                        </span>
                      ) : null}
                    </Link>
                    <div className="flex min-w-0 flex-1 flex-col">
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <Link
                          to={`/catalog/${p.id}`}
                          className="text-base font-semibold text-white transition hover:text-red-500"
                          onClick={() => recordProductView(p)}
                        >
                          {p.name}
                        </Link>
                        <span className="flex items-center gap-1 text-sm" style={{ color: MUTED }}>
                          <StarIcon />
                          {p.rating?.toFixed(1) ?? '—'}
                        </span>
                      </div>
                      <p className="mt-2 text-sm leading-relaxed" style={{ color: MUTED }}>
                        {p.description}
                      </p>
                      <div className="mt-auto flex flex-wrap items-center justify-between gap-4 pt-4">
                        <span className="text-lg font-bold text-white">
                          ${p.price.toLocaleString('en-US', { minimumFractionDigits: 0, maximumFractionDigits: 0 })}
                        </span>
                        <button
                          type="button"
                          onClick={(e) => addProduct(e, p)}
                          className="flex items-center gap-2 rounded px-4 py-2.5 text-xs font-bold uppercase tracking-wide text-black"
                          style={{ backgroundColor: ACCENT }}
                        >
                          <IconCartSmall />
                          Add
                        </button>
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            )}

            {totalPages > 1 ? (
              <nav className="mt-12 flex items-center justify-center gap-2" aria-label="Pagination">
                <button
                  type="button"
                  disabled={page <= 1}
                  onClick={() => setPage((x) => Math.max(1, x - 1))}
                  className="flex h-9 w-9 items-center justify-center rounded-full border border-white/15 text-white/70 disabled:opacity-30"
                  aria-label="Previous page"
                >
                  ‹
                </button>
                {Array.from({ length: totalPages }, (_, i) => i + 1).map((n) => (
                  <button
                    key={n}
                    type="button"
                    onClick={() => setPage(n)}
                    className="flex h-9 w-9 items-center justify-center rounded-full text-sm font-medium transition"
                    style={{
                      backgroundColor: n === Math.min(page, totalPages) ? ACCENT : 'transparent',
                      color: n === Math.min(page, totalPages) ? '#000' : MUTED,
                      border:
                        n === Math.min(page, totalPages) ? 'none' : '1px solid rgba(255,255,255,0.12)',
                    }}
                  >
                    {n}
                  </button>
                ))}
                <button
                  type="button"
                  disabled={page >= totalPages}
                  onClick={() => setPage((x) => Math.min(totalPages, x + 1))}
                  className="flex h-9 w-9 items-center justify-center rounded-full border border-white/15 text-white/70 disabled:opacity-30"
                  aria-label="Next page"
                >
                  ›
                </button>
              </nav>
            ) : null}
          </main>
        </div>
      </div>

      <footer className="border-t border-white/5 px-6 py-10 md:px-10">
        <div className="mx-auto flex max-w-[1400px] flex-wrap justify-center gap-x-10 gap-y-2 text-center">
          {['Privacy Policy', 'Terms of Service', 'Shipping', 'Returns'].map((label) => (
            <a
              key={label}
              href="#"
              className="text-[11px] font-medium uppercase tracking-[0.2em]"
              style={{ color: MUTED }}
            >
              {label}
            </a>
          ))}
        </div>
      </footer>

      <style>{`
        .catalog-range { height: 40px; -webkit-appearance: none; appearance: none; background: transparent; }
        .catalog-range::-webkit-slider-thumb { -webkit-appearance: none; height: 16px; width: 16px; border-radius: 9999px; background: #fff; border: 2px solid #fff; cursor: pointer; margin-top: -6px; }
        .catalog-range::-moz-range-thumb { height: 16px; width: 16px; border-radius: 9999px; background: #fff; border: 2px solid #fff; cursor: pointer; }
      `}</style>
    </div>
  )
}
