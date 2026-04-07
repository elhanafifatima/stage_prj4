import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useClientAccount } from '../context/ClientAccountContext.jsx'
import { useToast } from '../context/ToastContext.jsx'

import { PL } from '../theme/precisionLens.js'

const cyan = PL.red
const greenLive = '#4ADE80'

function IconUser() {
  return (
    <svg className="h-5 w-5 shrink-0 text-white/35" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.5">
      <path strokeLinecap="round" strokeLinejoin="round" d="M16 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0ZM4 21a8 8 0 0 1 16 0" />
    </svg>
  )
}

function IconLock() {
  return (
    <svg className="h-5 w-5 shrink-0 text-white/35" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.5">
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

function AppleMark() {
  return (
    <svg className="h-5 w-5 shrink-0 text-white" viewBox="0 0 24 24" fill="currentColor">
      <path d="M16.365 1.43c0 1.14-.493 2.27-1.177 3.08-.744.9-1.99 1.57-2.987 1.57-.12 0-.23-.02-.3-.03-.01-.06-.04-.22-.04-.39 0-1.15.572-2.27 1.206-2.98.804-.94 2.142-1.64 3.248-1.68.03.13.05.28.05.43zm4.565 15.71c-.03.07-.463 1.58-1.518 3.12-.945 1.34-1.94 2.71-3.43 2.71-1.517 0-1.9-.88-3.63-.88-1.698 0-2.302.91-3.67.91-1.377 0-2.332-1.26-3.428-2.8-1.287-1.82-2.323-4.63-2.323-7.28 0-4.28 2.797-6.55 5.552-6.55 1.448 0 2.675.95 3.6.95.865 0 2.222-1.01 3.902-1.01.613 0 2.886.06 4.374 2.62-.13.09-2.383 1.37-2.383 4.19 0 3.26 2.87 4.67 2.913 4.71-.034.11-.487 1.67-1.43 3.38z" />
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

  return (
    <div className="relative min-h-screen bg-black font-[Inter,system-ui,sans-serif] text-white">
      <div className="flex min-h-screen flex-col lg:flex-row">
        {/* Left: hero */}
        <div className="relative min-h-[42vh] overflow-hidden lg:min-h-screen lg:w-1/2">
          <div
            className="absolute inset-0 bg-cover bg-center"
            style={{ backgroundImage: "url('/login-hero.png')" }}
          />
          <div className="absolute inset-0 bg-gradient-to-r from-white/25 via-black/50 to-black" />
          <div className="absolute inset-0 bg-gradient-to-t from-black via-transparent to-black/40" />

          <div className="absolute right-6 top-6 flex items-center gap-2 md:right-10 md:top-8">
            <span className="text-[10px] font-medium uppercase tracking-[0.2em] text-white/50">Precision status:</span>
            <span className="relative flex h-2 w-2">
              <span
                className="absolute inline-flex h-full w-full animate-ping rounded-full opacity-60"
                style={{ backgroundColor: greenLive }}
              />
              <span className="relative inline-flex h-2 w-2 rounded-full" style={{ backgroundColor: greenLive }} />
            </span>
            <span className="text-[10px] font-bold uppercase tracking-wider" style={{ color: greenLive }}>
              Live
            </span>
          </div>

          <div className="absolute bottom-16 left-6 max-w-lg md:bottom-14 md:left-10 lg:bottom-14">
            <p className="text-xs font-semibold uppercase tracking-[0.35em]" style={{ color: cyan }}>
              VisionSecur Series
            </p>
            <h2 className="mt-3 text-3xl font-bold leading-tight tracking-tight text-white md:text-4xl lg:text-[2.75rem] lg:leading-[1.1]">
              Engineered for Ultimate Clarity.
            </h2>
          </div>
        </div>

        {/* Right: form */}
        <div className="relative flex flex-1 flex-col items-center justify-center px-6 py-12 pb-24 lg:px-12 lg:py-16 lg:pb-16">
          <div
            className="w-full max-w-[420px] rounded-2xl border border-white/[0.08] p-8 shadow-2xl md:p-10"
            style={{
              backgroundColor: 'rgba(24, 26, 30, 0.72)',
              backdropFilter: 'blur(20px)',
              WebkitBackdropFilter: 'blur(20px)',
            }}
          >
            <div className="text-center">
              <h1 className="text-2xl font-bold tracking-tight text-white">VisionSecur</h1>
              <p className="mt-2 text-sm text-white/50">Sign in to your digital flagship portal</p>
            </div>

            <form className="mt-10 space-y-6" onSubmit={handleSubmit}>
              <div>
                <label htmlFor="login-email" className="mb-2 block text-[10px] font-semibold uppercase tracking-[0.2em] text-white/45">
                  Professional email
                </label>
                <div className="flex items-center gap-3 rounded-xl border border-white/[0.1] bg-black/50 px-4 py-3.5 transition focus-within:border-white/20">
                  <IconUser />
                  <input
                    id="login-email"
                    type="email"
                    autoComplete="email"
                    placeholder="name@company.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="min-w-0 flex-1 bg-transparent text-sm text-white placeholder:text-white/30 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="login-password" className="mb-2 block text-[10px] font-semibold uppercase tracking-[0.2em] text-white/45">
                  Secure key
                </label>
                <div className="flex items-center gap-3 rounded-xl border border-white/[0.1] bg-black/50 px-4 py-3.5 transition focus-within:border-white/20">
                  <IconLock />
                  <input
                    id="login-password"
                    type="password"
                    autoComplete="current-password"
                    placeholder="••••••••••••"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="min-w-0 flex-1 bg-transparent text-sm text-white placeholder:text-white/30 focus:outline-none"
                  />
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3">
                <label className="flex cursor-pointer items-center gap-2.5 text-sm text-white/55">
                  <input
                    type="checkbox"
                    checked={remember}
                    onChange={(e) => setRemember(e.target.checked)}
                    className="h-4 w-4 rounded border-white/25 bg-black/50 text-red-500 focus:ring-red-600/40"
                    style={{ accentColor: cyan }}
                  />
                  Remember device
                </label>
                <Link to="/forgot-password" className="text-sm font-medium hover:underline" style={{ color: cyan }}>
                  Forgot password?
                </Link>
              </div>

              <button
                type="submit"
                className="w-full rounded-xl py-4 text-sm font-bold uppercase tracking-[0.15em] text-black transition hover:brightness-110"
                style={{ backgroundColor: cyan }}
              >
                Initialize session
              </button>
            </form>

            <div className="mt-10">
              <p className="text-center text-[10px] font-semibold uppercase tracking-[0.25em] text-white/40">Secure partner login</p>
              <div className="mt-4 grid grid-cols-2 gap-3">
                <button
                  type="button"
                  className="flex items-center justify-center gap-2 rounded-xl border border-white/[0.08] bg-white/[0.06] py-3.5 text-sm font-medium text-white/90 transition hover:bg-white/[0.1]"
                >
                  <GoogleMark />
                  Google
                </button>
                <button
                  type="button"
                  className="flex items-center justify-center gap-2 rounded-xl border border-white/[0.08] bg-white/[0.06] py-3.5 text-sm font-medium text-white/90 transition hover:bg-white/[0.1]"
                >
                  <AppleMark />
                  Apple ID
                </button>
              </div>
            </div>

            <p className="mt-8 text-center text-sm text-white/45">
              New to the flagship?{' '}
              <Link to="/register" className="font-semibold text-[#00E5FF] hover:underline">
                Create account
              </Link>
            </p>
            <p className="mt-4 text-center text-xs text-white/40">
              Staff / inventory?{' '}
              <Link to="/admin/login" className="font-semibold text-white/70 hover:underline">
                Admin sign-in
              </Link>
            </p>
          </div>
        </div>
      </div>

      <nav className="absolute bottom-0 left-0 right-0 flex flex-wrap justify-center gap-x-8 gap-y-2 px-6 py-6">
        <a href="#" className="text-[10px] font-semibold uppercase tracking-[0.2em] text-white/40 transition hover:text-white/60">
          Privacy Policy
        </a>
        <a href="#" className="text-[10px] font-semibold uppercase tracking-[0.2em] text-white/40 transition hover:text-white/60">
          Support
        </a>
        <a href="#" className="text-[10px] font-semibold uppercase tracking-[0.2em] text-white/40 transition hover:text-white/60">
          Request Access
        </a>
      </nav>
    </div>
  )
}
