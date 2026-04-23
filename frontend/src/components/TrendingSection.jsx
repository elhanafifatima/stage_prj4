import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { fetchProducts } from '../api/products.js'
import ProductImage from './ProductImage.jsx'
import { PL } from '../theme/precisionLens.js'

export default function TrendingSection() {
  const [items, setItems] = useState([])
  const [err, setErr] = useState(null)

  useEffect(() => {
    let c = false
    ;(async () => {
      try {
        const data = await fetchProducts()
        if (!c) {
          const list = Array.isArray(data) ? data : []
          const sorted = [...list].sort((a, b) => (Number(b.rating) || 0) - (Number(a.rating) || 0))
          setItems(sorted.slice(0, 6))
        }
      } catch (e) {
        if (!c) {
          setErr(e.message)
        }
      }
    })()
    return () => {
      c = true
    }
  }, [])

  if (err || items.length === 0) {
    return null
  }

  const [featured, ...rest] = items

  return (
    <section className="bg-black px-6 py-16 md:px-10 md:py-24">
      <div className="mx-auto max-w-7xl">
        <div className="mb-10 flex flex-wrap items-end justify-between gap-4">
          <h2 className="text-2xl font-black uppercase tracking-tight text-white md:text-3xl">Trending now</h2>
          <Link
            to="/catalog"
            className="text-xs font-bold uppercase tracking-[0.2em] transition hover:brightness-125"
            style={{ color: PL.red }}
          >
            Shop all new arrivals
          </Link>
        </div>

        {featured ? (
          <Link
            to={`/catalog/${featured.id}`}
            className="group mb-10 block overflow-hidden rounded-xl border border-white/[0.08] bg-[#121212] transition hover:border-white/[0.12]"
          >
            <div className="grid md:grid-cols-2">
              <div className="relative aspect-[4/3] md:aspect-auto md:min-h-[320px]">
                <ProductImage
                  src={featured.image_url || featured.image}
                  alt={featured.name}
                  aspectClass="h-full min-h-[240px] w-full md:absolute md:inset-0"
                  imgClassName="transition duration-700 group-hover:scale-[1.03]"
                />
              </div>
              <div className="flex flex-col justify-center p-8 md:p-12">
                <p className="text-[10px] font-bold uppercase tracking-[0.25em] text-white/40">Featured</p>
                <h3 className="mt-3 text-2xl font-bold uppercase tracking-tight text-white md:text-3xl">
                  {featured.name}
                </h3>
                <p className="mt-4 line-clamp-3 text-sm leading-relaxed text-white/55">{featured.description}</p>
                <p className="mt-8 text-3xl font-bold tabular-nums text-white">
                  ${Number(featured.price).toLocaleString('en-US', { maximumFractionDigits: 0 })}
                </p>
                <span
                  className="mt-6 inline-flex w-fit items-center px-8 py-3 text-xs font-bold uppercase tracking-wider text-white"
                  style={{ backgroundColor: PL.red }}
                >
                  View product
                </span>
              </div>
            </div>
          </Link>
        ) : null}

        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {rest.map((p) => (
            <Link
              key={p.id}
              to={`/catalog/${p.id}`}
              className="group flex flex-col overflow-hidden rounded-xl border border-white/[0.06] bg-[#121212] transition hover:border-white/10"
            >
              <div className="relative aspect-[4/3] overflow-hidden bg-[#0a0a0a]">
                <ProductImage
                  src={p.image_url || p.image}
                  alt={p.name}
                  aspectClass="h-full w-full"
                  imgClassName="transition duration-500 group-hover:scale-[1.04]"
                />
              </div>
              <div className="flex flex-1 flex-col p-5">
                <h4 className="text-sm font-bold uppercase tracking-wide text-white">{p.name}</h4>
                <p className="mt-3 text-lg font-bold tabular-nums" style={{ color: PL.red }}>
                  ${Number(p.price).toLocaleString('en-US', { maximumFractionDigits: 0 })}
                </p>
                <span
                  className="mt-auto inline-flex w-fit px-4 py-2 text-[10px] font-bold uppercase tracking-wider text-white opacity-90 transition group-hover:opacity-100"
                  style={{ backgroundColor: PL.red }}
                >
                  Shop
                </span>
              </div>
            </Link>
          ))}
        </div>
      </div>
    </section>
  )
}
