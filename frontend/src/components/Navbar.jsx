import { Link } from 'react-router-dom'
import { useCart } from '../context/CartContext.jsx'

function IconSearch() {
  return (
    <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.5">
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
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M16 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0ZM4 21a8 8 0 0 1 16 0"
      />
    </svg>
  )
}

export default function Navbar() {
  const { count } = useCart()

  return (
    <header className="absolute inset-x-0 top-0 z-20 flex items-center justify-between px-6 py-5 md:px-12 lg:px-16">
      <Link to="/" className="text-lg font-semibold tracking-tight text-white md:text-xl">
        VisionSecur
      </Link>
      <nav className="flex items-center gap-6 text-white/90">
        <Link
          to="/"
          className="text-xs font-medium uppercase tracking-widest text-[#00e5ff]/80 hover:text-[#00e5ff]"
        >
          Home
        </Link>
        <Link
          to="/about"
          className="text-xs font-medium uppercase tracking-widest text-[#00e5ff]/80 hover:text-[#00e5ff]"
        >
          About
        </Link>
        <Link
          to="/support"
          className="text-xs font-medium uppercase tracking-widest text-[#00e5ff]/80 hover:text-[#00e5ff]"
        >
          Customer support
        </Link>
        <Link
          to="/services"
          className="text-xs font-medium uppercase tracking-widest text-[#00e5ff]/80 hover:text-[#00e5ff]"
        >
          Services
        </Link>
        <Link
          to="/catalog"
          className="text-xs font-medium uppercase tracking-widest text-[#00e5ff]/80 hover:text-[#00e5ff]"
        >
          Products
        </Link>
        <button type="button" className="transition hover:text-[#00e5ff]" aria-label="Search">
          <IconSearch />
        </button>
        <Link to="/cart" className="relative transition hover:text-[#00e5ff]" aria-label="Shopping cart">
          <IconCart />
          {count > 0 ? (
            <span className="absolute -right-2 -top-2 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#00e5ff] px-1 text-[10px] font-bold text-black">
              {count > 9 ? '9+' : count}
            </span>
          ) : null}
        </Link>
        <Link to="/login" className="transition hover:text-[#00e5ff]" aria-label="Account / sign in">
          <IconUser />
        </Link>
      </nav>
    </header>
  )
}
