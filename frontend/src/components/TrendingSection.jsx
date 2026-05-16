import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { fetchProducts } from '../api/products.js'
import { resolveProductImageSrcForRow } from '../lib/productImagePath.js'
import ProductImage from './ProductImage.jsx'
import { PL } from '../theme/precisionLens.js'

export default function TrendingSection() {
  const [items, setItems] = useState([])
  const [err, setErr] = useState(null)

  useEffect(() => {
    let c = false
    ;(async () => {
      try {
        const res = await fetchProducts({ paginate: false })
        if (!c) {
          const list = Array.isArray(res?.data) ? res.data : []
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
    <section className="px-6 py-16 md:px-10 md:py-24" style={{ backgroundColor: PL.cream }}>
      <div className="mx-auto max-w-7xl">
        <div className="mb-10 flex flex-wrap items-end justify-between gap-4">
          <div className="flex items-center gap-3">
            <span className="h-8 w-1 rounded-full" style={{ backgroundColor: PL.red }} aria-hidden />
            <h2 className="text-2xl font-bold tracking-tight md:text-3xl" style={{ color: PL.navy }}>
              Industrial surveillance
            </h2>
          </div>
          <Link
            to="/catalog"
            className="text-xs font-bold uppercase tracking-[0.2em] transition hover:opacity-80"
            style={{ color: PL.red }}
          >
            View flagship line →
          </Link>
        </div>

        {featured ? (
          <Link
            to={`/catalog/${featured._id || featured.id}`}
            className="group mb-10 block overflow-hidden rounded-lg border bg-white transition hover:shadow-md"
            style={{ borderColor: PL.border }}
          >
            <div className="grid md:grid-cols-2">
              <div className="relative aspect-[4/3] bg-[#0a0a0a] md:aspect-auto md:min-h-[320px]">
                <ProductImage
                  src={resolveProductImageSrcForRow(featured) || featured.image_url || featured.image}
                  alt={featured.name}
                  aspectClass="h-full min-h-[240px] w-full md:absolute md:inset-0"
                  imgClassName="transition duration-700 group-hover:scale-[1.03]"
                />
              </div>
              <div className="flex flex-col justify-center p-8 md:p-12">
                <p className="text-[10px] font-bold uppercase tracking-[0.25em]" style={{ color: PL.red }}>
                  Featured
                </p>
                <h3 className="mt-3 text-2xl font-bold tracking-tight md:text-3xl" style={{ color: PL.navy }}>
                  {featured.name}
                </h3>
                <p className="mt-4 line-clamp-3 text-sm leading-relaxed" style={{ color: PL.muted }}>
                  {featured.description}
                </p>
                <p className="mt-8 text-3xl font-bold tabular-nums" style={{ color: PL.navy }}>
                  ${Number(featured.price).toLocaleString('en-US', { maximumFractionDigits: 0 })}
                </p>
                <span
                  className="mt-6 inline-flex w-fit items-center rounded-md px-8 py-3 text-xs font-bold uppercase tracking-wider text-white"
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
              key={p._id || p.id}
              to={`/catalog/${p._id || p.id}`}
              className="group flex flex-col overflow-hidden rounded-lg border bg-white transition hover:shadow-md"
              style={{ borderColor: PL.border }}
            >
              <div className="relative aspect-[4/3] overflow-hidden bg-[#0a0a0a]">
                <ProductImage
                  src={resolveProductImageSrcForRow(p) || p.image_url || p.image}
                  alt={p.name}
                  aspectClass="h-full w-full"
                  imgClassName="transition duration-500 group-hover:scale-[1.04]"
                />
              </div>
              <div className="flex flex-1 flex-col p-5">
                <h4 className="text-sm font-bold uppercase tracking-wide" style={{ color: PL.navy }}>
                  {p.name}
                </h4>
                <p className="mt-3 text-lg font-bold tabular-nums" style={{ color: PL.red }}>
                  ${Number(p.price).toLocaleString('en-US', { maximumFractionDigits: 0 })}
                </p>
                <span
                  className="mt-auto inline-flex w-fit rounded-md px-4 py-2 text-[10px] font-bold uppercase tracking-wider text-white"
                  style={{ backgroundColor: PL.navy }}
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
