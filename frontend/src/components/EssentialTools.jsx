import { Link } from 'react-router-dom'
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
    <section id="essential" className="border-t border-white/5 bg-black px-6 py-20 md:px-12 lg:px-16">
      <div className="mx-auto max-w-7xl">
        <h2 className="mb-12 text-2xl font-black uppercase tracking-tight text-white md:text-3xl">Essential tools</h2>

        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {products.map((p) => (
            <article
              key={p.id}
              className="group flex flex-col overflow-hidden rounded-xl border border-white/[0.06] bg-[#121212] transition hover:-translate-y-0.5 hover:border-white/10 hover:shadow-lg hover:shadow-red-900/15"
            >
              <Link to={`/catalog/${p.id}`} className="block overflow-hidden" onClick={() => recordProductView(p)}>
                <ProductImage
                  src={p.image_url || p.image}
                  alt={p.name}
                  aspectClass="aspect-square h-full w-full"
                  imgClassName="transition duration-500 group-hover:scale-[1.04]"
                />
              </Link>
              <div className="flex flex-1 flex-col p-5 text-left">
                <Link
                  to={`/catalog/${p.id}`}
                  className="text-base font-bold uppercase tracking-wide text-white transition hover:text-red-500"
                  onClick={() => recordProductView(p)}
                >
                  {p.name}
                </Link>
                <p className="mt-1 text-xs uppercase tracking-wider text-white/45">{p.category}</p>
                <p className="mt-3 text-lg font-bold tabular-nums" style={{ color: PL.red }}>
                  {formatPrice(p.price)}
                </p>
                <p className="mt-1 text-xs text-white/40">In stock: {p.stock_quantity}</p>
                <button
                  type="button"
                  onClick={() => {
                    recordProductView(p)
                    add(p)
                    showToast(`${p.name} added to cart`)
                  }}
                  className="mt-auto pt-6 text-left text-xs font-black uppercase tracking-wider text-white/80 underline decoration-white/25 underline-offset-4 transition hover:text-red-500 hover:decoration-red-500/50"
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
