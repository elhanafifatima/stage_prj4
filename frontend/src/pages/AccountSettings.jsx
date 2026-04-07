import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useClientAccount } from '../context/ClientAccountContext.jsx'
import { useToast } from '../context/ToastContext.jsx'

import { PL } from '../theme/precisionLens.js'

const accent = PL.red
const card = '#161B22'
const muted = '#8B949E'

export default function AccountSettings() {
  const { reorderPrefs, setReorder, logoutAccount } = useClientAccount()
  const { showToast } = useToast()
  const navigate = useNavigate()
  const [enabled, setEnabled] = useState(reorderPrefs.enabled)
  const [intervalDays, setIntervalDays] = useState(reorderPrefs.intervalDays ?? 60)

  const saveReorder = () => {
    setReorder({ enabled, intervalDays: Number(intervalDays) || 60 })
    showToast('Reorder preferences saved.', 'success')
  }

  const signOut = () => {
    logoutAccount()
    showToast('Signed out.', 'info')
    navigate('/login')
  }

  return (
    <div className="min-h-full px-6 py-10 lg:px-10" style={{ backgroundColor: '#0d1117' }}>
      <h1 className="text-2xl font-bold text-white">Settings</h1>
      <p className="mt-2 text-sm" style={{ color: muted }}>
        Hub preferences for this browser. Not synced to a server in this demo.
      </p>

      <div className="mx-auto mt-8 max-w-lg space-y-6">
        <div className="rounded-xl border border-white/[0.06] p-6" style={{ backgroundColor: card }}>
          <h2 className="text-sm font-semibold text-white">Auto-reorder reminder</h2>
          <p className="mt-2 text-xs" style={{ color: muted }}>
            Controls the progress indicator on your dashboard (demo).
          </p>
          <label className="mt-4 flex cursor-pointer items-center gap-3">
            <input
              type="checkbox"
              checked={enabled}
              onChange={(e) => setEnabled(e.target.checked)}
              className="h-4 w-4 rounded border-white/20 bg-black/40"
            />
            <span className="text-sm text-white/90">Enable cadence tracking</span>
          </label>
          <div className="mt-4">
            <label className="text-[10px] font-bold uppercase tracking-wider" style={{ color: muted }}>
              Cycle length (days)
            </label>
            <input
              type="number"
              min={30}
              max={180}
              value={intervalDays}
              onChange={(e) => setIntervalDays(e.target.value)}
              className="mt-2 w-full rounded-lg border border-white/10 bg-black/40 px-4 py-2.5 text-sm text-white"
            />
          </div>
          <button
            type="button"
            onClick={saveReorder}
            className="mt-5 rounded-lg px-5 py-2.5 text-xs font-bold uppercase tracking-wide text-black"
            style={{ backgroundColor: accent }}
          >
            Save
          </button>
        </div>

        <div className="rounded-xl border border-white/[0.06] p-6" style={{ backgroundColor: card }}>
          <h2 className="text-sm font-semibold text-white">Session</h2>
          <button
            type="button"
            onClick={signOut}
            className="mt-4 w-full rounded-lg border border-red-500/40 py-3 text-sm font-semibold text-red-300 transition hover:bg-red-500/10"
          >
            Sign out
          </button>
          <p className="mt-3 text-xs" style={{ color: muted }}>
            Clears your profile on this device. Order history stays in local storage until you clear site data.
          </p>
        </div>

        <p className="text-center text-xs" style={{ color: muted }}>
          <Link to="/support" className="hover:underline" style={{ color: accent }}>
            Contact support
          </Link>
        </p>
      </div>
    </div>
  )
}
