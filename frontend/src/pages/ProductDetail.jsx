import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { fetchProduct } from '../api/products.js'
import ProductImage from '../components/ProductImage.jsx'
import { useCart } from '../context/CartContext.jsx'
import { useToast } from '../context/ToastContext.jsx'
import { PL } from '../theme/precisionLens.js'

const CAT_LABELS = {
  surveillance_cameras: 'Surveillance',
  cine_lenses: 'Cine lenses',
  sensor_modules: 'Sensors',
  accessories: 'Accessories',
}

function IconCartBtn() {
  return (
    <svg className="mr-2 h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M2 4h2l1.2 9h11.6L18 9H6.4M9 21a1 1 0 1 0 0-2 1 1 0 0 0 0 2Zm7 0a1 1 0 1 0 0-2 1 1 0 0 0 0 2Z"
      />
    </svg>
  )
}

function Accordion({ title, children, open, onToggle }) {
  return (
    <div className="overflow-hidden rounded-xl border border-white/[0.08] bg-[#161616]">
      <button
        type="button"
        onClick={onToggle}
        className="flex w-full items-center justify-between px-5 py-4 text-left"
      >
        <span className="text-xs font-black uppercase tracking-[0.15em] text-white">{title}</span>
        <span className="text-lg text-white/50">{open ? '−' : '+'}</span>
      </button>
      {open ? <div className="border-t border-white/[0.06] px-5 py-4 text-sm text-white/70">{children}</div> : null}
    </div>
  )
}

export default function ProductDetail() {
  const { productId } = useParams()
  const { add } = useCart()
  const { showToast } = useToast()
  const [product, setProduct] = useState(null)
  const [error, setError] = useState(null)
  const [loading, setLoading] = useState(true)
  const [accOpen, setAccOpen] = useState(0)

  useEffect(() => {
    let c = false
    ;(async () => {
      setLoading(true)
      setError(null)
      try {
        const p = await fetchProduct(productId)
        if (!c) {
          setProduct(p)
        }
      } catch (e) {
        if (!c) {
          setError(e?.message || 'Failed to load product')
        }
      } finally {
        if (!c) {
          setLoading(false)
        }
      }
    })()
    return () => {
      c = true
    }
  }, [productId])

  const addToCart = useCallback(() => {
    if (!product) {
      return
    }
    add(product)
    showToast(`${product.name} added to basket`)
  }, [add, product, showToast])

  const breadcrumb = useMemo(() => {
    if (!product) {
      return []
    }
    const cat = product.catalog_category
    const seg = cat && CAT_LABELS[cat] ? CAT_LABELS[cat] : product.category || 'Catalog'
    return ['Archive', seg, product.name]
  }, [product])

  return (
    <div className="min-h-screen bg-black pb-28 text-white md:pb-12">
      <div className="mx-auto max-w-6xl px-5 py-6 md:px-10 md:py-10">
        <nav className="text-[10px] font-bold uppercase tracking-[0.2em] text-white/40">
          {breadcrumb.map((part, i) => (
            <span key={part}>
              {i > 0 ? <span className="mx-2 text-white/25">/</span> : null}
              {i < breadcrumb.length - 1 ? (
                <Link to="/catalog" className="hover:text-white/60">
                  {part}
                </Link>
              ) : (
                <span className="text-white/70">{part}</span>
              )}
            </span>
          ))}
        </nav>

        {loading ? (
          <div className="mt-8 grid gap-10 lg:grid-cols-2">
            <div className="aspect-square animate-pulse rounded-2xl bg-white/[0.06]" />
            <div className="space-y-4">
              <div className="h-8 w-3/4 animate-pulse rounded bg-white/[0.08]" />
              <div className="h-4 w-1/2 animate-pulse rounded bg-white/[0.06]" />
            </div>
          </div>
        ) : null}

        {error ? (
          <p className="mt-10 text-sm text-red-400" role="alert">
            {error}
          </p>
        ) : null}

        {!loading && product ? (
          <>
            <div className="mt-8 grid gap-10 lg:grid-cols-2 lg:items-start">
              <article className="overflow-hidden rounded-2xl border border-white/[0.08] bg-[#121212]">
                <ProductImage
                  src={product.image_url || product.image}
                  alt={product.name}
                  aspectClass="aspect-square w-full"
                  imgClassName="rounded-2xl"
                />
              </article>

              <div className="flex flex-col gap-5">
                <div
                  className="inline-flex w-fit items-center gap-2 rounded-full border border-white/10 px-3 py-1.5 text-[10px] font-black uppercase tracking-wider text-white/80"
                >
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" aria-hidden />
                  In stock ({product.stock_quantity ?? 0} units)
                </div>

                <h1 className="text-3xl font-black uppercase leading-tight tracking-tight md:text-4xl">
                  {product.name}
                </h1>
                <p className="text-xs font-bold uppercase tracking-[0.2em] text-white/45">
                  {product.spec_line || product.category || 'Professional optical system'}
                </p>
                <p className="text-3xl font-bold tabular-nums md:text-4xl">${Number(product.price).toFixed(2)}</p>
                <p className="text-sm leading-relaxed text-white/60">{product.description}</p>

                <div className="flex flex-col gap-3 pt-2">
                  <button
                    type="button"
                    onClick={addToCart}
                    className="flex w-full items-center justify-center rounded-xl py-4 text-xs font-black uppercase tracking-[0.2em] text-white transition hover:brightness-110"
                    style={{ backgroundColor: PL.red }}
                  >
                    <IconCartBtn />
                    Add to basket
                  </button>
                  <button
                    type="button"
                    className="w-full rounded-xl border border-white/25 bg-transparent py-4 text-xs font-black uppercase tracking-[0.2em] text-white transition hover:bg-white/5"
                  >
                    Reserve for pick-up
                  </button>
                </div>

                <div className="mt-6 grid grid-cols-2 gap-3">
                  {[
                    ['Sensor', product.spec_detail?.slice(0, 40) || 'Full-frame CMOS'],
                    ['Mount', product.brand || 'Precision mount'],
                    ['SKU', product.sku],
                    ['Rating', product.rating != null ? `${product.rating} / 5` : '—'],
                  ].map(([k, v]) => (
                    <div key={k} className="rounded-xl border border-white/[0.06] bg-[#141414] p-4">
                      <p className="text-[10px] font-bold uppercase tracking-wider text-white/40">{k}</p>
                      <p className="mt-1 text-sm font-bold text-white">{v}</p>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <section className="relative mt-16 overflow-hidden rounded-2xl border border-white/[0.06] bg-[#0d0d0d] px-5 py-10 md:px-10">
              <p className="pointer-events-none absolute left-4 top-4 text-5xl font-black uppercase leading-none text-white/[0.04] md:text-7xl">
                Technical
              </p>
              <h2 className="relative text-xl font-black uppercase tracking-tight text-white">Specifications</h2>
              <div className="relative mt-6 space-y-3">
                <Accordion
                  title="Imaging & sensor"
                  open={accOpen === 0}
                  onToggle={() => setAccOpen((x) => (x === 0 ? -1 : 0))}
                >
                  <dl className="space-y-2">
                    <div className="flex justify-between gap-4 border-b border-white/[0.05] py-2">
                      <dt className="text-xs uppercase text-red-500/90">Description</dt>
                      <dd className="max-w-[60%] text-right text-white/80">{product.description}</dd>
                    </div>
                    <div className="flex justify-between gap-4 border-b border-white/[0.05] py-2">
                      <dt className="text-xs uppercase text-white/40">Spec detail</dt>
                      <dd className="max-w-[60%] text-right text-white/80">{product.spec_detail || '—'}</dd>
                    </div>
                  </dl>
                </Accordion>
                <Accordion
                  title="Logistics"
                  open={accOpen === 1}
                  onToggle={() => setAccOpen((x) => (x === 1 ? -1 : 1))}
                >
                  <p className="text-white/65">
                    Warehouse {product.warehouse || '—'} · Row {product.warehouse_row || '—'} · Section{' '}
                    {product.warehouse_section || '—'}
                  </p>
                </Accordion>
              </div>
            </section>

            <section className="relative mt-12 overflow-hidden rounded-2xl border border-white/[0.08] bg-[#121212] px-6 py-10 text-center md:py-14">
              <div className="absolute inset-0 bg-gradient-to-t from-black/80 to-transparent" />
              <div className="relative">
                <h3 className="text-lg font-black uppercase tracking-tight text-white md:text-xl">Complete the kit</h3>
                <Link
                  to="/catalog?cat=cine_lenses"
                  className="mt-5 inline-flex rounded-xl border border-white/30 px-8 py-3 text-xs font-black uppercase tracking-[0.2em] text-white transition hover:bg-white/5"
                >
                  Browse lenses
                </Link>
              </div>
            </section>

            <div className="mt-10 text-center md:text-left">
              <Link to="/catalog" className="text-xs font-bold uppercase tracking-wider text-white/50 hover:text-white">
                ← Back to catalog
              </Link>
            </div>
          </>
        ) : null}
      </div>
    </div>
  )
}
