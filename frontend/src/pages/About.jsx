import { useEffect } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { PL } from '../theme/precisionLens.js'

const primary = PL.red
const secondary = PL.navy
const bg = '#ffffff'
const soft = '#f5f5f5'
const text = '#111827'
const muted = '#6b7280'

function IconMicroscope() {
  return (
    <svg className="h-8 w-8" style={{ color: primary }} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.25">
      <path strokeLinecap="round" strokeLinejoin="round" d="M9 3h6M12 3v2m-4 8a4 4 0 1 0 8 0 4 4 0 0 0-8 0Zm8 4 3 3m-3-3h.01" />
      <path strokeLinecap="round" strokeLinejoin="round" d="M6 21h12" />
    </svg>
  )
}

export default function About() {
  const { hash } = useLocation()

  useEffect(() => {
    if (hash === '#support') {
      document.getElementById('support')?.scrollIntoView({ behavior: 'smooth' })
    }
  }, [hash])

  return (
    <div className="min-h-screen bg-white pt-28 font-[Inter,system-ui,sans-serif] text-slate-900 md:pt-32" style={{ color: text }}>
      <section className="border-b border-slate-200 bg-slate-50">
        <div className="mx-auto max-w-7xl px-6 py-16 md:px-10 md:py-24">
          <p className="text-xs font-semibold uppercase tracking-[0.35em]" style={{ color: secondary }}>
            SecurLed Engineering
          </p>
          <h1 className="mt-4 max-w-3xl text-4xl font-bold leading-tight tracking-tight md:text-5xl lg:text-6xl">
            Precision optics for <span style={{ color: primary }}>security & cinema</span>
          </h1>
          <p className="mt-6 max-w-2xl text-base leading-relaxed md:text-lg" style={{ color: muted }}>
            We design and supply professional surveillance systems, storage, networking, and cinema-grade glass for teams
            who need reliability, clarity, and support you can reach.
          </p>
          <div className="mt-10 flex flex-wrap gap-4">
            <Link
              to="/catalog"
              className="inline-flex items-center justify-center rounded-lg px-8 py-3 text-sm font-semibold text-white shadow-sm transition hover:opacity-95"
              style={{ backgroundColor: primary }}
            >
              Browse catalog
            </Link>
            <Link
              to="/support#contact"
              className="inline-flex items-center justify-center rounded-lg border border-slate-200 bg-white px-8 py-3 text-sm font-semibold text-slate-800 transition hover:border-slate-300 hover:bg-slate-50"
            >
              Contact sales
            </Link>
          </div>
        </div>
      </section>

      <section className="border-b border-slate-200 px-6 py-16 md:px-10 md:py-20">
        <div className="mx-auto grid max-w-7xl gap-12 lg:grid-cols-2 lg:items-center">
          <div className="rounded-2xl border border-slate-200 bg-white p-8 shadow-sm md:p-12">
            <h2 className="text-2xl font-bold tracking-tight md:text-3xl">Built for real deployments</h2>
            <p className="mt-5 leading-relaxed" style={{ color: muted }}>
              SecurLed supports integrators, studios, and security teams across Morocco and beyond — from specification and
              procurement to commissioning and after-sales care.
            </p>
            <p className="mt-4 leading-relaxed" style={{ color: muted }}>
              Our catalog spans cameras, lenses, access control, DVR/NVR, networking, and storage — curated for compatibility
              and long-term maintainability.
            </p>
          </div>
          <div
            className="min-h-[280px] rounded-2xl border border-slate-200 bg-cover bg-center shadow-inner lg:min-h-[360px]"
            style={{
              backgroundImage:
                'linear-gradient(135deg, rgba(37,99,235,0.12), rgba(30,64,175,0.08)), url(https://images.unsplash.com/photo-1581092160562-40aa08f7880a?w=1200&q=80)',
            }}
          />
        </div>
      </section>

      <section className="border-b border-slate-200 px-6 py-16 md:px-10 md:py-20" style={{ backgroundColor: soft }}>
        <div className="mx-auto grid max-w-7xl gap-12 lg:grid-cols-2 lg:items-start">
          <div className="max-w-md">
            <IconMicroscope />
            <h2 className="mt-6 text-2xl font-bold tracking-tight md:text-3xl">Quality you can measure</h2>
            <p className="mt-5 leading-relaxed" style={{ color: muted }}>
              We partner with manufacturers who publish real specifications — then we validate fit for your environment,
              cabling, and workflow before anything ships.
            </p>
          </div>
          <div className="relative min-h-[320px] overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm lg:min-h-[400px]">
            <div
              className="absolute inset-0 bg-cover bg-center"
              style={{
                backgroundImage:
                  'url(https://images.unsplash.com/photo-1492691527719-9d1e07e534b4?w=1000&q=80)',
              }}
            />
            <div className="absolute inset-0 bg-gradient-to-t from-white via-white/40 to-transparent" />
            <p className="absolute bottom-0 left-0 right-0 p-8 text-lg font-medium italic leading-relaxed text-slate-800 md:p-10 md:text-xl">
              &ldquo;Clarity is not a luxury — it is the baseline for trust.&rdquo;
            </p>
          </div>
        </div>
      </section>

      <section className="px-6 py-20 md:px-10 md:py-24">
        <div className="mx-auto max-w-4xl text-center">
          <p className="text-xs font-semibold uppercase tracking-[0.35em]" style={{ color: secondary }}>
            Mission
          </p>
          <p className="mt-8 text-2xl font-bold leading-snug md:text-3xl">
            Equip professionals with dependable imaging and infrastructure — with honest guidance and responsive support.
          </p>
        </div>
      </section>

      <section className="border-t border-slate-200 px-6 py-16 md:px-10 md:py-20" style={{ backgroundColor: soft }}>
        <div className="mx-auto max-w-7xl">
          <h2 className="text-center text-2xl font-bold md:text-3xl">Our values</h2>
          <p className="mx-auto mt-3 max-w-xl text-center text-sm" style={{ color: muted }}>
            How we work with customers and partners, every day.
          </p>
          <div className="mt-12 grid gap-10 md:grid-cols-3 md:gap-8">
            {[
              {
                n: '01',
                title: 'Integrity',
                body: 'Accurate specs, transparent lead times, and no surprises at checkout.',
              },
              {
                n: '02',
                title: 'Service',
                body: 'Human support for product selection, warranty questions, and project planning.',
              },
              {
                n: '03',
                title: 'Innovation',
                body: 'We track sensor, codec, and network evolution so your investment stays relevant.',
              },
            ].map((v) => (
              <div key={v.n} className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm transition hover:shadow-md">
                <span className="text-3xl font-bold" style={{ color: `${primary}33` }}>
                  {v.n}
                </span>
                <h3 className="mt-3 text-lg font-semibold text-slate-900">{v.title}</h3>
                <p className="mt-3 text-sm leading-relaxed" style={{ color: muted }}>
                  {v.body}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="border-t border-slate-200 px-6 py-16 md:px-10 md:py-20">
        <div
          id="support"
          className="mx-auto max-w-3xl rounded-2xl border border-slate-200 bg-slate-50 px-8 py-12 text-center md:px-14 md:py-14"
        >
          <h2 className="text-2xl font-bold md:text-3xl">Ready to equip your next project?</h2>
          <p className="mx-auto mt-4 max-w-lg text-sm leading-relaxed" style={{ color: muted }}>
            Browse the store or reach our team for volume pricing, site surveys, and integration support.
          </p>
          <div className="mt-10 flex flex-col justify-center gap-4 sm:flex-row sm:gap-5">
            <Link
              to="/catalog"
              className="inline-flex items-center justify-center rounded-lg px-8 py-3.5 text-sm font-semibold text-white transition hover:opacity-95"
              style={{ backgroundColor: primary }}
            >
              View collections
            </Link>
            <Link
              to="/support"
              className="inline-flex items-center justify-center rounded-lg border border-slate-300 bg-white px-8 py-3.5 text-sm font-semibold text-slate-800 transition hover:bg-slate-50"
            >
              Support center
            </Link>
          </div>
        </div>
      </section>

      <footer className="border-t border-slate-200 px-6 py-10 md:px-10" style={{ backgroundColor: bg }}>
        <nav className="flex flex-wrap justify-center gap-x-6 gap-y-2">
          {['About', 'Support', 'Catalog', 'Register'].map((label) => (
            <Link
              key={label}
              to={label === 'About' ? '/about' : label === 'Support' ? '/support' : label === 'Catalog' ? '/catalog' : '/register'}
              className="text-[10px] font-semibold uppercase tracking-[0.15em] text-slate-500 underline decoration-slate-300 underline-offset-4 transition hover:text-slate-800"
            >
              {label}
            </Link>
          ))}
        </nav>
        <p className="mt-6 text-center text-[11px] font-medium text-slate-500">
          © {new Date().getFullYear()} SecurLed Engineering — precision security standards applied.
        </p>
      </footer>
    </div>
  )
}
