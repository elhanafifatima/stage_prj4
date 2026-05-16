import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { fetchProduct } from '../api/products.js'
import ProductImage from '../components/ProductImage.jsx'
import { PRODUCT_IMAGE_DEBUG, resolveProductImageSrcForRow } from '../lib/productImagePath.js'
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
    <div className="overflow-hidden rounded-xl border bg-white" style={{ borderColor: PL.border }}>
      <button type="button" onClick={onToggle} className="flex w-full items-center justify-between px-5 py-4 text-left">
        <span className="text-xs font-bold uppercase tracking-[0.15em]" style={{ color: PL.navy }}>
          {title}
        </span>
        <span className="text-lg text-slate-400">{open ? '−' : '+'}</span>
      </button>
      {open ? (
        <div className="border-t px-5 py-4 text-sm" style={{ borderColor: PL.border, color: PL.muted }}>
          {children}
        </div>
      ) : null}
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
    <div className="min-h-screen pb-28 md:pb-12" style={{ backgroundColor: PL.cream, color: PL.navy }}>
      <div className="mx-auto max-w-6xl px-5 py-6 md:px-10 md:py-10">
        <nav className="text-[10px] font-bold uppercase tracking-[0.2em] text-slate-400">
          {breadcrumb.map((part, i) => (
            <span key={part}>
              {i > 0 ? <span className="mx-2 text-slate-300">/</span> : null}
              {i < breadcrumb.length - 1 ? (
                <Link to="/catalog" className="hover:text-slate-600">
                  {part}
                </Link>
              ) : (
                <span className="text-slate-600">{part}</span>
              )}
            </span>
          ))}
        </nav>

        {loading ? (
          <div className="mt-8 grid gap-10 lg:grid-cols-2">
            <div className="aspect-square animate-pulse rounded-2xl bg-slate-200" />
            <div className="space-y-4">
              <div className="h-8 w-3/4 animate-pulse rounded bg-slate-200" />
              <div className="h-4 w-1/2 animate-pulse rounded bg-slate-100" />
            </div>
          </div>
        ) : null}

        {error ? (
          <p className="mt-10 text-sm text-red-700" role="alert">
            {error}
          </p>
        ) : null}

        {!loading && product ? (
          <>
            <div className="mt-8 grid gap-10 lg:grid-cols-2 lg:items-start">
              <article className="overflow-hidden rounded-2xl border bg-white shadow-sm" style={{ borderColor: PL.border }}>
                <ProductImage
                  src={resolveProductImageSrcForRow(product) || product.image_url || product.image}
                  alt={product.name}
                  aspectClass="aspect-square w-full"
                  imgClassName="rounded-2xl"
                  debugRow={PRODUCT_IMAGE_DEBUG ? product : null}
                  debugContext="ProductDetail"
                />
              </article>

              <div className="flex flex-col gap-5">
                <div
                  className="inline-flex w-fit items-center gap-2 rounded-full border px-3 py-1.5 text-[10px] font-bold uppercase tracking-wider"
                  style={{ borderColor: PL.border, color: PL.muted }}
                >
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" aria-hidden />
                  In stock ({product.stock_quantity ?? 0} units)
                </div>

                <h1 className="text-3xl font-bold uppercase leading-tight tracking-tight md:text-4xl" style={{ color: PL.navy }}>
                  {product.name}
                </h1>
                <p className="text-xs font-bold uppercase tracking-[0.2em] text-slate-500">
                  {product.spec_line || product.category || 'Professional optical system'}
                </p>
                <p className="text-3xl font-bold tabular-nums md:text-4xl" style={{ color: PL.red }}>
                  ${Number(product.price).toFixed(2)}
                </p>
                <p className="text-sm leading-relaxed" style={{ color: PL.muted }}>
                  {product.description}
                </p>

                <div className="flex flex-col gap-3 pt-2">
                  <button
                    type="button"
                    onClick={addToCart}
                    className="flex w-full items-center justify-center rounded-xl py-4 text-xs font-bold uppercase tracking-[0.2em] text-white transition hover:opacity-95"
                    style={{ backgroundColor: PL.red }}
                  >
                    <IconCartBtn />
                    Add to cart
                  </button>
                  <button
                    type="button"
                    className="w-full rounded-xl border bg-transparent py-4 text-xs font-bold uppercase tracking-[0.2em] transition hover:bg-slate-50"
                    style={{ borderColor: PL.border, color: PL.navy }}
                  >
                    Reserve for pick-up
                  </button>
                </div>

                <div className="mt-6 grid grid-cols-2 gap-3">
                  {[
                    ['Sensor', product.spec_detail?.slice(0, 40) || 'Full-frame CMOS'],
                    ['Mount', product.brand || 'SecurLed mount'],
                    ['SKU', product.sku],
                    ['Rating', product.rating != null ? `${product.rating} / 5` : '—'],
                  ].map(([k, v]) => (
                    <div key={k} className="rounded-xl border bg-slate-50 p-4" style={{ borderColor: PL.border }}>
                      <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">{k}</p>
                      <p className="mt-1 text-sm font-semibold" style={{ color: PL.navy }}>
                        {v}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <section
              className="relative mt-16 overflow-hidden rounded-2xl border px-5 py-10 md:px-10"
              style={{ borderColor: PL.border, backgroundColor: PL.white }}
            >
              <p className="pointer-events-none absolute left-4 top-4 text-5xl font-bold uppercase leading-none text-slate-100 md:text-7xl">
                Technical
              </p>
              <h2 className="relative text-xl font-bold uppercase tracking-tight" style={{ color: PL.navy }}>
                Specifications
              </h2>
              <div className="relative mt-6 space-y-3">
                <Accordion title="Imaging & sensor" open={accOpen === 0} onToggle={() => setAccOpen((x) => (x === 0 ? -1 : 0))}>
                  <dl className="space-y-2">
                    <div className="flex justify-between gap-4 border-b py-2" style={{ borderColor: PL.border }}>
                      <dt className="text-xs uppercase" style={{ color: PL.red }}>
                        Description
                      </dt>
                      <dd className="max-w-[60%] text-right" style={{ color: PL.muted }}>
                        {product.description}
                      </dd>
                    </div>
                    <div className="flex justify-between gap-4 border-b py-2" style={{ borderColor: PL.border }}>
                      <dt className="text-xs uppercase text-slate-400">Spec detail</dt>
                      <dd className="max-w-[60%] text-right" style={{ color: PL.muted }}>
                        {product.spec_detail || '—'}
                      </dd>
                    </div>
                  </dl>
                </Accordion>
                <Accordion title="Logistics" open={accOpen === 1} onToggle={() => setAccOpen((x) => (x === 1 ? -1 : 1))}>
                  <p>
                    Warehouse {product.warehouse || '—'} · Row {product.warehouse_row || '—'} · Section{' '}
                    {product.warehouse_section || '—'}
                  </p>
                </Accordion>
              </div>
            </section>

            <section
              className="relative mt-12 overflow-hidden rounded-2xl border px-6 py-10 text-center md:py-14"
              style={{ backgroundColor: PL.peach, borderColor: PL.border }}
            >
              <div className="relative">
                <h3 className="text-lg font-bold uppercase tracking-tight md:text-xl" style={{ color: PL.navy }}>
                  Complete the kit
                </h3>
                <Link
                  to="/catalog?cat=cine_lenses"
                  className="mt-5 inline-flex rounded-xl border-2 px-8 py-3 text-xs font-bold uppercase tracking-[0.2em] transition hover:bg-white/50"
                  style={{ borderColor: PL.navy, color: PL.navy }}
                >
                  Browse lenses
                </Link>
              </div>
            </section>

            <div className="mt-10 text-center md:text-left">
              <Link to="/catalog" className="text-xs font-bold uppercase tracking-wider text-slate-500 hover:text-slate-800">
                ← Back to catalog
              </Link>
            </div>
          </>
        ) : null}
      </div>
    </div>
  )
}
