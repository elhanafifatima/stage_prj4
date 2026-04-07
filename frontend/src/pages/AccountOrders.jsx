import { Link } from 'react-router-dom'
import { useClientAccount } from '../context/ClientAccountContext.jsx'

import { PL } from '../theme/precisionLens.js'

const accent = PL.red
const card = '#161B22'
const muted = '#8B949E'

function formatMoney(n) {
  return new Intl.NumberFormat('de-DE', { style: 'currency', currency: 'EUR' }).format(n)
}

function formatDate(iso) {
  if (!iso) {
    return '—'
  }
  try {
    return new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(iso))
  } catch {
    return iso
  }
}

export default function AccountOrders() {
  const { orders } = useClientAccount()

  return (
    <div className="min-h-full px-6 py-10 lg:px-10" style={{ backgroundColor: '#0d1117' }}>
      <h1 className="text-2xl font-bold text-white">Orders</h1>
      <p className="mt-2 text-sm" style={{ color: muted }}>
        Orders you complete at checkout are saved here for this browser.
      </p>

      {orders.length === 0 ? (
        <div className="mt-10 rounded-xl border border-white/[0.06] p-10 text-center" style={{ backgroundColor: card }}>
          <p className="text-sm" style={{ color: muted }}>
            No orders yet.{' '}
            <Link to="/catalog" className="font-medium underline" style={{ color: accent }}>
              Shop the catalog
            </Link>
          </p>
        </div>
      ) : (
        <ul className="mt-8 space-y-4">
          {orders.map((o) => (
            <li
              key={o.id}
              className="rounded-xl border border-white/[0.06] p-5 md:p-6"
              style={{ backgroundColor: card }}
            >
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <p className="font-mono text-sm font-bold text-white">{o.orderNumber}</p>
                  <p className="mt-1 text-xs" style={{ color: muted }}>
                    {formatDate(o.placedAt)} · {o.status}
                  </p>
                </div>
                <p className="text-lg font-bold tabular-nums" style={{ color: accent }}>
                  {formatMoney(o.total ?? 0)}
                </p>
              </div>
              <ul className="mt-4 space-y-2 border-t border-white/[0.06] pt-4">
                {o.lines?.map((l) => (
                  <li key={`${o.id}-${l.id}`} className="flex justify-between gap-4 text-sm">
                    <span className="text-white/90">
                      {l.name} ×{l.quantity}
                    </span>
                    <span className="shrink-0 tabular-nums text-white/70">
                      {formatMoney((l.unitPrice ?? 0) * (l.quantity ?? 1))}
                    </span>
                  </li>
                ))}
              </ul>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
