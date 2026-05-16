import { ADMIN } from '../theme/precisionLens.js'

const bg = '#000000'
const card = '#1E1E1E'
const muted = '#A1A1AA'
const accent = ADMIN.red

export default function AdminAlerts() {
  return (
    <div className="min-h-full px-6 py-10 lg:px-10" style={{ backgroundColor: bg }}>
      <h1 className="text-2xl font-black uppercase tracking-tight text-white">Alerts</h1>
      <p className="mt-2 text-sm" style={{ color: muted }}>
        Threshold and SLA alerts for your optics fleet will appear here.
      </p>
      <div className="mt-8 rounded-xl border border-white/[0.06] p-8 text-center" style={{ backgroundColor: card }}>
        <p className="text-sm" style={{ color: muted }}>
          No active alerts requiring acknowledgment.
        </p>
        <p className="mt-2 text-xs font-bold uppercase tracking-wider" style={{ color: accent }}>
          Configure rules in Settings (coming soon).
        </p>
      </div>
    </div>
  )
}
