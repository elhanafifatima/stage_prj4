import { useEffect, useState } from 'react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'
import { useAdminAuth } from '../context/AdminAuthContext.jsx'
import { useToast } from '../context/ToastContext.jsx'
import { BRAND, ADMIN } from '../theme/precisionLens.js'

export default function AdminLogin() {
  const { admin, login, ready } = useAdminAuth()
  const { showToast } = useToast()
  const navigate = useNavigate()
  const location = useLocation()
  const from = location.state?.from && String(location.state.from).startsWith('/admin') ? location.state.from : '/admin'

  const [email, setEmail] = useState('admin@gmail.com')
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
    <div className="flex min-h-screen items-center justify-center px-4 font-[Inter,system-ui,sans-serif]" style={{ backgroundColor: '#ffffff' }}>
      <div className="w-full max-w-md rounded-2xl border bg-white p-8 shadow-lg" style={{ borderColor: ADMIN.border }}>
        <p className="text-xs font-bold uppercase tracking-[0.2em]" style={{ color: ADMIN.red }}>
          {BRAND.adminName}
        </p>
        <h1 className="mt-3 text-2xl font-bold" style={{ color: ADMIN.navy }}>
          Admin sign-in
        </h1>
        <p className="mt-2 text-sm" style={{ color: ADMIN.muted }}>
          Authorized staff only. Access is logged and token-protected (JWT via Laravel API).
        </p>

        <form onSubmit={handleSubmit} className="mt-8 space-y-4">
          <div>
            <label className="text-xs font-semibold uppercase tracking-wider" style={{ color: ADMIN.muted }}>
              Email
            </label>
            <input
              type="email"
              autoComplete="username"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="mt-1.5 w-full rounded-lg border px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-red-600/20"
              style={{ borderColor: ADMIN.border, color: ADMIN.navy, backgroundColor: '#FDF2F2' }}
            />
          </div>
          <div>
            <label className="text-xs font-semibold uppercase tracking-wider" style={{ color: ADMIN.muted }}>
              Password
            </label>
            <input
              type="password"
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="mt-1.5 w-full rounded-lg border px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-red-600/20"
              style={{ borderColor: ADMIN.border, color: ADMIN.navy, backgroundColor: '#FDF2F2' }}
            />
          </div>
          <button
            type="submit"
            disabled={busy}
            className="w-full rounded-lg py-3 text-sm font-bold uppercase tracking-wide text-white transition hover:opacity-95 disabled:opacity-50"
            style={{ backgroundColor: ADMIN.red }}
          >
            {busy ? 'Signing in…' : 'Initialize session'}
          </button>
        </form>

        <p className="mt-8 text-center text-xs" style={{ color: ADMIN.muted }}>
          <Link to="/" className="font-semibold underline decoration-slate-300 hover:opacity-80" style={{ color: ADMIN.navy }}>
            ← Back to storefront
          </Link>
        </p>
      </div>
    </div>
  )
}
