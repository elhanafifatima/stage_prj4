import { useEffect, useRef, useState } from 'react'
import { Link, NavLink, useLocation, useNavigate, useSearchParams } from 'react-router-dom'
import ProductImage from './ProductImage.jsx'
import { useCart } from '../context/CartContext.jsx'
import { useClientAccount } from '../context/ClientAccountContext.jsx'
import { PL } from '../theme/precisionLens.js'

function IconMenu() {
  return (
    <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke={PL.red} strokeWidth="2">
      <path strokeLinecap="round" d="M4 6h16M4 12h16M4 18h16" />
    </svg>
  )
}

function IconClose() {
  return (
    <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
      <path strokeLinecap="round" d="M6 6l12 12M18 6L6 18" />
    </svg>
  )
}

function IconSearch() {
  return (
    <svg className="h-5 w-5 text-white/80" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.5">
      <path strokeLinecap="round" strokeLinejoin="round" d="m21 21-4.2-4.2M19 11a8 8 0 1 1-16 0 8 8 0 0 1 16 0Z" />
    </svg>
  )
}

function IconCart() {
  return (
    <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.5">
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
    <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.5">
      <path strokeLinecap="round" strokeLinejoin="round" d="M16 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0ZM4 21a8 8 0 0 1 16 0" />
    </svg>
  )
}

function formatPreviewPrice(n) {
  return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(n)
}

function navCls({ isActive }) {
  return `text-xs font-bold uppercase tracking-[0.15em] transition ${
    isActive ? 'text-white' : 'text-white/60 hover:text-white'
  }`
}

function catalogCls(active) {
  return `text-xs font-bold uppercase tracking-[0.15em] transition ${
    active ? 'text-white' : 'text-white/60 hover:text-white'
  }`
}

function Logo({ className = '' }) {
  return (
    <span className={`font-black tracking-tight ${className}`}>
      <span className="text-white">Vision</span>
      <span style={{ color: PL.red }}>Secur</span>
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
  const [cartOpen, setCartOpen] = useState(false)
  const [mobileOpen, setMobileOpen] = useState(false)
  const [headerSearch, setHeaderSearch] = useState('')
  const cartRef = useRef(null)

  const cartRoute = pathname === '/cart'

  useEffect(() => {
    setMobileOpen(false)
  }, [pathname])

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

  const catalogActive = (id) => pathname === '/catalog' && cat === id

  const navItems = [
    { to: '/catalog?cat=cine_lenses', label: 'Cinema lenses', catalogId: 'cine_lenses' },
    { to: '/catalog?cat=surveillance_cameras', label: 'Surveillance cameras', catalogId: 'surveillance_cameras' },
    { to: '/catalog?cat=sensor_modules', label: 'Sensor modules', catalogId: 'sensor_modules' },
    { to: '/catalog', label: 'All products', opticsRoot: true },
    { to: '/support', label: 'Customer support', end: false },
    { to: '/about', label: 'About', end: false },
  ]

  const submitHeaderSearch = (e) => {
    e.preventDefault()
    const t = headerSearch.trim()
    navigate(t ? `/catalog?q=${encodeURIComponent(t)}` : '/catalog')
    setMobileOpen(false)
  }

  const linkStyle = (active) => (active ? { color: PL.red } : undefined)

  return (
    <header className="sticky top-0 z-30 border-b border-white/[0.06] bg-black/95 backdrop-blur-xl">
      <div className="relative mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-3 md:gap-4 md:px-10 md:py-4">
        <button
          type="button"
          className="shrink-0 md:hidden"
          aria-label="Open menu"
          onClick={() => setMobileOpen(true)}
        >
          <IconMenu />
        </button>

        <NavLink to="/" end className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 md:static md:translate-x-0 md:translate-y-0">
          <Logo className="text-sm md:text-lg" />
        </NavLink>

        <nav className="absolute left-1/2 hidden -translate-x-1/2 items-center gap-7 lg:flex">
          {navItems.map((item) =>
            item.catalogId ? (
              <Link
                key={item.label}
                to={item.to}
                className={catalogCls(catalogActive(item.catalogId))}
                style={linkStyle(catalogActive(item.catalogId))}
              >
                {item.label}
              </Link>
            ) : item.opticsRoot ? (
              <Link
                key={item.label}
                to={item.to}
                className={catalogCls(pathname === '/catalog' && !cat)}
                style={linkStyle(pathname === '/catalog' && !cat)}
              >
                {item.label}
              </Link>
            ) : (
              <NavLink
                key={item.label}
                to={item.to}
                className={navCls}
                style={({ isActive }) => linkStyle(isActive)}
              >
                {item.label}
              </NavLink>
            ),
          )}
        </nav>

        <div className="flex min-w-0 shrink-0 items-center gap-2 sm:gap-4 md:gap-5">
          <form onSubmit={submitHeaderSearch} className="hidden min-w-0 md:block md:w-44 lg:w-52">
            <div className="relative">
              <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2">
                <IconSearch />
              </span>
              <input
                type="search"
                value={headerSearch}
                onChange={(e) => setHeaderSearch(e.target.value)}
                placeholder="Search…"
                className="w-full rounded-lg border border-white/10 bg-white/[0.05] py-2 pl-10 pr-3 text-xs text-white placeholder:text-white/35 focus:border-red-600/40 focus:outline-none focus:ring-1 focus:ring-red-600/25"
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
            <span className="text-[10px] font-black uppercase tracking-wider">Basket</span>
            {count > 0 ? (
              <span className="flex h-4 min-w-4 items-center justify-center rounded-full bg-white px-1 text-[9px] font-bold text-black">
                {count > 9 ? '9+' : count}
              </span>
            ) : null}
          </Link>

          <div className="relative hidden md:block" ref={cartRef}>
            <button
              type="button"
              onClick={() => setCartOpen((o) => !o)}
              className={`relative text-white/85 transition hover:text-white ${cartRoute ? 'text-white' : ''}`}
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
                className="absolute right-0 top-full z-40 mt-3 w-[min(calc(100vw-2rem),22rem)] rounded-xl border border-white/[0.08] bg-[#121212] p-4 shadow-2xl"
                role="dialog"
                aria-label="Cart preview"
              >
                <p className="text-[10px] font-black uppercase tracking-[0.2em] text-white/40">Your basket</p>
                {lines.length === 0 ? (
                  <p className="mt-4 text-sm text-white/50">Nothing here yet — browse the catalog.</p>
                ) : (
                  <ul className="mt-3 max-h-64 space-y-3 overflow-y-auto pr-1">
                    {previewLines.map((line) => (
                      <li key={line.id} className="flex gap-3 border-b border-white/[0.05] pb-3 last:border-0">
                        <div className="h-12 w-12 shrink-0 overflow-hidden rounded-lg">
                          <ProductImage
                            src={line.image_url || line.image}
                            alt={line.name}
                            aspectClass="h-full w-full"
                          />
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-semibold text-white">{line.name}</p>
                          <p className="text-xs text-white/45">
                            ×{line.quantity} · {formatPreviewPrice(line.unitPrice * line.quantity)}
                          </p>
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
                {lines.length > 4 ? (
                  <p className="mt-2 text-xs text-white/40">+{lines.length - 4} more</p>
                ) : null}
                {lines.length > 0 ? (
                  <p className="mt-3 border-t border-white/[0.06] pt-3 text-sm font-bold text-white">
                    Subtotal <span className="float-right tabular-nums">{formatPreviewPrice(previewSubtotal)}</span>
                  </p>
                ) : null}
                <Link
                  to="/cart"
                  onClick={() => setCartOpen(false)}
                  className="mt-4 flex w-full items-center justify-center rounded-lg py-2.5 text-sm font-black uppercase tracking-wider text-white transition hover:brightness-110"
                  style={{ backgroundColor: PL.red }}
                >
                  View basket
                </Link>
              </div>
            ) : null}
          </div>

          <NavLink
            to={isLoggedIn ? '/account' : '/login'}
            className="hidden text-white/85 transition hover:text-white md:block"
            aria-label={isLoggedIn ? 'Account' : 'Sign in'}
          >
            <IconUser />
          </NavLink>
        </div>
      </div>

      {mobileOpen ? (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm md:hidden" role="presentation">
          <button type="button" className="absolute inset-0" aria-label="Close menu" onClick={() => setMobileOpen(false)} />
          <div
            className="absolute left-0 top-0 flex h-full w-[min(100%,320px)] flex-col border-r border-white/10 bg-black p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-8 flex items-center justify-between">
              <Logo className="text-base" />
              <button type="button" aria-label="Close" onClick={() => setMobileOpen(false)} className="text-white/70">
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
                  className="w-full rounded-lg border border-white/10 bg-white/[0.05] py-2.5 pl-10 pr-3 text-sm text-white placeholder:text-white/35"
                />
              </div>
            </form>
            <nav className="flex flex-col gap-1">
              {navItems.map((item) =>
                item.catalogId ? (
                  <Link
                    key={item.label}
                    to={item.to}
                    onClick={() => setMobileOpen(false)}
                    className={`rounded-lg px-3 py-3 text-sm font-bold uppercase tracking-wide ${
                      catalogActive(item.catalogId) ? 'text-white' : 'text-white/60'
                    }`}
                    style={catalogActive(item.catalogId) ? { color: PL.red } : undefined}
                  >
                    {item.label}
                  </Link>
                ) : item.opticsRoot ? (
                  <Link
                    key={item.label}
                    to={item.to}
                    onClick={() => setMobileOpen(false)}
                    className={`rounded-lg px-3 py-3 text-sm font-bold uppercase tracking-wide ${
                      pathname === '/catalog' && !cat ? 'text-white' : 'text-white/60'
                    }`}
                    style={pathname === '/catalog' && !cat ? { color: PL.red } : undefined}
                  >
                    {item.label}
                  </Link>
                ) : (
                  <NavLink
                    key={item.label}
                    to={item.to}
                    onClick={() => setMobileOpen(false)}
                    className="rounded-lg px-3 py-3 text-sm font-bold uppercase tracking-wide text-white/60 aria-[current=page]:text-white"
                    style={({ isActive }) => (isActive ? { color: PL.red } : undefined)}
                  >
                    {item.label}
                  </NavLink>
                ),
              )}
              <NavLink
                to={isLoggedIn ? '/account' : '/login'}
                onClick={() => setMobileOpen(false)}
                className="mt-4 rounded-lg border border-white/15 px-3 py-3 text-center text-sm font-bold uppercase tracking-wide text-white"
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
