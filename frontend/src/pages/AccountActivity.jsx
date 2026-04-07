import { useMemo } from 'react'
import { useClientAccount } from '../context/ClientAccountContext.jsx'

const card = '#161B22'
const muted = '#8B949E'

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
    <div className="min-h-full px-6 py-10 lg:px-10" style={{ backgroundColor: '#0d1117' }}>
      <h1 className="text-2xl font-bold text-white">Activity</h1>
      <p className="mt-2 text-sm" style={{ color: muted }}>
        Sign-ins, orders, and catalog views from this device.
      </p>

      {merged.length === 0 ? (
        <div className="mt-10 rounded-xl border border-white/[0.06] p-10 text-center" style={{ backgroundColor: card }}>
          <p className="text-sm" style={{ color: muted }}>
            No activity yet.
          </p>
        </div>
      ) : (
        <ul className="mt-8 space-y-3">
          {merged.map((row, i) => (
            <li
              key={`${row.at}-${i}`}
              className="flex flex-wrap items-baseline justify-between gap-2 rounded-lg border border-white/[0.05] px-4 py-3"
              style={{ backgroundColor: card }}
            >
              <p className="text-sm text-white/90">{row.message}</p>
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
