import { Link } from 'react-router-dom'
import { BRAND, PL } from '../theme/precisionLens.js'

export default function Footer() {
  const links = [
    { label: 'Field services', to: '/services' },
    { label: 'Support', to: '/support' },
    { label: 'Privacy Policy', href: '#' },
    { label: 'Shipping', href: '#' },
    { label: 'Returns', href: '#' },
    { label: 'Terms of Service', href: '#' },
  ]

  return (
    <footer className="border-t px-6 py-14 md:px-10 md:py-16" style={{ backgroundColor: PL.cream, borderColor: PL.border }}>
      <div className="mx-auto max-w-7xl">
        <div className="flex flex-col gap-10 md:flex-row md:items-start md:justify-between">
          <div>
            <p className="text-lg font-extrabold tracking-tight" style={{ color: PL.navy }}>
              {BRAND.storeLockup}
            </p>
            <p className="mt-3 max-w-sm text-sm leading-relaxed" style={{ color: PL.muted }}>
              {BRAND.footerLine}
            </p>
          </div>
          <nav className="flex flex-wrap gap-x-8 gap-y-3 text-sm" style={{ color: PL.muted }}>
            {links.map((x) =>
              x.to ? (
                <Link key={x.label} to={x.to} className="transition hover:opacity-80" style={{ color: PL.navy }}>
                  {x.label}
                </Link>
              ) : (
                <a key={x.label} href={x.href} className="transition hover:opacity-80">
                  {x.label}
                </a>
              ),
            )}
          </nav>
        </div>
        <div
          className="mt-12 flex flex-wrap items-center justify-between gap-4 border-t pt-8 text-xs"
          style={{ borderColor: PL.border, color: PL.muted }}
        >
          <span>
            © {new Date().getFullYear()} {BRAND.copyrightEntity}. {BRAND.footerLine}
          </span>
          <span className="flex items-center gap-2">
            <span className="h-2 w-2 rounded-full bg-emerald-500" aria-hidden />
            System operational
          </span>
        </div>
      </div>
    </footer>
  )
}
