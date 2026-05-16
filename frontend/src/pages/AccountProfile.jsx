import { useEffect, useState } from 'react'
import { useClientAccount } from '../context/ClientAccountContext.jsx'
import { useToast } from '../context/ToastContext.jsx'

import { PL } from '../theme/precisionLens.js'

const accent = PL.red
const card = PL.white
const muted = PL.muted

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

  const inputCls =
    'mt-2 w-full rounded-lg border px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-[#C8102E]/25'

  return (
    <div className="min-h-full px-6 py-10 lg:px-10" style={{ backgroundColor: PL.white, color: PL.navy }}>
      <h1 className="text-2xl font-bold">My profile</h1>
      <p className="mt-2 text-sm" style={{ color: muted }}>
        Information you entered at registration and sign-in is stored locally in this browser.
      </p>

      <form
        onSubmit={handleSave}
        className="mx-auto mt-8 max-w-lg space-y-5 rounded-xl border p-6 shadow-sm md:p-8"
        style={{ backgroundColor: card, borderColor: PL.border }}
      >
        <div>
          <label className="text-[10px] font-bold uppercase tracking-wider" style={{ color: muted }}>
            Display name
          </label>
          <input
            value={displayName}
            onChange={(e) => setDisplayName(e.target.value)}
            className={inputCls}
            style={{ borderColor: PL.border, backgroundColor: PL.peachSidebar, color: PL.navy }}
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
            className={inputCls}
            style={{ borderColor: PL.border, backgroundColor: PL.peachSidebar, color: PL.navy }}
          />
        </div>
        <button
          type="submit"
          className="w-full rounded-lg py-3 text-sm font-bold uppercase tracking-wide text-white transition hover:opacity-95"
          style={{ backgroundColor: accent }}
        >
          Save changes
        </button>
      </form>
    </div>
  )
}
