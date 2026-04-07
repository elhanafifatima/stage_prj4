import { useEffect, useState } from 'react'
import { useClientAccount } from '../context/ClientAccountContext.jsx'
import { useToast } from '../context/ToastContext.jsx'

import { PL } from '../theme/precisionLens.js'

const accent = PL.red
const card = '#161B22'
const muted = '#8B949E'

export default function AccountProfile() {
  const { profile, updateProfile } = useClientAccount()
  const { showToast } = useToast()
  const [displayName, setDisplayName] = useState(profile?.displayName ?? '')
  const [email, setEmail] = useState(profile?.email ?? '')

  useEffect(() => {
    setDisplayName(profile?.displayName ?? '')
    setEmail(profile?.email ?? '')
  }, [profile])

  const handleSave = (e) => {
    e.preventDefault()
    if (!displayName.trim() || !email.trim()) {
      showToast('Name and email are required.', 'error')
      return
    }
    updateProfile({
      displayName: displayName.trim(),
      email: email.trim().toLowerCase(),
    })
    showToast('Profile updated.', 'success')
  }

  return (
    <div className="min-h-full px-6 py-10 lg:px-10" style={{ backgroundColor: '#0d1117' }}>
      <h1 className="text-2xl font-bold text-white">My profile</h1>
      <p className="mt-2 text-sm" style={{ color: muted }}>
        Information you entered at registration and sign-in is stored locally in this browser.
      </p>

      <form
        onSubmit={handleSave}
        className="mx-auto mt-8 max-w-lg space-y-5 rounded-xl border border-white/[0.06] p-6 md:p-8"
        style={{ backgroundColor: card }}
      >
        <div>
          <label className="text-[10px] font-bold uppercase tracking-wider" style={{ color: muted }}>
            Display name
          </label>
          <input
            value={displayName}
            onChange={(e) => setDisplayName(e.target.value)}
            className="mt-2 w-full rounded-lg border border-white/10 bg-black/40 px-4 py-3 text-sm text-white focus:border-white/20 focus:outline-none focus:ring-1 focus:ring-cyan-500/30"
          />
        </div>
        <div>
          <label className="text-[10px] font-bold uppercase tracking-wider" style={{ color: muted }}>
            Email
          </label>
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="mt-2 w-full rounded-lg border border-white/10 bg-black/40 px-4 py-3 text-sm text-white focus:border-white/20 focus:outline-none focus:ring-1 focus:ring-cyan-500/30"
          />
        </div>
        <button
          type="submit"
          className="w-full rounded-lg py-3 text-sm font-bold uppercase tracking-wide text-black"
          style={{ backgroundColor: accent }}
        >
          Save changes
        </button>
      </form>
    </div>
  )
}
