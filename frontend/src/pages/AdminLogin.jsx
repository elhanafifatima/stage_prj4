import { useEffect, useState } from 'react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'
import { useAdminAuth } from '../context/AdminAuthContext.jsx'
import { useToast } from '../context/ToastContext.jsx'
import { VS } from '../theme/precisionLens.js'

const bg = '#000000'
const card = '#1E1E1E'
const accent = VS.red
const muted = '#A1A1AA'

export default function AdminLogin() {
  const { admin, login, ready } = useAdminAuth()
  const { showToast } = useToast()
  const navigate = useNavigate()
  const location = useLocation()
  const from = location.state?.from && String(location.state.from).startsWith('/admin') ? location.state.from : '/admin'

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    if (ready && admin) {
      navigate(from, { replace: true })
    }
  }, [ready, admin, from, navigate])

  if (ready && admin) {
    return <Navigate to={from} replace />
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!email.trim() || !password) {
      showToast('Enter admin email and password.', 'error')
      return
    }
    setBusy(true)
    try {
      await login(email.trim().toLowerCase(), password)
      showToast('Welcome back.', 'success')
      navigate(from, { replace: true })
    } catch (err) {
      showToast(err?.message || 'Sign-in failed.', 'error')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center px-4 font-[Inter,system-ui,sans-serif]" style={{ backgroundColor: bg }}>
      <div className="w-full max-w-md rounded-2xl border border-white/[0.08] p-8 shadow-xl" style={{ backgroundColor: card }}>
        <p className="text-xs font-bold uppercase tracking-[0.2em]" style={{ color: accent }}>
          VisionSecur
        </p>
        <h1 className="mt-3 text-2xl font-bold text-white">Admin sign-in</h1>
        <p className="mt-2 text-sm" style={{ color: muted }}>
          Authorized staff only. Access is logged and token-protected (Laravel Sanctum).
        </p>

        <form onSubmit={handleSubmit} className="mt-8 space-y-4">
          <div>
            <label className="text-xs font-semibold uppercase tracking-wider" style={{ color: muted }}>
              Email
            </label>
            <input
              type="email"
              autoComplete="username"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="mt-1.5 w-full rounded-lg border border-white/[0.08] bg-black/40 px-3 py-2.5 text-sm text-white focus:outline-none focus:ring-2 focus:ring-red-600/30"
            />
          </div>
          <div>
            <label className="text-xs font-semibold uppercase tracking-wider" style={{ color: muted }}>
              Password
            </label>
            <input
              type="password"
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="mt-1.5 w-full rounded-lg border border-white/[0.08] bg-black/40 px-3 py-2.5 text-sm text-white focus:outline-none focus:ring-2 focus:ring-red-600/30"
            />
          </div>
          <button
            type="submit"
            disabled={busy}
            className="w-full rounded-lg py-3 text-sm font-bold uppercase tracking-wide text-black transition hover:brightness-110 disabled:opacity-50"
            style={{ backgroundColor: accent }}
          >
            {busy ? 'Signing in…' : 'Sign in'}
          </button>
        </form>

        <p className="mt-8 text-center text-xs" style={{ color: muted }}>
          <Link to="/" className="underline decoration-white/20 hover:text-white">
            ← Back to storefront
          </Link>
        </p>
      </div>
    </div>
  )
}
