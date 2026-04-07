import { Link } from 'react-router-dom'
import { PL } from '../theme/precisionLens.js'

export default function Footer() {
  return (
    <footer className="border-t border-white/[0.06] bg-black px-6 py-16 md:px-10 md:py-20">
      <div className="mx-auto max-w-7xl">
        <div className="grid gap-12 md:grid-cols-12 md:gap-8">
          <div className="md:col-span-4">
            <p className="text-xl font-black tracking-tight">
              <span style={{ color: PL.red }}>PRECISION</span>{' '}
              <span className="text-white">LENS</span>
            </p>
            <p className="mt-4 max-w-sm text-sm leading-relaxed text-white/50">
              High-contrast optics for professionals who demand fidelity in every frame — from cinema glass to
              industrial imaging.
            </p>
          </div>
          <div className="grid grid-cols-2 gap-8 sm:grid-cols-3 md:col-span-8 md:justify-end">
            <div>
              <p className="text-[10px] font-black uppercase tracking-[0.25em] text-white/35">Support</p>
              <ul className="mt-4 space-y-3 text-sm text-white/70">
                <li>
                  <a href="#" className="transition hover:text-white">
                    Digital guides
                  </a>
                </li>
                <li>
                  <Link to="/support" className="transition hover:text-white">
                    Contact
                  </Link>
                </li>
                <li>
                  <a href="#" className="transition hover:text-white">
                    Warranty
                  </a>
                </li>
              </ul>
            </div>
            <div>
              <p className="text-[10px] font-black uppercase tracking-[0.25em] text-white/35">Shop</p>
              <ul className="mt-4 space-y-3 text-sm text-white/70">
                <li>
                  <Link to="/catalog" className="transition hover:text-white">
                    Catalog
                  </Link>
                </li>
                <li>
                  <Link to="/catalog?cat=cine_lenses" className="transition hover:text-white">
                    Lenses
                  </Link>
                </li>
                <li>
                  <Link to="/cart" className="transition hover:text-white">
                    Basket
                  </Link>
                </li>
              </ul>
            </div>
            <div>
              <p className="text-[10px] font-black uppercase tracking-[0.25em] text-white/35">Connect</p>
              <ul className="mt-4 space-y-3 text-sm text-white/70">
                <li>
                  <a href="#" className="transition hover:text-white">
                    Instagram
                  </a>
                </li>
                <li>
                  <a href="#" className="transition hover:text-white">
                    TikTok
                  </a>
                </li>
                <li>
                  <a href="#" className="transition hover:text-white">
                    YouTube
                  </a>
                </li>
              </ul>
            </div>
          </div>
        </div>
        <div className="mt-14 flex flex-wrap items-center justify-between gap-4 border-t border-white/[0.06] pt-8 text-[10px] font-bold uppercase tracking-wider text-white/35">
          <span>© {new Date().getFullYear()} VisionSecur</span>
          <div className="flex gap-6">
            <a href="#" className="hover:text-white/60">
              Privacy
            </a>
            <a href="#" className="hover:text-white/60">
              Terms
            </a>
            <Link to="/register" className="hover:text-white/60">
              Join
            </Link>
          </div>
        </div>
      </div>
    </footer>
  )
}
