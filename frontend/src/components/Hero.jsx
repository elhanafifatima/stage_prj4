import { Link } from 'react-router-dom'
import { PL } from '../theme/precisionLens.js'

export default function Hero() {
  return (
    <section className="relative min-h-[78vh] overflow-hidden md:min-h-[85vh]" style={{ backgroundColor: PL.navyDeep }}>
      <div
        className="absolute inset-0 bg-cover bg-center bg-no-repeat opacity-90"
        style={{
          backgroundImage: "url('/hero.png')",
        }}
      />
      <div className="absolute inset-0 bg-gradient-to-r from-[#0A192F] via-[#0A192F]/92 to-[#0A192F]/55" />
      <div className="absolute inset-0 bg-gradient-to-t from-[#0A192F] via-transparent to-[#0A192F]/50" />

      <div className="relative z-10 mx-auto flex min-h-[78vh] max-w-7xl flex-col justify-center px-6 pb-28 pt-24 md:min-h-[85vh] md:px-10 md:pb-20 md:pt-28 lg:px-16">
        <div className="max-w-2xl">
          <span
            className="mb-5 inline-block text-[10px] font-bold uppercase tracking-[0.35em]"
            style={{ color: PL.red }}
          >
            Precision security standards applied
          </span>
          <h1 className="text-4xl font-extrabold uppercase leading-[1.05] tracking-tight text-white md:text-6xl lg:text-7xl">
            Defense
            <br />
            through
            <br />
            <span style={{ color: PL.red }}>precision.</span>
          </h1>
          <p className="mt-6 max-w-lg text-sm leading-relaxed text-white/85 md:text-base">
            Engineered for absolute reliability. Industrial-grade imaging and surveillance optics for teams who treat
            visual security as infrastructure.
          </p>
          <div className="mt-10 flex flex-wrap gap-4">
            <Link
              to="/catalog"
              className="inline-flex items-center justify-center rounded-md px-10 py-3.5 text-xs font-bold uppercase tracking-[0.18em] text-white transition hover:opacity-95"
              style={{ backgroundColor: PL.red }}
            >
              Explore systems
            </Link>
            <Link
              to="/about"
              className="inline-flex items-center justify-center rounded-md border-2 border-white/90 bg-transparent px-10 py-3.5 text-xs font-bold uppercase tracking-[0.18em] text-white transition hover:bg-white/10"
            >
              Technical library
            </Link>
          </div>
        </div>

        <div className="pointer-events-none absolute bottom-28 right-6 hidden text-right md:right-10 lg:block lg:right-16">
          <p className="text-[10px] font-semibold uppercase tracking-[0.28em] text-white/50">Optical standard</p>
          <p className="mt-1 font-mono text-sm text-white/80">4K UHD — 60FPS</p>
          <p className="mt-4 text-[10px] font-semibold uppercase tracking-[0.28em] text-white/50">Industrial grade</p>
          <p className="mt-1 font-mono text-sm" style={{ color: PL.red }}>
            OC.98 certified stack
          </p>
        </div>
      </div>
    </section>
  )
}
