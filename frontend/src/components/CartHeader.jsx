import { useEffect, useRef, useState } from 'react'
import { Link, NavLink, useLocation, useNavigate, useSearchParams } from 'react-router-dom'
import { fetchProductCategories } from '../api/products.js'
import ProductImage from './ProductImage.jsx'
import { useCart } from '../context/CartContext.jsx'
import { useClientAccount } from '../context/ClientAccountContext.jsx'
import { BRAND, PL } from '../theme/precisionLens.js'

function IconMenu() {
  return (
    <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke={PL.navy} strokeWidth="2">
      <path strokeLinecap="round" d="M4 6h16M4 12h16M4 18h16" />
    </svg>
  )
}

function IconClose() {
  return (
    <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke={PL.navy} strokeWidth="2">
      <path strokeLinecap="round" d="M6 6l12 12M18 6L6 18" />
    </svg>
  )
}

function IconSearch() {
  return (
    <svg className="h-5 w-5 text-[#5C6370]/80" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.5">
      <path strokeLinecap="round" strokeLinejoin="round" d="m21 21-4.2-4.2M19 11a8 8 0 1 1-16 0 8 8 0 0 1 16 0Z" />
    </svg>
  )
}

function IconCart() {
  return (
    <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke={PL.navy} strokeWidth="1.5">
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M2 4h2l1.5 12h12L19 9H6M9 22a1 1 0 1 0 0-2 1 1 0 0 0 0 2Zm8 0a1 1 0 1 0 0-2 1 1 0 0 0 0 2Z"
      />
    </svg>
  )
}

function IconUser() {
  return (
    <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke={PL.navy} strokeWidth="1.5">
      <path strokeLinecap="round" strokeLinejoin="round" d="M16 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0ZM4 21a8 8 0 0 1 16 0" />
    </svg>
  )
}

function formatPreviewPrice(n) {
  return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(n)
}

function Logo({ className = '' }) {
  return (
    <span className={`font-extrabold tracking-tight ${className}`} style={{ color: PL.navy }}>
      {BRAND.storeName}
    </span>
  )
}

export default function CartHeader() {
  const { count, lines } = useCart()
  const { isLoggedIn } = useClientAccount()
  const navigate = useNavigate()
  const { pathname } = useLocation()
  const [searchParams] = useSearchParams()
  const cat = searchParams.get('cat')
  const q = searchParams.get('q') || ''
  const [cartOpen, setCartOpen] = useState(false)
  const [mobileOpen, setMobileOpen] = useState(false)
  const [headerSearch, setHeaderSearch] = useState('')
  const [navCategories, setNavCategories] = useState([])
  const cartRef = useRef(null)

  useEffect(() => {
    let cancelled = false
    const mapRows = (rows) => {
      const list = Array.isArray(rows) ? rows : []
      return list
        .map((c) => ({
          slug: String(c.filter_value || c.slug || c.id || '').trim(),
          label: String(c.label || c.name || c.slug || 'Category').trim(),
        }))
        .filter((x) => x.slug)
        .sort((a, b) => a.label.localeCompare(b.label))
        .slice(0, 12)
    }
    ;(async () => {
      for (let attempt = 0; attempt < 3; attempt++) {
        if (cancelled) return
        try {
          const rows = await fetchProductCategories()
          if (cancelled) return
          setNavCategories(mapRows(rows))
          return
        } catch {
          await new Promise((r) => setTimeout(r, 350 * (attempt + 1)))
        }
      }
      if (!cancelled) setNavCategories([])
    })()
    return () => {
      cancelled = true
    }
  }, [])

  useEffect(() => {
    setMobileOpen(false)
  }, [pathname])

  useEffect(() => {
    if (pathname !== '/catalog') {
      return
    }
    if (q) {
      setHeaderSearch(q)
    } else if (!cat) {
      setHeaderSearch('')
    }
  }, [pathname, cat, q])

  useEffect(() => {
    if (!cartOpen) {
      return undefined
    }
    const onDown = (e) => {
      if (cartRef.current && !cartRef.current.contains(e.target)) {
        setCartOpen(false)
      }
    }
    const onKey = (e) => {
      if (e.key === 'Escape') {
        setCartOpen(false)
      }
    }
    document.addEventListener('mousedown', onDown)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('mousedown', onDown)
      document.removeEventListener('keydown', onKey)
    }
  }, [cartOpen])

  const previewLines = lines.slice(0, 4)
  const previewSubtotal = lines.reduce((s, l) => s + l.unitPrice * l.quantity, 0)

  const catalogActive = (slug) => pathname === '/catalog' && (cat || '') === slug
  const catalogBrowseActive = pathname === '/catalog' && !cat && !q

  const submitHeaderSearch = (e) => {
    e.preventDefault()
    const t = headerSearch.trim()
    navigate(t ? `/catalog?q=${encodeURIComponent(t)}` : '/catalog')
    setMobileOpen(false)
  }

  const linkBase = 'text-xs font-semibold uppercase tracking-[0.12em] transition pb-1 border-b-2 border-transparent'
  const linkActive = { color: PL.navy, borderBottomColor: PL.red }
  const linkIdle = { color: PL.muted }

  return (
    <header
      className="sticky top-0 z-20 border-b bg-white/95 backdrop-blur-md"
      style={{ borderColor: PL.border }}
    >
      <div className="mx-auto flex max-w-7xl items-center gap-3 px-4 py-3 md:gap-4 md:px-10 md:py-4">
        <button
          type="button"
          className="shrink-0 md:hidden"
          aria-label="Open menu"
          onClick={() => setMobileOpen(true)}
        >
          <IconMenu />
        </button>

        <NavLink to="/" end className="min-w-0 flex-1 text-center md:flex-none md:text-left">
          <Logo className="text-base md:text-xl" />
        </NavLink>

        <nav className="ml-auto hidden flex-none items-center gap-6 lg:flex xl:gap-8">
          <Link to="/catalog" className={linkBase} style={catalogBrowseActive ? linkActive : linkIdle}>
            Catalog
          </Link>
          {navCategories.map(({ slug, label }) => (
            <Link
              key={slug}
              to={`/catalog?cat=${encodeURIComponent(slug)}`}
              className={linkBase}
              style={catalogActive(slug) ? linkActive : linkIdle}
            >
              {label}
            </Link>
          ))}
          <NavLink to="/services" end className={linkBase} style={({ isActive }) => (isActive ? linkActive : linkIdle)}>
            Services
          </NavLink>
          <NavLink to="/support" className={linkBase} style={({ isActive }) => (isActive ? linkActive : linkIdle)}>
            Support
          </NavLink>
        </nav>

        <div className="flex min-w-0 shrink-0 items-center gap-2 sm:gap-4 md:gap-5 lg:ml-4">
          <form onSubmit={submitHeaderSearch} className="hidden min-w-0 md:block md:w-48 lg:w-64">
            <div className="relative">
              <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2">
                <IconSearch />
              </span>
              <input
                type="search"
                value={headerSearch}
                onChange={(e) => setHeaderSearch(e.target.value)}
                placeholder="Search precision engineering"
                className="w-full rounded-lg border py-2 pl-10 pr-3 text-xs placeholder:text-[#94A3B8] focus:outline-none focus:ring-2"
                style={{
                  backgroundColor: PL.peachSidebar,
                  borderColor: PL.border,
                  color: PL.navy,
                  ['--tw-ring-color']: `${PL.red}33`,
                }}
                aria-label="Search catalog"
              />
            </div>
          </form>

          <Link
            to="/cart"
            className="flex items-center gap-1.5 md:hidden"
            style={{ color: PL.red }}
          >
            <IconCart />
            <span className="text-[10px] font-bold uppercase tracking-wider">Cart</span>
            {count > 0 ? (
              <span
                className="flex h-4 min-w-4 items-center justify-center rounded-full px-1 text-[9px] font-bold text-white"
                style={{ backgroundColor: PL.red }}
              >
                {count > 9 ? '9+' : count}
              </span>
            ) : null}
          </Link>

          <div className="relative hidden md:block" ref={cartRef}>
            <button
              type="button"
              onClick={() => setCartOpen((o) => !o)}
              className="relative transition hover:opacity-80"
              style={{ color: PL.navy }}
              aria-expanded={cartOpen}
              aria-haspopup="dialog"
              aria-label="Cart preview"
            >
              <IconCart />
              {count > 0 ? (
                <span
                  className="absolute -right-2 -top-2 flex h-4 min-w-4 items-center justify-center rounded-full px-1 text-[10px] font-bold text-white"
                  style={{ backgroundColor: PL.red }}
                >
                  {count > 9 ? '9+' : count}
                </span>
              ) : null}
            </button>

            {cartOpen ? (
              <div
                className="absolute right-0 top-full z-40 mt-3 w-[min(calc(100vw-2rem),22rem)] rounded-xl border bg-white p-4 shadow-xl"
                style={{ borderColor: PL.border }}
                role="dialog"
                aria-label="Cart preview"
              >
                <p className="text-[10px] font-bold uppercase tracking-[0.2em]" style={{ color: PL.muted }}>
                  Your cart
                </p>
                {lines.length === 0 ? (
                  <p className="mt-4 text-sm" style={{ color: PL.muted }}>
                    Nothing here yet — browse the catalog.
                  </p>
                ) : (
                  <ul className="mt-3 max-h-64 space-y-3 overflow-y-auto pr-1">
                    {previewLines.map((line) => (
                      <li key={line.id} className="flex gap-3 border-b pb-3 last:border-0" style={{ borderColor: PL.border }}>
                        <div className="h-12 w-12 shrink-0 overflow-hidden rounded-lg bg-slate-100">
                          <ProductImage
                            src={line.image_url || line.image}
                            alt={line.name}
                            aspectClass="h-full w-full"
                          />
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-semibold" style={{ color: PL.navy }}>
                            {line.name}
                          </p>
                          <p className="text-xs" style={{ color: PL.muted }}>
                            ×{line.quantity} · {formatPreviewPrice(line.unitPrice * line.quantity)}
                          </p>
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
                {lines.length > 4 ? (
                  <p className="mt-2 text-xs" style={{ color: PL.muted }}>
                    +{lines.length - 4} more
                  </p>
                ) : null}
                {lines.length > 0 ? (
                  <p className="mt-3 border-t pt-3 text-sm font-bold" style={{ borderColor: PL.border, color: PL.navy }}>
                    Subtotal <span className="float-right tabular-nums">{formatPreviewPrice(previewSubtotal)}</span>
                  </p>
                ) : null}
                <Link
                  to="/cart"
                  onClick={() => setCartOpen(false)}
                  className="mt-4 flex w-full items-center justify-center rounded-lg py-2.5 text-sm font-bold uppercase tracking-wider text-white transition hover:opacity-95"
                  style={{ backgroundColor: PL.red }}
                >
                  View cart
                </Link>
              </div>
            ) : null}
          </div>

          <NavLink
            to={isLoggedIn ? '/account' : '/login'}
            className="hidden md:block transition hover:opacity-80"
            style={{ color: PL.navy }}
            aria-label={isLoggedIn ? 'Account' : 'Sign in'}
          >
            <IconUser />
          </NavLink>
        </div>
      </div>

      {mobileOpen ? (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-sm md:hidden" role="presentation">
          <button type="button" className="absolute inset-0" aria-label="Close menu" onClick={() => setMobileOpen(false)} />
          <div
            className="absolute left-0 top-0 flex h-full w-[min(100%,320px)] flex-col border-r bg-white p-6 shadow-2xl"
            style={{ borderColor: PL.border }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-8 flex items-center justify-between">
              <Logo className="text-lg" />
              <button type="button" aria-label="Close" onClick={() => setMobileOpen(false)} style={{ color: PL.muted }}>
                <IconClose />
              </button>
            </div>
            <form onSubmit={submitHeaderSearch} className="mb-8">
              <div className="relative">
                <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2">
                  <IconSearch />
                </span>
                <input
                  type="search"
                  value={headerSearch}
                  onChange={(e) => setHeaderSearch(e.target.value)}
                  placeholder="Search catalog…"
                  className="w-full rounded-lg border py-2.5 pl-10 pr-3 text-sm focus:outline-none focus:ring-2"
                  style={{
                    backgroundColor: PL.peachSidebar,
                    borderColor: PL.border,
                    color: PL.navy,
                    ['--tw-ring-color']: `${PL.red}33`,
                  }}
                />
              </div>
            </form>
            <nav className="flex flex-col gap-1">
              <Link
                to="/catalog"
                onClick={() => setMobileOpen(false)}
                className="rounded-lg px-3 py-3 text-sm font-semibold uppercase tracking-wide"
                style={{ color: catalogBrowseActive ? PL.red : PL.navy }}
              >
                Catalog
              </Link>
              {navCategories.map(({ slug, label }) => (
                <Link
                  key={slug}
                  to={`/catalog?cat=${encodeURIComponent(slug)}`}
                  onClick={() => setMobileOpen(false)}
                  className="rounded-lg px-3 py-3 text-sm font-semibold uppercase tracking-wide"
                  style={{ color: catalogActive(slug) ? PL.red : PL.navy }}
                >
                  {label}
                </Link>
              ))}
              <NavLink
                to="/services"
                end
                onClick={() => setMobileOpen(false)}
                className="rounded-lg px-3 py-3 text-sm font-semibold uppercase tracking-wide"
                style={({ isActive }) => ({ color: isActive ? PL.red : PL.navy })}
              >
                Services
              </NavLink>
              <NavLink
                to="/support"
                onClick={() => setMobileOpen(false)}
                className="rounded-lg px-3 py-3 text-sm font-semibold uppercase tracking-wide"
                style={({ isActive }) => ({ color: isActive ? PL.red : PL.navy })}
              >
                Support
              </NavLink>
              <NavLink
                to={isLoggedIn ? '/account' : '/login'}
                onClick={() => setMobileOpen(false)}
                className="mt-4 rounded-lg border px-3 py-3 text-center text-sm font-semibold uppercase tracking-wide"
                style={{ borderColor: PL.border, color: PL.navy }}
              >
                {isLoggedIn ? 'Account' : 'Sign in'}
              </NavLink>
            </nav>
          </div>
        </div>
      ) : null}
    </header>
  )
}
