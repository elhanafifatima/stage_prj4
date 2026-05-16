import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useClientAccount } from '../context/ClientAccountContext.jsx'
import { useToast } from '../context/ToastContext.jsx'

import { BRAND, PL } from '../theme/precisionLens.js'

const greenLive = '#16A34A'

function IconUser() {
  return (
    <svg className="h-5 w-5 shrink-0 opacity-40" fill="none" viewBox="0 0 24 24" stroke={PL.navy} strokeWidth="1.5">
      <path strokeLinecap="round" strokeLinejoin="round" d="M16 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0ZM4 21a8 8 0 0 1 16 0" />
    </svg>
  )
}

function IconLock() {
  return (
    <svg className="h-5 w-5 shrink-0 opacity-40" fill="none" viewBox="0 0 24 24" stroke={PL.navy} strokeWidth="1.5">
      <path strokeLinecap="round" strokeLinejoin="round" d="M16.5 10.5V7a4.5 4.5 0 1 0-9 0v3.5M6 12h12v9H6v-9Z" />
    </svg>
  )
}

function GoogleMark() {
  return (
    <svg className="h-5 w-5 shrink-0" viewBox="0 0 24 24">
      <path
        fill="#4285F4"
        d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
      />
      <path
        fill="#34A853"
        d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
      />
      <path
        fill="#FBBC05"
        d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
      />
      <path
        fill="#EA4335"
        d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
      />
    </svg>
  )
}

export default function Login() {
  const navigate = useNavigate()
  const { loginAccount } = useClientAccount()
  const { showToast } = useToast()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [remember, setRemember] = useState(false)

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!email.trim()) {
      showToast('Enter your professional email.', 'error')
      return
    }
    if (!password) {
      showToast('Enter your password.', 'error')
      return
    }
    try {
      await loginAccount(email.trim(), password)
      showToast('Signed in.', 'success')
      navigate('/account')
    } catch (err) {
      showToast(err?.message || 'Sign-in failed.', 'error')
    }
  }

  const fieldWrap =
    'flex items-center gap-3 rounded-lg border px-4 py-3.5 transition focus-within:ring-2 focus-within:ring-[#C8102E]/20'
  const fieldStyle = { borderColor: PL.border, backgroundColor: PL.peachSidebar }

  return (
    <div className="relative min-h-screen font-[Inter,system-ui,sans-serif]" style={{ backgroundColor: '#ffffff', color: PL.navy }}>
      <div className="flex min-h-screen flex-col lg:flex-row">
        <div className="relative min-h-[40vh] overflow-hidden lg:min-h-screen lg:w-1/2">
          <div
            className="absolute inset-0 bg-cover bg-center grayscale"
            style={{ backgroundImage: "url('/login-hero.png')" }}
          />
          <div className="absolute inset-0 bg-gradient-to-r from-white/30 via-[#FAF9F6]/60 to-[#FAF9F6]" />

          <div className="absolute right-6 top-6 md:right-10 md:top-8">
            <div
              className="inline-flex items-center gap-2 rounded-full border px-4 py-2 text-[10px] font-semibold uppercase tracking-[0.15em]"
              style={{ borderColor: PL.border, backgroundColor: PL.white, color: PL.muted }}
            >
              System status:
              <span className="relative flex h-2 w-2">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full opacity-50" style={{ backgroundColor: greenLive }} />
                <span className="relative inline-flex h-2 w-2 rounded-full" style={{ backgroundColor: greenLive }} />
              </span>
              <span style={{ color: greenLive }}>Operational</span>
            </div>
          </div>

          <div className="absolute bottom-12 left-6 max-w-lg md:bottom-14 md:left-10">
            <p className="text-xs font-bold uppercase tracking-[0.28em]" style={{ color: PL.red }}>
              {BRAND.storeLockup}
            </p>
            <h2 className="mt-3 text-2xl font-bold leading-tight tracking-tight md:text-3xl lg:text-4xl" style={{ color: PL.navy }}>
              Precision security. Uncompromising quality.
            </h2>
          </div>
        </div>

        <div className="relative flex flex-1 flex-col items-center justify-center px-6 py-12 pb-24 lg:px-12 lg:py-16 lg:pb-16">
          <div
            className="w-full max-w-[420px] rounded-2xl border bg-white p-8 shadow-xl md:p-10"
            style={{ borderColor: PL.border }}
          >
            <div className="text-center">
              <h1 className="text-2xl font-bold tracking-tight" style={{ color: PL.red }}>
                {BRAND.storeName}
              </h1>
              <p className="mt-2 text-sm" style={{ color: PL.muted }}>
                Sign in to the professional electronics portal
              </p>
            </div>

            <form className="mt-10 space-y-6" onSubmit={handleSubmit}>
              <div>
                <label htmlFor="login-email" className="mb-2 block text-[10px] font-bold uppercase tracking-[0.2em]" style={{ color: PL.muted }}>
                  Professional email
                </label>
                <div className={fieldWrap} style={fieldStyle}>
                  <IconUser />
                  <input
                    id="login-email"
                    type="email"
                    autoComplete="email"
                    placeholder="name@company.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="min-w-0 flex-1 bg-transparent text-sm placeholder:text-slate-400 focus:outline-none"
                    style={{ color: PL.navy }}
                  />
                </div>
              </div>

              <div>
                <label htmlFor="login-password" className="mb-2 block text-[10px] font-bold uppercase tracking-[0.2em]" style={{ color: PL.muted }}>
                  Security key
                </label>
                <div className={fieldWrap} style={fieldStyle}>
                  <IconLock />
                  <input
                    id="login-password"
                    type="password"
                    autoComplete="current-password"
                    placeholder="••••••••••••"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="min-w-0 flex-1 bg-transparent text-sm placeholder:text-slate-400 focus:outline-none"
                    style={{ color: PL.navy }}
                  />
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3">
                <label className="flex cursor-pointer items-center gap-2.5 text-sm" style={{ color: PL.muted }}>
                  <input
                    type="checkbox"
                    checked={remember}
                    onChange={(e) => setRemember(e.target.checked)}
                    className="h-4 w-4 rounded border-slate-300"
                    style={{ accentColor: PL.red }}
                  />
                  Remember device
                </label>
                <Link to="/forgot-password" className="text-sm font-semibold hover:underline" style={{ color: PL.red }}>
                  Forgot key?
                </Link>
              </div>

              <button
                type="submit"
                className="w-full rounded-lg py-4 text-sm font-bold uppercase tracking-[0.15em] text-white transition hover:opacity-95"
                style={{ backgroundColor: PL.red }}
              >
                Initialize session
              </button>
            </form>

            <div className="mt-10">
              <p className="text-center text-[10px] font-bold uppercase tracking-[0.22em]" style={{ color: PL.muted }}>
                Partner authentication
              </p>
              <div className="mt-4 grid grid-cols-2 gap-3">
                <button
                  type="button"
                  className="flex items-center justify-center gap-2 rounded-lg border bg-white py-3.5 text-sm font-medium transition hover:bg-slate-50"
                  style={{ borderColor: PL.border, color: PL.navy }}
                >
                  <GoogleMark />
                  Google
                </button>
                <button
                  type="button"
                  className="flex items-center justify-center gap-2 rounded-lg border bg-white py-3.5 text-sm font-medium transition hover:bg-slate-50"
                  style={{ borderColor: PL.border, color: PL.navy }}
                >
                  SSO Login
                </button>
              </div>
            </div>

            <p className="mt-8 text-center text-sm" style={{ color: PL.muted }}>
              New contractor?{' '}
              <Link to="/register" className="font-bold hover:underline" style={{ color: PL.red }}>
                Request access
              </Link>
            </p>
            <p className="mt-4 text-center text-xs" style={{ color: PL.muted }}>
              Staff / inventory?{' '}
              <Link to="/admin/login" className="font-semibold hover:underline" style={{ color: PL.navy }}>
                Admin sign-in
              </Link>
            </p>
          </div>
        </div>
      </div>

      <nav className="absolute bottom-0 left-0 right-0 flex flex-wrap justify-center gap-x-8 gap-y-2 px-6 py-6">
        <a href="#" className="text-[10px] font-bold uppercase tracking-[0.2em] transition hover:opacity-70" style={{ color: PL.muted }}>
          Privacy policy
        </a>
        <a href="#" className="text-[10px] font-bold uppercase tracking-[0.2em] transition hover:opacity-70" style={{ color: PL.muted }}>
          Support
        </a>
        <a href="#" className="text-[10px] font-bold uppercase tracking-[0.2em] transition hover:opacity-70" style={{ color: PL.muted }}>
          Engineering standards
        </a>
      </nav>
    </div>
  )
}
