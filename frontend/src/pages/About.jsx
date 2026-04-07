import { useEffect } from 'react'
import { Link, useLocation } from 'react-router-dom'

import { PL } from '../theme/precisionLens.js'

const cyan = PL.red
const muted = '#94A3B8'

function IconMicroscope() {
  return (
    <svg className="h-8 w-8" style={{ color: cyan }} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.25">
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
    <div className="min-h-screen bg-[#050505] font-[Inter,system-ui,sans-serif] text-white">
      {/* Hero */}
      <section className="relative min-h-[88vh] overflow-hidden">
        <div className="absolute inset-0 bg-cover bg-center" style={{ backgroundImage: "url('/about-hero.png')" }} />
        <div className="absolute inset-0 bg-gradient-to-r from-black via-black/75 to-black/30" />
        <div className="absolute inset-0 bg-gradient-to-t from-black via-transparent to-black/50" />
        <div className="relative z-10 mx-auto flex min-h-[88vh] max-w-7xl flex-col justify-center px-6 pb-24 pt-32 md:px-10 lg:px-16">
          <p className="text-xs font-semibold uppercase tracking-[0.35em]" style={{ color: cyan }}>
            Defined by clarity
          </p>
          <h1 className="mt-5 max-w-3xl text-5xl font-bold leading-[1.05] tracking-tight md:text-6xl lg:text-7xl">
            <span className="text-white">Engineering</span>
            <br />
            <span style={{ color: cyan }}>Perfection.</span>
          </h1>
          <p className="mt-8 max-w-xl text-base leading-relaxed text-white/75 md:text-lg">
            We craft the interface between human vision and the digital frontier — where photons become data, and data
            becomes truth.
          </p>
        </div>
      </section>

      {/* Origin */}
      <section className="border-t border-white/[0.06] px-6 py-20 md:px-10 lg:py-28">
        <div className="mx-auto grid max-w-7xl gap-10 lg:grid-cols-2 lg:gap-16 lg:items-center">
          <div className="rounded-2xl border border-white/[0.06] bg-[#121212] p-8 md:p-12">
            <h2 className="text-2xl font-bold tracking-tight text-white md:text-3xl">The Origin of Precision</h2>
            <p className="mt-6 leading-relaxed text-white/65">
              VisionSecur began in a small optics lab where a handful of engineers refused to accept compromise between
              resolution and reliability. What started as custom cinema glass for a single production house grew into a
              global standard for professionals who measure success in line pairs and microns.
            </p>
            <p className="mt-4 leading-relaxed text-white/65">
              Today, our coatings, housings, and sensor integrations ship to studios, observatories, and critical
              infrastructure worldwide — each unit traceable to the same obsessive tolerances we held on day one.
            </p>
          </div>
          <div
            className="min-h-[320px] rounded-2xl bg-cover bg-center lg:min-h-[420px]"
            style={{
              backgroundImage:
                'url(https://images.unsplash.com/photo-1581092160562-40aa08f7880a?w=1200&q=80)',
            }}
          />
        </div>
      </section>

      {/* Molecular coating */}
      <section className="border-t border-white/[0.06] px-6 py-20 md:px-10 lg:py-28">
        <div className="mx-auto grid max-w-7xl gap-12 lg:grid-cols-2 lg:items-start lg:gap-16">
          <div className="max-w-md">
            <IconMicroscope />
            <h2 className="mt-6 text-2xl font-bold tracking-tight md:text-3xl">Molecular Coating</h2>
            <p className="mt-5 leading-relaxed text-white/65">
              Our multi-layer vapor deposition process applies sub-wavelength films that suppress flare without stealing
              micro-contrast. Every batch is interferometrically verified before it ever sees an assembly line.
            </p>
          </div>
          <div className="relative min-h-[480px] overflow-hidden rounded-2xl bg-neutral-900 lg:min-h-[560px]">
            <div
              className="absolute inset-0 bg-cover bg-center"
              style={{
                backgroundImage:
                  'url(https://images.unsplash.com/photo-1492691527719-9d1e07e534b4?w=1000&q=80)',
              }}
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black via-black/20 to-transparent" />
            <p className="absolute bottom-0 left-0 right-0 p-8 text-lg italic leading-relaxed text-white/95 md:p-10 md:text-xl">
              &ldquo;The lens is the soul of the image.&rdquo;
            </p>
          </div>
        </div>
      </section>

      {/* Mission */}
      <section className="border-t border-white/[0.06] px-6 py-24 md:px-10 md:py-32">
        <div className="mx-auto max-w-4xl text-center">
          <p className="text-xs font-semibold uppercase tracking-[0.35em]" style={{ color: cyan }}>
            A vision realized
          </p>
          <p className="mt-8 text-2xl font-bold leading-snug text-white md:text-3xl lg:text-[2rem] lg:leading-tight">
            To empower the world&apos;s visionaries with uncompromising optical fidelity through relentless engineering and
            aesthetic mastery.
          </p>
        </div>
      </section>

      {/* Core values */}
      <section className="border-t border-white/[0.06] px-6 py-20 md:px-10 lg:py-28">
        <div className="mx-auto max-w-7xl">
          <h2 className="text-center text-2xl font-bold md:text-3xl">Our Core Values</h2>
          <p className="mx-auto mt-3 max-w-xl text-center text-sm" style={{ color: muted }}>
            Principles etched into every surface we polish and every line of firmware we ship.
          </p>
          <div className="mt-16 grid gap-12 md:grid-cols-3 md:gap-8">
            {[
              {
                n: '01',
                title: 'Absolute Integrity',
                body: 'We specify real MTF curves, real transmission data, and real thermal envelopes — then we build to them with materials chosen for decades, not quarters.',
              },
              {
                n: '02',
                title: 'User-Centric Design',
                body: 'Balance, tactile feedback, and silent operation matter as much as resolving power. Tools should disappear into the creator\'s hands.',
              },
              {
                n: '03',
                title: 'Future Ready',
                body: 'Modular mounts, field-upgradable electronics, and open telemetry hooks ensure your investment evolves as sensors and codecs do.',
              },
            ].map((v) => (
              <div key={v.n} className="relative pt-4">
                <span
                  className="pointer-events-none absolute -top-2 left-0 text-7xl font-bold leading-none md:text-8xl"
                  style={{ color: `${cyan}22` }}
                >
                  {v.n}
                </span>
                <h3 className="relative text-lg font-semibold text-white">{v.title}</h3>
                <p className="relative mt-4 text-sm leading-relaxed text-white/60">{v.body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Team */}
      <section className="border-t border-white/[0.06] px-6 py-20 md:px-10 lg:py-28">
        <div className="mx-auto grid max-w-7xl gap-12 lg:grid-cols-2 lg:items-center lg:gap-16">
          <div>
            <h2 className="text-2xl font-bold tracking-tight md:text-4xl">The Minds Behind the Glass</h2>
            <p className="mt-6 leading-relaxed text-white/65">
              Physicists, glass-smiths, and imaging scientists collaborate under one roof — iterating from raw melt to
              final calibration. No silos, no black boxes: just transparent engineering for people who see for a living.
            </p>
            <Link
              to="/register"
              className="mt-10 inline-flex items-center justify-center rounded-lg px-8 py-3.5 text-sm font-bold uppercase tracking-wider text-black transition hover:brightness-110"
              style={{ backgroundColor: cyan }}
            >
              Join the collective
            </Link>
          </div>
          <div className="grid grid-cols-2 gap-3 sm:gap-4">
            {[
              'https://images.unsplash.com/photo-1560250097-0b93528c311a?w=400&h=400&fit=crop&q=80',
              'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=400&h=400&fit=crop&q=80',
              'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=400&h=400&fit=crop&q=80',
              'https://images.unsplash.com/photo-1580489944761-15a19d654956?w=400&h=400&fit=crop&q=80',
            ].map((src, i) => (
              <div key={i} className="aspect-square overflow-hidden rounded-lg bg-neutral-800">
                <img src={src} alt="Team member" className="h-full w-full object-cover grayscale" loading="lazy" />
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="border-t border-white/[0.06] px-6 py-20 md:px-10 lg:py-28">
        <div
          className="mx-auto max-w-3xl rounded-2xl border border-white/[0.08] bg-[#121212] px-8 py-12 text-center md:px-14 md:py-14"
          id="support"
        >
          <h2 className="text-2xl font-bold md:text-3xl">See what you&apos;ve been missing.</h2>
          <p className="mx-auto mt-4 max-w-lg text-sm leading-relaxed text-white/55">
            Explore our latest lineup of lenses, cinema bodies, and field-hardened sensors — engineered for the moments
            that cannot be reshot.
          </p>
          <div className="mt-10 flex flex-col justify-center gap-4 sm:flex-row sm:gap-5">
            <Link
              to="/catalog"
              className="inline-flex items-center justify-center rounded-lg px-8 py-3.5 text-sm font-bold uppercase tracking-wider text-black transition hover:brightness-110"
              style={{ backgroundColor: cyan }}
            >
              View collections
            </Link>
            <Link
              to="/#essential"
              className="inline-flex items-center justify-center rounded-lg border border-white/20 bg-transparent px-8 py-3.5 text-sm font-bold uppercase tracking-wider text-white transition hover:border-white/40"
            >
              Technical specs
            </Link>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-white/[0.06] px-6 py-12 md:px-10">
        <nav className="flex flex-wrap justify-center gap-x-6 gap-y-2">
          {['About Us', 'Contact Us', 'Privacy Policy', 'Terms of Service', 'Support', 'Returns'].map((label) => (
            <Link
              key={label}
              to={label === 'About Us' ? '/about' : '#'}
              className="text-[10px] font-semibold uppercase tracking-[0.15em] text-white/45 underline decoration-white/20 underline-offset-4 transition hover:text-white/70"
            >
              {label}
            </Link>
          ))}
        </nav>
        <p className="mt-6 text-center text-[9px] font-medium uppercase tracking-[0.12em] text-white/35">
          © 2024 VisionSecur Digital Systems. All rights reserved.
        </p>
      </footer>
    </div>
  )
}
