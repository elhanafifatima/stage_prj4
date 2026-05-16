import { PL } from '../theme/precisionLens.js'

const BRANDS = ['SECURLED ELITE', 'LUMIX SYSTEMS', 'VANGUARD LABS', 'THERMAL NODE', 'SENTINEL 4K']

export default function BrandBar() {
  return (
    <section className="border-y py-10 md:py-12" style={{ backgroundColor: PL.white, borderColor: PL.border }}>
      <div className="mx-auto max-w-7xl px-6 md:px-10">
        <p className="mb-8 text-center text-[10px] font-bold uppercase tracking-[0.3em]" style={{ color: PL.muted }}>
          Trusted partners &amp; integrators
        </p>
        <div className="flex flex-wrap items-center justify-center gap-x-10 gap-y-6 md:gap-x-14">
          {BRANDS.map((name) => (
            <span
              key={name}
              className="text-sm font-bold uppercase tracking-[0.15em] md:text-base"
              style={{ color: PL.muted, fontFamily: 'Inter, system-ui, sans-serif' }}
            >
              {name}
            </span>
          ))}
        </div>
      </div>
    </section>
  )
}
