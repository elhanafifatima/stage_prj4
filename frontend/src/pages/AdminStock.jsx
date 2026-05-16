import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { fetchProducts, patchStock } from '../api/products.js'
import { ADMIN } from '../theme/precisionLens.js'

const bg = '#000000'
const card = '#1E1E1E'
const muted = '#A1A1AA'
const accent = ADMIN.red

export default function AdminStock() {
  const [products, setProducts] = useState([])
  const [draft, setDraft] = useState({})
  const [status, setStatus] = useState('')
  const [loading, setLoading] = useState(true)

  const load = async () => {
    setLoading(true)
    try {
      const res = await fetchProducts({ paginate: false, limit: 120 })
      const rows = Array.isArray(res?.data) ? res.data : []
      setProducts(rows)
      const d = {}
      rows.forEach((p) => {
        d[p.id] = String(p.stock_quantity)
      })
      setDraft(d)
      setStatus('')
    } catch (e) {
      setStatus(e.message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    load()
  }, [])

  const save = async (id) => {
    const qty = Number.parseInt(draft[id], 10)
    if (Number.isNaN(qty) || qty < 0) {
      setStatus('Invalid quantity')
      return
    }
    setStatus('Saving…')
    try {
      const updated = await patchStock(id, qty)
      setProducts((list) => list.map((p) => (p.id === id ? { ...p, stock_quantity: updated.stock_quantity } : p)))
      setStatus('Saved.')
    } catch (e) {
      setStatus(e.message)
    }
  }

  return (
    <div className="min-h-full px-6 py-8 lg:px-10" style={{ backgroundColor: bg }}>
      <div className="mx-auto max-w-6xl">
        <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-white">Inventory</h1>
            <p className="mt-1 text-sm" style={{ color: muted }}>
              MongoDB via Laravel API — adjust stock quantities
            </p>
          </div>
          <Link to="/" className="text-sm font-medium hover:underline" style={{ color: accent }}>
            ← Storefront
          </Link>
        </div>

        {status ? (
          <p className="mb-4 text-sm" style={{ color: accent }}>
            {status}
          </p>
        ) : null}

        {loading ? (
          <p style={{ color: muted }}>Loading…</p>
        ) : (
          <div className="overflow-x-auto rounded-xl border border-white/[0.06]" style={{ backgroundColor: card }}>
            <table className="w-full min-w-[640px] text-left text-sm">
              <thead className="border-b border-white/[0.06] text-[11px] font-semibold uppercase tracking-wider" style={{ color: muted }}>
                <tr>
                  <th className="px-4 py-3">SKU</th>
                  <th className="px-4 py-3">Name</th>
                  <th className="px-4 py-3">Section</th>
                  <th className="px-4 py-3">Stock</th>
                  <th className="px-4 py-3" />
                </tr>
              </thead>
              <tbody>
                {products.map((p) => (
                  <tr key={p.id} className="border-b border-white/[0.04] last:border-0">
                    <td className="px-4 py-3 font-mono text-xs" style={{ color: muted }}>
                      {p.sku}
                    </td>
                    <td className="px-4 py-3 text-white">{p.name}</td>
                    <td className="px-4 py-3" style={{ color: muted }}>
                      {p.section ?? '—'}
                    </td>
                    <td className="px-4 py-3">
                      <input
                        type="number"
                        min={0}
                        value={draft[p.id] ?? ''}
                        onChange={(e) => setDraft((d) => ({ ...d, [p.id]: e.target.value }))}
                        className="w-24 rounded-lg border border-white/[0.08] bg-black/40 px-2 py-1.5 font-mono text-sm text-white focus:outline-none"
                      />
                    </td>
                    <td className="px-4 py-3">
                      <button
                        type="button"
                        onClick={() => save(p.id)}
                        className="rounded-lg px-3 py-1.5 text-xs font-bold uppercase text-black"
                        style={{ backgroundColor: accent }}
                      >
                        Save
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  )
}
