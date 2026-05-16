import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import ProductImage from '../components/ProductImage.jsx'
import { useCart } from '../context/CartContext.jsx'
import { useToast } from '../context/ToastContext.jsx'
import { PL } from '../theme/precisionLens.js'

function formatUsd(n) {
  return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(n)
}

function IconTrash() {
  return (
    <svg className="h-5 w-5 text-slate-400 transition hover:text-red-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.5">
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M14.74 9l-.346 9m-4.788 0L9.26 9m9.968-3.21c.342.052.682.107 1.022.166m-1.022-.165L18.16 19.673a2.25 2.25 0 0 1-2.244 2.077H8.084a2.25 2.25 0 0 1-2.244-2.077L4.772 5.79m14.456 0a48.108 48.108 0 0 0-3.478-.397m-12 .562c.34-.059.68-.114 1.022-.165m0 0a48.11 48.11 0 0 1 3.478-.397m7.5 0v-.916c0-1.18-.91-2.164-2.09-2.201a51.964 51.964 0 0 0-3.32 0c-1.18.037-2.09 1.022-2.09 2.201v.916m7.5 0a48.667 48.667 0 0 0-7.5 0"
      />
    </svg>
  )
}

function IconShield() {
  return (
    <svg className="h-3.5 w-3.5 shrink-0" style={{ color: PL.red }} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.5">
      <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75 11.25 15 15 9.75m-3-7.036A11.959 11.959 0 0 1 3.598 6 11.99 11.99 0 0 0 3 9.749c0 5.592 3.824 10.29 9 11.623 5.176-1.332 9-6.03 9-11.622 0-1.31-.21-2.571-.598-3.751h-.152c-3.196 0-6.1-1.248-8.25-3.285Z" />
    </svg>
  )
}

export default function Cart() {
  const { lines, setQuantity, removeLine } = useCart()
  const { showToast } = useToast()
  const [promo, setPromo] = useState('')
  const [promoApplied, setPromoApplied] = useState(false)

  const subtotal = useMemo(() => lines.reduce((sum, l) => sum + l.unitPrice * l.quantity, 0), [lines])
  const discount = promoApplied ? subtotal * 0.05 : 0
  const afterDiscount = subtotal - discount
  const tax = afterDiscount * 0.08
  const total = afterDiscount + tax

  const applyPromo = () => {
    if (promo.trim().toUpperCase() === 'SECURLED') {
      setPromoApplied(true)
      showToast('Promo SECURLED applied — 5% off subtotal.', 'success')
    } else if (promo.trim()) {
      showToast('That promo code is not valid.', 'error')
    }
  }

  const cardStyle = { backgroundColor: PL.white, borderColor: PL.border }

  return (
    <div className="min-h-screen pb-28 font-[Inter,system-ui,sans-serif] md:pb-12" style={{ backgroundColor: PL.cream, color: PL.navy }}>
      <main className="mx-auto max-w-7xl px-5 py-8 md:px-10 md:py-12">
        <p className="text-[10px] font-bold uppercase tracking-[0.35em] text-slate-500">Current selection</p>
        <h1 className="mt-2 text-3xl font-bold uppercase tracking-tight md:text-4xl">Your cart</h1>

        {lines.length === 0 ? (
          <div className="mt-14 rounded-2xl border px-8 py-16 text-center shadow-sm" style={cardStyle}>
            <p className="text-slate-600">Your cart is empty.</p>
            <Link to="/catalog" className="mt-6 inline-block text-sm font-bold uppercase tracking-wider hover:underline" style={{ color: PL.red }}>
              Continue shopping →
            </Link>
          </div>
        ) : (
          <div className="mt-10 grid gap-10 lg:grid-cols-12 lg:gap-12">
            <div className="space-y-4 lg:col-span-7 xl:col-span-8">
              {lines.map((line) => (
                <div
                  key={line.id}
                  className="relative flex flex-col gap-4 rounded-2xl border p-4 shadow-sm sm:flex-row sm:items-stretch sm:p-5"
                  style={cardStyle}
                >
                  <button
                    type="button"
                    onClick={() => {
                      removeLine(line.id)
                      showToast(`${line.name} removed`, 'info')
                    }}
                    className="absolute right-4 top-4 text-slate-400 hover:text-red-600 sm:right-5 sm:top-5"
                    aria-label="Remove"
                  >
                    <IconTrash />
                  </button>

                  <Link
                    to={line.id ? `/catalog/${line.id}` : '/catalog'}
                    className="block h-32 w-full shrink-0 overflow-hidden rounded-xl bg-slate-100 sm:h-36 sm:w-36"
                  >
                    <ProductImage
                      src={line.image_url || line.image}
                      alt={line.name}
                      aspectClass="h-full w-full min-h-[8rem]"
                    />
                  </Link>

                  <div className="min-w-0 flex-1 pr-8 sm:pr-10">
                    <h2 className="text-sm font-bold uppercase tracking-wide md:text-base">{line.name}</h2>
                    <p className="mt-1 text-[10px] font-bold uppercase tracking-wider text-slate-500">SKU {line.sku}</p>
                    <div className="mt-5 inline-flex items-center rounded-full border px-1 py-1" style={{ borderColor: PL.border, backgroundColor: PL.peachSidebar }}>
                      <button
                        type="button"
                        className="flex h-9 w-9 items-center justify-center rounded-full text-lg text-slate-600 transition hover:bg-white"
                        onClick={() => setQuantity(line.id, line.quantity - 1)}
                        aria-label="Decrease"
                      >
                        −
                      </button>
                      <span className="min-w-[2rem] text-center text-sm font-bold tabular-nums">{line.quantity}</span>
                      <button
                        type="button"
                        className="flex h-9 w-9 items-center justify-center rounded-full text-lg text-slate-600 transition hover:bg-white"
                        onClick={() => setQuantity(line.id, line.quantity + 1)}
                        aria-label="Increase"
                      >
                        +
                      </button>
                    </div>
                  </div>

                  <div className="flex flex-row items-end justify-between border-t pt-4 sm:flex-col sm:border-0 sm:pt-0" style={{ borderColor: PL.border }}>
                    <div className="text-right">
                      <p className="text-[9px] font-bold uppercase tracking-wider text-slate-500">Unit price</p>
                      <p className="mt-1 text-xl font-bold tabular-nums md:text-2xl" style={{ color: PL.red }}>
                        {formatUsd(line.unitPrice)}
                      </p>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            <div className="space-y-6 lg:col-span-5 xl:col-span-4">
              <div className="rounded-2xl border p-6 shadow-sm md:p-8" style={cardStyle}>
                <h2 className="text-sm font-bold uppercase tracking-[0.2em]">Order summary</h2>
                <dl className="mt-6 space-y-4 text-sm">
                  <div className="flex justify-between gap-4">
                    <dt className="text-slate-500">Subtotal</dt>
                    <dd className="font-semibold tabular-nums">{formatUsd(subtotal)}</dd>
                  </div>
                  <div className="flex justify-between gap-4">
                    <dt className="text-slate-500">Shipping</dt>
                    <dd className="font-bold uppercase tracking-wide" style={{ color: PL.red }}>
                      Complimentary
                    </dd>
                  </div>
                  {promoApplied ? (
                    <div className="flex justify-between gap-4">
                      <dt className="text-slate-500">Promo (5%)</dt>
                      <dd className="font-semibold tabular-nums text-emerald-700">−{formatUsd(discount)}</dd>
                    </div>
                  ) : null}
                  <div className="flex justify-between gap-4">
                    <dt className="text-slate-500">Est. tax</dt>
                    <dd className="font-semibold tabular-nums">{formatUsd(tax)}</dd>
                  </div>
                  <div className="border-t pt-5" style={{ borderColor: PL.border }}>
                    <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Total payable</p>
                    <div className="mt-1 flex items-baseline gap-2">
                      <span className="text-3xl font-bold tabular-nums md:text-4xl">{formatUsd(total)}</span>
                      <span className="text-xs text-slate-500">USD</span>
                    </div>
                  </div>
                </dl>

                <Link
                  to="/checkout"
                  className="mt-8 flex w-full items-center justify-center rounded-xl py-4 text-xs font-bold uppercase tracking-[0.2em] text-white transition hover:opacity-95"
                  style={{ backgroundColor: PL.red }}
                >
                  Proceed to checkout
                </Link>

                <Link
                  to="/catalog"
                  className="mt-3 flex w-full items-center justify-center rounded-xl border py-4 text-xs font-bold uppercase tracking-[0.15em] transition hover:bg-slate-50"
                  style={{ borderColor: PL.border, color: PL.navy }}
                >
                  Continue shopping
                </Link>

                <p className="mt-6 flex items-start justify-center gap-2 text-center text-[9px] font-bold uppercase leading-relaxed tracking-wider text-slate-500">
                  <IconShield />
                  <span>Secure encryption — your data is protected by 256-bit SSL.</span>
                </p>
              </div>

              <div className="rounded-2xl border p-5 shadow-sm" style={cardStyle}>
                <label className="text-[10px] font-bold uppercase tracking-[0.25em] text-slate-500">Promo code</label>
                <div className="mt-3 flex gap-2">
                  <input
                    type="text"
                    value={promo}
                    onChange={(e) => setPromo(e.target.value)}
                    placeholder="SECURLED"
                    className="min-w-0 flex-1 rounded-lg border px-3 py-2.5 text-xs uppercase tracking-wide focus:border-red-300 focus:outline-none focus:ring-2 focus:ring-red-500/20"
                    style={{ borderColor: PL.border, backgroundColor: PL.peachSidebar, color: PL.navy }}
                  />
                  <button
                    type="button"
                    onClick={applyPromo}
                    className="shrink-0 rounded-lg border px-4 py-2.5 text-xs font-bold uppercase tracking-wide transition hover:bg-slate-50"
                    style={{ borderColor: PL.border, color: PL.navy }}
                  >
                    Apply
                  </button>
                </div>
                {promoApplied ? <p className="mt-2 text-xs text-emerald-700">Promo applied.</p> : null}
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  )
}
