import { NavLink } from 'react-router-dom'

const red = '#DC2626'
const inactive = 'rgba(255,255,255,0.45)'

function IconHome({ active }) {
  const c = active ? '#fff' : inactive
  return (
    <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke={c} strokeWidth="1.5">
      <path strokeLinecap="round" strokeLinejoin="round" d="m2.25 12 8.954-8.955c.44-.439 1.152-.439 1.591 0L21.75 12M4.5 9.75v10.125c0 .621.504 1.125 1.125 1.125H9.75v-4.875c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125 1.125V21h4.125c.621 0 1.125-.504 1.125-1.125V9.75M8.25 21h8.25" />
    </svg>
  )
}

function IconGrid({ active }) {
  const c = active ? '#fff' : inactive
  return (
    <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke={c} strokeWidth="1.5">
      <path strokeLinecap="round" d="M4 5.5h6v6H4v-6Zm10 0h6v6h-6v-6ZM4 15.5h6v6H4v-6Zm10 0h6v6h-6v-6Z" />
    </svg>
  )
}

function IconHeart({ active }) {
  const c = active ? '#fff' : inactive
  return (
    <svg className="h-6 w-6" fill={active ? c : 'none'} viewBox="0 0 24 24" stroke={c} strokeWidth="1.5">
      <path strokeLinecap="round" strokeLinejoin="round" d="M21 8.25c0-2.485-2.099-4.5-4.688-4.5-1.935 0-3.597 1.126-4.312 2.733-.715-1.607-2.377-2.733-4.313-2.733C5.1 3.75 3 5.765 3 8.25c0 7.22 9 12 9 12s9-4.78 9-12Z" />
    </svg>
  )
}

function IconUser({ active }) {
  const c = active ? '#fff' : inactive
  return (
    <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke={c} strokeWidth="1.5">
      <path strokeLinecap="round" strokeLinejoin="round" d="M16 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0ZM4 21a8 8 0 0 1 16 0" />
    </svg>
  )
}

function Item({ to, end, label, icon: Icon }) {
  return (
    <NavLink
      to={to}
      end={end}
      className="flex min-w-0 flex-1 flex-col items-center gap-1 py-2 text-[10px] font-bold uppercase tracking-wider"
    >
      {({ isActive }) => (
        <>
          <span
            className="flex h-10 w-14 items-center justify-center rounded-xl transition-colors"
            style={{
              backgroundColor: isActive ? red : 'transparent',
            }}
          >
            <Icon active={isActive} />
          </span>
          <span style={{ color: isActive ? '#fff' : inactive }}>{label}</span>
        </>
      )}
    </NavLink>
  )
}

export default function ShopBottomNav() {
  return (
    <nav
      className="fixed inset-x-0 bottom-0 z-40 border-t md:hidden"
      style={{
        backgroundColor: '#0a0a0a',
        borderColor: 'rgba(255,255,255,0.06)',
        paddingBottom: 'max(0.5rem, env(safe-area-inset-bottom))',
      }}
      aria-label="Primary mobile"
    >
      <div className="mx-auto flex max-w-lg items-stretch justify-around px-2">
        <Item to="/" end label="Home" icon={IconHome} />
        <Item to="/catalog" label="Products" icon={IconGrid} />
        <Item to="/account/activity" label="Wishlist" icon={IconHeart} />
        <Item to="/account" label="Account" icon={IconUser} />
      </div>
    </nav>
  )
}
