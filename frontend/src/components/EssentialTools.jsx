import { Link } from 'react-router-dom'
import { resolveProductImageSrcForRow } from '../lib/productImagePath.js'
import ProductImage from './ProductImage.jsx'
import { PL } from '../theme/precisionLens.js'
import { useCart } from '../context/CartContext.jsx'
import { useClientAccount } from '../context/ClientAccountContext.jsx'
import { useToast } from '../context/ToastContext.jsx'

function formatPrice(n) {
  return n.toLocaleString('en-US', { style: 'currency', currency: 'USD' })
}

export default function EssentialTools({ products }) {
  const { add } = useCart()
  const { recordProductView } = useClientAccount()
  const { showToast } = useToast()

  if (!products.length) {
    return null
  }

  return (
    <section id="essential" className="border-t px-6 py-20 md:px-12 lg:px-16" style={{ backgroundColor: PL.cream, borderColor: PL.border }}>
      <div className="mx-auto max-w-7xl">
        <h2 className="mb-12 text-2xl font-bold tracking-tight md:text-3xl" style={{ color: PL.navy }}>
          Essential equipment
        </h2>

        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {products.map((p) => (
            <article
              key={p._id || p.id}
              className="group flex flex-col overflow-hidden rounded-lg border bg-white transition hover:-translate-y-0.5 hover:shadow-lg"
              style={{ borderColor: PL.border }}
            >
              <Link to={`/catalog/${p._id || p.id}`} className="block overflow-hidden bg-[#0a0a0a]" onClick={() => recordProductView(p)}>
                <ProductImage
                  src={resolveProductImageSrcForRow(p) || p.image_url || p.image}
                  alt={p.name}
                  aspectClass="aspect-square h-full w-full"
                  imgClassName="transition duration-500 group-hover:scale-[1.04]"
                />
              </Link>
              <div className="flex flex-1 flex-col p-5 text-left">
                <Link
                  to={`/catalog/${p._id || p.id}`}
                  className="text-base font-bold uppercase tracking-wide transition hover:opacity-80"
                  style={{ color: PL.navy }}
                  onClick={() => recordProductView(p)}
                >
                  {p.name}
                </Link>
                <p className="mt-1 text-xs uppercase tracking-wider" style={{ color: PL.muted }}>
                  {(p.category || 'Security optics').toUpperCase()}
                </p>
                <p className="mt-3 text-lg font-bold tabular-nums" style={{ color: PL.red }}>
                  {formatPrice(p.price)}
                </p>
                <button
                  type="button"
                  onClick={() => {
                    recordProductView(p)
                    add(p)
                    showToast(`${p.name} added to cart`)
                  }}
                  className="mt-auto w-full rounded-md py-3 text-center text-xs font-bold uppercase tracking-wider text-white transition hover:opacity-95"
                  style={{ backgroundColor: PL.navy }}
                >
                  Add to cart
                </button>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  )
}
