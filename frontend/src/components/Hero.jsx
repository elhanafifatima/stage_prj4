import { Link } from 'react-router-dom'
import { PL } from '../theme/precisionLens.js'

export default function Hero() {
  return (
    <section className="relative min-h-[88vh] overflow-hidden bg-black md:min-h-[92vh]">
      <div
        className="absolute inset-0 bg-cover bg-center bg-no-repeat"
        style={{
          backgroundImage: "url('/hero.png')",
        }}
      />
      <div className="absolute inset-0 bg-gradient-to-r from-black via-black/90 to-black/50" />
      <div className="absolute inset-0 bg-gradient-to-t from-black via-transparent to-black/40" />

      <div className="relative z-10 mx-auto flex min-h-[88vh] max-w-7xl flex-col justify-center px-6 pb-32 pt-24 md:min-h-[92vh] md:px-10 md:pb-24 md:pt-28 lg:px-16">
        <div className="max-w-2xl">
          <span
            className="mb-4 inline-block rounded-full px-4 py-1.5 text-[10px] font-black uppercase tracking-[0.35em] text-white"
            style={{ backgroundColor: PL.red }}
          >
            Coming soon
          </span>
          <h1 className="text-4xl font-black uppercase leading-[1.02] tracking-tight text-white md:text-6xl lg:text-7xl">
            The new <span className="op-glow-word">Z8</span>
          </h1>
          <p className="mt-6 max-w-lg text-sm leading-relaxed text-white/70 md:text-base">
            Flagship full-frame hybrid body — dual native ISO, blackout-free burst, and our fastest autofocus pipeline
            yet. Built for directors who shoot stills and motion on the same clock.
          </p>
          <div className="mt-10 flex flex-wrap gap-4">
            <Link
              to="/catalog"
              className="inline-flex items-center justify-center px-10 py-3.5 text-xs font-black uppercase tracking-[0.2em] text-white transition hover:brightness-110"
              style={{ backgroundColor: PL.red }}
            >
              Get the specs
            </Link>
            <button
              type="button"
              className="inline-flex items-center justify-center border border-white/90 bg-transparent px-10 py-3.5 text-xs font-black uppercase tracking-[0.2em] text-white transition hover:border-white hover:bg-white/5"
            >
              Watch film
            </button>
          </div>
        </div>

        <div className="pointer-events-none absolute bottom-36 right-6 hidden text-right md:right-10 lg:block lg:right-16">
          <p className="text-[10px] font-bold uppercase tracking-[0.3em] text-white/40">Lens system</p>
          <p className="mt-1 font-mono text-sm text-white/80">24mm — 600mm</p>
          <p className="mt-4 text-[10px] font-bold uppercase tracking-[0.3em] text-white/40">Mount</p>
          <p className="mt-1 font-mono text-sm" style={{ color: PL.red }}>
            Precision E / L
          </p>
        </div>
      </div>
    </section>
  )
}
