import { useMemo } from 'react'
import { Link } from 'react-router-dom'
import ProductImage from './ProductImage.jsx'
import { PL } from '../theme/precisionLens.js'

const accent = PL.red

function TileIcon({ type }) {
  if (type === 'sensor') {
    return (
      <svg className="h-10 w-10" style={{ color: accent }} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1">
        <path strokeLinecap="round" strokeLinejoin="round" d="M12 2v4M12 14v4M4.93 6.93l2.83 2.83m8.48 8.48 2.83 2.83M2 12h4m12 0h4M6.93 19.07l2.83-2.83m8.48-8.48 2.83-2.83" />
        <circle cx="12" cy="12" r="3" />
      </svg>
    )
  }
  if (type === 'cloud') {
    return (
      <svg className="h-10 w-10" style={{ color: accent }} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1">
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          d="M3 15a4 4 0 0 0 4 4h9a4 4 0 1 0 0-8 6 6 0 1 0-11-3.5A4 4 0 0 0 3 15Z"
        />
      </svg>
    )
  }
  return (
    <svg className="h-10 w-10" style={{ color: accent }} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1">
      <path strokeLinecap="round" strokeLinejoin="round" d="M12 3v4m0 10v4M4.2 7.8l2.9 2.9m9.8 9.8 2.9 2.9M3 12h4m10 0h4M7.8 19.8l2.9-2.9m9.8-9.8 2.9-2.9" />
      <circle cx="12" cy="12" r="3" />
    </svg>
  )
}

export default function PrecisionMonitoring({ products }) {
  const main = useMemo(() => products.find((p) => p.section === 'monitoring_main'), [products])
  const secondary = useMemo(() => products.find((p) => p.section === 'monitoring_secondary'), [products])
  const tiles = useMemo(() => products.filter((p) => p.section === 'monitoring_tile'), [products])

  if (!main) {
    return null
  }

  return (
    <section className="border-t border-white/5 bg-black px-6 py-20 md:px-12 lg:px-16">
      <div className="mx-auto max-w-7xl">
        <div className="mb-10 flex flex-wrap items-end justify-between gap-4">
          <h2 className="text-2xl font-black uppercase tracking-tight text-white md:text-3xl">Surveillance &amp; sensors</h2>
          <a href="#essential" className="text-xs font-bold uppercase tracking-wider hover:underline" style={{ color: accent }}>
            View all systems &gt;
          </a>
        </div>

        <div className="grid grid-cols-1 gap-4 lg:grid-cols-3 lg:gap-5">
          <article className="group relative overflow-hidden rounded-xl border border-white/[0.06] bg-[#121212] lg:col-span-2 lg:min-h-[420px]">
            <Link
              to={`/catalog/${main.id}`}
              className="block h-56 overflow-hidden lg:absolute lg:inset-0 lg:h-full"
            >
              <ProductImage
                src={main.image_url || main.image}
                alt={main.name}
                className="h-full w-full lg:absolute lg:inset-0"
                aspectClass="h-56 w-full lg:h-full"
                imgClassName="transition duration-500 group-hover:scale-[1.02]"
              />
            </Link>
            <div className="relative flex flex-col justify-end bg-gradient-to-t from-black via-black/80 to-transparent p-6 lg:absolute lg:inset-0 lg:bg-gradient-to-r lg:from-black lg:via-black/70 lg:to-transparent lg:p-10">
              {main.badge ? (
                <span
                  className="mb-3 inline-block w-fit rounded-sm px-2 py-1 text-[10px] font-black uppercase tracking-wider text-white"
                  style={{ backgroundColor: 'rgba(220,38,38,0.2)', color: accent }}
                >
                  {main.badge}
                </span>
              ) : null}
              <h3 className="text-2xl font-semibold text-white">{main.name}</h3>
              <p className="mt-2 max-w-md text-sm text-white/65">{main.description}</p>
              <button
                type="button"
                className="mt-6 w-fit border border-white/40 px-5 py-2 text-xs font-semibold uppercase tracking-wider text-white transition hover:border-white hover:bg-white hover:text-black"
              >
                Configure
              </button>
            </div>
          </article>

          <div className="flex flex-col gap-4">
            {secondary ? (
              <article className="flex flex-1 overflow-hidden rounded-xl border border-white/[0.06] bg-[#121212]">
                <Link
                  to={`/catalog/${secondary.id}`}
                  className="relative h-36 w-2/5 shrink-0 overflow-hidden sm:h-auto sm:min-h-[180px]"
                >
                  <ProductImage
                    src={secondary.image_url || secondary.image}
                    alt={secondary.name}
                    aspectClass="h-full min-h-[9rem] w-full sm:min-h-[180px]"
                    imgClassName="transition duration-500 hover:scale-[1.03]"
                  />
                </Link>
                <div className="flex flex-1 flex-col justify-center p-5">
                  <h3 className="text-lg font-semibold text-white">{secondary.name}</h3>
                  <p className="mt-1 line-clamp-2 text-xs text-white/55">{secondary.description}</p>
                  <p className="mt-4 text-lg font-bold tabular-nums" style={{ color: accent }}>
                    ${secondary.price.toLocaleString('en-US', { minimumFractionDigits: 0 })}
                  </p>
                </div>
              </article>
            ) : null}

            <div className="grid grid-cols-2 gap-4">
              {tiles.map((t) => (
                <article
                  key={t.id}
                  className="flex flex-col items-center justify-center rounded-xl border border-white/[0.05] bg-[#121212] px-4 py-8 text-center"
                >
                  <TileIcon type={t.icon} />
                  <h4 className="mt-4 text-sm font-semibold text-white">{t.name}</h4>
                </article>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
