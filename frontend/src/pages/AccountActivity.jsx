import { useMemo } from 'react'
import { useClientAccount } from '../context/ClientAccountContext.jsx'

import { PL } from '../theme/precisionLens.js'

const card = PL.white
const muted = PL.muted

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

export default function AccountActivity() {
  const { activities, recentViews } = useClientAccount()

  const merged = useMemo(() => {
    const viewEvents = recentViews.map((r) => ({
      kind: 'view',
      at: r.viewedAt,
      message: `Viewed ${r.name}`,
    }))
    const act = activities.map((a) => ({
      kind: a.type,
      at: a.at,
      message: a.message,
    }))
    return [...act, ...viewEvents].sort((x, y) => new Date(y.at) - new Date(x.at))
  }, [activities, recentViews])

  return (
    <div className="min-h-full px-6 py-10 lg:px-10" style={{ backgroundColor: PL.white, color: PL.navy }}>
      <h1 className="text-2xl font-bold">Activity</h1>
      <p className="mt-2 text-sm" style={{ color: muted }}>
        Sign-ins, orders, and catalog views from this device.
      </p>

      {merged.length === 0 ? (
        <div className="mt-10 rounded-xl border p-10 text-center shadow-sm" style={{ backgroundColor: card, borderColor: PL.border }}>
          <p className="text-sm" style={{ color: muted }}>
            No activity yet.
          </p>
        </div>
      ) : (
        <ul className="mt-8 space-y-3">
          {merged.map((row, i) => (
            <li
              key={`${row.at}-${i}`}
              className="flex flex-wrap items-baseline justify-between gap-2 rounded-lg border px-4 py-3 shadow-sm"
              style={{ backgroundColor: card, borderColor: PL.border }}
            >
              <p className="text-sm text-slate-800">{row.message}</p>
              <time className="text-xs tabular-nums" style={{ color: muted }}>
                {formatDate(row.at)}
              </time>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
