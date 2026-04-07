const BRANDS = ['SONY', 'CANON', 'NIKON', 'FUJIFILM', 'LEICA', 'LUMIX']

export default function BrandBar() {
  return (
    <section className="border-y border-white/[0.06] bg-black py-10 md:py-12">
      <div className="mx-auto max-w-7xl px-6 md:px-10">
        <p className="mb-8 text-center text-[10px] font-bold uppercase tracking-[0.35em] text-white/35">
          Trusted by professionals
        </p>
        <div className="flex flex-wrap items-center justify-center gap-x-10 gap-y-6 md:gap-x-14">
          {BRANDS.map((name) => (
            <span
              key={name}
              className="text-lg font-black tracking-[0.2em] text-white/25 md:text-xl"
              style={{ fontFamily: 'Inter, system-ui, sans-serif' }}
            >
              {name}
            </span>
          ))}
        </div>
      </div>
    </section>
  )
}
